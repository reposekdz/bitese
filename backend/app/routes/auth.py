from flask import Blueprint, request, jsonify
from flask_jwt_extended import create_access_token, create_refresh_token, jwt_required, get_jwt_identity
from app.models.models import db, User, VerificationCode
from app.services.app_services import AuthService
from werkzeug.security import generate_password_hash
import secrets
import logging
import os

logger = logging.getLogger(__name__)
auth_bp = Blueprint('auth', __name__, url_prefix='/api/auth')


def _validate_phone(phone_number):
    import phonenumbers
    try:
        number = phonenumbers.parse(phone_number, None)
        return phonenumbers.is_valid_number(number)
    except Exception:
        return False


@auth_bp.route('/send-verification-sms', methods=['POST'])
def send_verification_sms():
    try:
        data = request.json
        phone_number = data.get('phone_number')
        if not phone_number or not _validate_phone(phone_number):
            return jsonify({'error': 'A valid phone number is required'}), 400

        existing_user = User.query.filter_by(phone_number=phone_number).first()
        if existing_user:
            return jsonify({'error': 'User already exists'}), 409

        existing = VerificationCode.query.filter_by(phone_number=phone_number).first()
        if existing and not existing.is_expired():
            return jsonify({
                'message': 'Verification code already sent, please wait or use existing code',
                'phone_number': phone_number,
                'expires_at': existing.expires_at.isoformat() + 'Z',
            }), 200

        verification = AuthService.send_verification_sms(phone_number)
        if not verification:
            return jsonify({'error': 'Failed to send verification code'}), 500

        fresh = VerificationCode.query.filter_by(phone_number=phone_number).first()
        if not fresh:
            raise RuntimeError('Verification code was not stored after send')

        logger.info('Verification SMS sent', extra={'phone_number': phone_number, 'code': '***' if fresh.code else ''})
        return jsonify({
            'message': 'Verification code sent successfully',
            'phone_number': phone_number,
            'expires_at': fresh.expires_at.isoformat() + 'Z',
        }), 200
    except Exception as e:
        logger.exception('Failed to send verification SMS')
        return jsonify({'error': str(e)}), 500

@auth_bp.route('/verify-code', methods=['POST'])
def verify_code():
    """Verify the code sent to phone number"""
    try:
        data = request.json
        phone_number = data.get('phone_number')
        code = data.get('code')
        
        if not phone_number or not code:
            return jsonify({'error': 'Phone number and code are required'}), 400
        
        if not AuthService.verify_code(phone_number, code):
            return jsonify({'error': 'Invalid or expired verification code'}), 401
        
        return jsonify({'message': 'Code verified successfully'}), 200
    
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@auth_bp.route('/signup', methods=['POST'])
def signup():
    """Create a new user account"""
    try:
        data = request.json
        phone_number = data.get('phone_number')
        full_name = data.get('full_name')
        password = data.get('password')
        code = data.get('code')
        
        if not all([phone_number, full_name, password, code]):
            return jsonify({'error': 'All fields are required'}), 400
        
        # Verify the code first
        if not AuthService.verify_code(phone_number, code):
            return jsonify({'error': 'Invalid verification code'}), 401
        
        # Check if user already exists
        if User.query.filter_by(phone_number=phone_number).first():
            return jsonify({'error': 'User already exists'}), 409
        
        # Create new user
        user = User(
            phone_number=phone_number,
            full_name=full_name,
            is_verified=True
        )
        user.set_password(password)
        
        # Generate QR code
        qr_code = AuthService.generate_qr_code_for_user(user.id, phone_number)
        user.qr_code_url = qr_code
        
        db.session.add(user)
        db.session.commit()
        
        # Create tokens
        access_token = create_access_token(identity=user.id)
        refresh_token = create_refresh_token(identity=user.id)
        
        return jsonify({
            'message': 'Account created successfully',
            'user': user.to_dict(),
            'access_token': access_token,
            'refresh_token': refresh_token
        }), 201
    
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500

@auth_bp.route('/login', methods=['POST'])
def login():
    """Login user"""
    try:
        data = request.json
        phone_number = data.get('phone_number')
        password = data.get('password')
        
        if not phone_number or not password:
            return jsonify({'error': 'Phone number and password are required'}), 400
        
        user = User.query.filter_by(phone_number=phone_number).first()
        
        if not user or not user.check_password(password):
            return jsonify({'error': 'Invalid credentials'}), 401
        
        if not user.is_verified:
            return jsonify({'error': 'User not verified'}), 403
        
        # Create tokens
        access_token = create_access_token(identity=user.id)
        refresh_token = create_refresh_token(identity=user.id)
        
        return jsonify({
            'message': 'Login successful',
            'user': user.to_dict(),
            'access_token': access_token,
            'refresh_token': refresh_token
        }), 200
    
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@auth_bp.route('/refresh', methods=['POST'])
@jwt_required(refresh=True)
def refresh():
    """Refresh access token"""
    try:
        user_id = get_jwt_identity()
        access_token = create_access_token(identity=user_id)
        return jsonify({'access_token': access_token}), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@auth_bp.route('/user', methods=['GET'])
@jwt_required()
def get_user():
    """Get current user info"""
    try:
        user_id = get_jwt_identity()
        user = User.query.get(user_id)
        
        if not user:
            return jsonify({'error': 'User not found'}), 404
        
        return jsonify(user.to_dict()), 200
    
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@auth_bp.route('/user/profile', methods=['PUT'])
@jwt_required()
def update_profile():
    """Update user profile"""
    try:
        user_id = get_jwt_identity()
        user = User.query.get(user_id)
        
        if not user:
            return jsonify({'error': 'User not found'}), 404
        
        data = request.json
        
        if 'full_name' in data:
            user.full_name = data['full_name']
        if 'bio' in data:
            user.bio = data['bio']
        if 'avatar_url' in data:
            user.avatar_url = data['avatar_url']
        
        db.session.commit()
        
        return jsonify({
            'message': 'Profile updated successfully',
            'user': user.to_dict()
        }), 200
    
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500

@auth_bp.route('/user/status', methods=['PUT'])
@jwt_required()
def update_status():
    """Update user status (available, away, offline)"""
    try:
        user_id = get_jwt_identity()
        user = User.query.get(user_id)
        
        if not user:
            return jsonify({'error': 'User not found'}), 404
        
        data = request.json
        status = data.get('status')
        
        if status not in ['available', 'away', 'offline']:
            return jsonify({'error': 'Invalid status'}), 400
        
        user.status = status
        db.session.commit()
        
        return jsonify({
            'message': 'Status updated successfully',
            'user': user.to_dict()
        }), 200
    
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500

@auth_bp.route('/logout', methods=['POST'])
@jwt_required()
def logout():
    """Logout user"""
    try:
        return jsonify({'message': 'Logged out successfully'}), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500
