from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from app.models.models import db, User, Status, Contact
from app.services.app_services import ContactService
from datetime import datetime, timedelta

contacts_bp = Blueprint('contacts', __name__, url_prefix='/api/contacts')

@contacts_bp.route('', methods=['GET'])
@jwt_required()
def get_all_contacts():
    """Get all contacts for the current user"""
    try:
        user_id = get_jwt_identity()
        contacts = ContactService.get_contacts(user_id)
        
        return jsonify({'contacts': contacts}), 200
    
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@contacts_bp.route('', methods=['POST'])
@jwt_required()
def add_contact():
    """Add a new contact"""
    try:
        user_id = get_jwt_identity()
        data = request.json
        
        phone_number = data.get('phone_number')
        contact_name = data.get('contact_name')
        
        if not phone_number:
            return jsonify({'error': 'Phone number is required'}), 400
        
        result = ContactService.add_contact(user_id, phone_number, contact_name)
        
        if result['success']:
            return jsonify(result['contact']), 201
        else:
            return jsonify({'error': result['error']}), 400
    
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@contacts_bp.route('/<contact_id>', methods=['GET'])
@jwt_required()
def get_contact(contact_id):
    """Get a specific contact"""
    try:
        user_id = get_jwt_identity()
        contact = Contact.query.filter_by(id=contact_id, user_id=user_id).first()
        
        if not contact:
            return jsonify({'error': 'Contact not found'}), 404
        
        return jsonify(contact.to_dict()), 200
    
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@contacts_bp.route('/<contact_id>', methods=['PUT'])
@jwt_required()
def update_contact(contact_id):
    """Update a contact"""
    try:
        user_id = get_jwt_identity()
        contact = Contact.query.filter_by(id=contact_id, user_id=user_id).first()
        
        if not contact:
            return jsonify({'error': 'Contact not found'}), 404
        
        data = request.json
        
        if 'contact_name' in data:
            contact.contact_name = data['contact_name']
        
        db.session.commit()
        
        return jsonify({
            'message': 'Contact updated successfully',
            'contact': contact.to_dict()
        }), 200
    
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500

@contacts_bp.route('/<contact_id>/block', methods=['PUT'])
@jwt_required()
def block_contact(contact_id):
    """Block a contact"""
    try:
        user_id = get_jwt_identity()
        
        if ContactService.block_contact(user_id, contact_id):
            return jsonify({'message': 'Contact blocked successfully'}), 200
        else:
            return jsonify({'error': 'Contact not found'}), 404
    
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@contacts_bp.route('/<contact_id>/unblock', methods=['PUT'])
@jwt_required()
def unblock_contact(contact_id):
    """Unblock a contact"""
    try:
        user_id = get_jwt_identity()
        contact = Contact.query.filter_by(id=contact_id, user_id=user_id).first()
        
        if not contact:
            return jsonify({'error': 'Contact not found'}), 404
        
        contact.is_blocked = False
        db.session.commit()
        
        return jsonify({'message': 'Contact unblocked successfully'}), 200
    
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500

@contacts_bp.route('/<contact_id>', methods=['DELETE'])
@jwt_required()
def delete_contact(contact_id):
    """Delete a contact"""
    try:
        user_id = get_jwt_identity()
        contact = Contact.query.filter_by(id=contact_id, user_id=user_id).first()
        
        if not contact:
            return jsonify({'error': 'Contact not found'}), 404
        
        db.session.delete(contact)
        db.session.commit()
        
        return jsonify({'message': 'Contact deleted successfully'}), 200
    
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500

@contacts_bp.route('/search', methods=['GET'])
@jwt_required()
def search_contacts():
    """Search contacts by name or phone"""
    try:
        user_id = get_jwt_identity()
        query = request.args.get('q', '')
        
        if not query:
            return jsonify({'error': 'Search query is required'}), 400
        
        contacts = Contact.query.filter_by(user_id=user_id).filter(
            db.or_(
                Contact.contact_name.ilike(f'%{query}%'),
                Contact.phone_number.ilike(f'%{query}%')
            )
        ).all()
        
        return jsonify({'contacts': [c.to_dict() for c in contacts]}), 200
    
    except Exception as e:
        return jsonify({'error': str(e)}), 500

# Status routes
status_bp = Blueprint('status', __name__, url_prefix='/api/status')

@status_bp.route('', methods=['POST'])
@jwt_required()
def create_status():
    """Create a new status"""
    try:
        user_id = get_jwt_identity()
        data = request.json
        
        content = data.get('content', '').strip()
        media_url = data.get('media_url')
        
        if not content and not media_url:
            return jsonify({'error': 'Status content or media is required'}), 400
        
        # Status expires after 24 hours
        expires_at = datetime.utcnow() + timedelta(hours=24)
        
        status = Status(
            user_id=user_id,
            content=content,
            media_url=media_url,
            expires_at=expires_at
        )
        
        db.session.add(status)
        db.session.commit()
        
        return jsonify({
            'message': 'Status created successfully',
            'status': status.to_dict()
        }), 201
    
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500

@status_bp.route('/<user_id>', methods=['GET'])
@jwt_required()
def get_user_status(user_id):
    """Get user's current status"""
    try:
        # Get non-expired statuses
        statuses = Status.query.filter_by(user_id=user_id).filter(
            Status.expires_at > datetime.utcnow()
        ).order_by(Status.created_at.desc()).all()
        
        return jsonify({'statuses': [s.to_dict() for s in statuses]}), 200
    
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@status_bp.route('/<status_id>/view', methods=['POST'])
@jwt_required()
def view_status(status_id):
    """Mark status as viewed"""
    try:
        viewer_id = get_jwt_identity()
        status = Status.query.get(status_id)
        
        if not status:
            return jsonify({'error': 'Status not found'}), 404
        
        # Add viewer if not already viewing
        viewer = User.query.get(viewer_id)
        if viewer not in status.viewers:
            status.viewers.append(viewer)
            db.session.commit()
        
        return jsonify({'message': 'Status marked as viewed'}), 200
    
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500
