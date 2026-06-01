import secrets
from datetime import datetime, timedelta
from app.models.models import db, VerificationCode, User, Message, MessageStatus, Contact
from app.services.external_services import AfricanTalkingService, QRCodeService

class AuthService:
    """Authentication and verification service"""
    
    SMS_SERVICE = AfricanTalkingService()
    QR_SERVICE = QRCodeService()
    
    @staticmethod
    def generate_verification_code() -> str:
        """Generate a random 6-digit verification code"""
        return ''.join([str(i) for i in secrets.randbelow(10) for i in range(6)][:6])
    
    @staticmethod
    def send_verification_sms(phone_number: str) -> bool:
        """Send verification code via SMS"""
        try:
            # Check if verification code already exists
            existing = VerificationCode.query.filter_by(
                phone_number=phone_number
            ).first()
            
            if existing and not existing.is_expired():
                return True
            
            code = AuthService.generate_verification_code()
            expires_at = datetime.utcnow() + timedelta(minutes=10)
            
            verification = VerificationCode(
                phone_number=phone_number,
                code=code,
                expires_at=expires_at
            )
            
            db.session.add(verification)
            db.session.commit()
            
            # Send SMS
            return AuthService.SMS_SERVICE.send_verification_code(phone_number, code)
        
        except Exception as e:
            print(f"Error in send_verification_sms: {str(e)}")
            db.session.rollback()
            return False
    
    @staticmethod
    def verify_code(phone_number: str, code: str) -> bool:
        """Verify the code sent to phone number"""
        try:
            verification = VerificationCode.query.filter_by(
                phone_number=phone_number,
                code=code
            ).first()
            
            if not verification:
                return False
            
            if verification.is_expired():
                return False
            
            if verification.attempts >= 5:
                return False
            
            verification.attempts += 1
            db.session.commit()
            
            return True
        
        except Exception as e:
            print(f"Error in verify_code: {str(e)}")
            return False
    
    @staticmethod
    def generate_qr_code_for_user(user_id: str, phone_number: str) -> str:
        """Generate QR code for user"""
        return AuthService.QR_SERVICE.generate_qr_code(user_id, phone_number)

class MessageService:
    """Message service"""
    
    @staticmethod
    def create_message(sender_id: str, receiver_id: str, content: str, 
                      media_url: str = None, replied_to_id: str = None) -> dict:
        """Create a new message"""
        try:
            message = Message(
                sender_id=sender_id,
                receiver_id=receiver_id,
                content=content,
                media_url=media_url,
                replied_to_id=replied_to_id
            )
            
            db.session.add(message)
            db.session.commit()
            
            return {'success': True, 'message': message.to_dict()}
        
        except Exception as e:
            print(f"Error creating message: {str(e)}")
            db.session.rollback()
            return {'success': False, 'error': str(e)}
    
    @staticmethod
    def mark_as_read(message_id: str) -> bool:
        """Mark message as read"""
        try:
            message = Message.query.get(message_id)
            if message:
                message.status = MessageStatus.READ
                db.session.commit()
                return True
            return False
        except Exception as e:
            print(f"Error marking message as read: {str(e)}")
            db.session.rollback()
            return False
    
    @staticmethod
    def mark_as_delivered(message_id: str) -> bool:
        """Mark message as delivered"""
        try:
            message = Message.query.get(message_id)
            if message and message.status == MessageStatus.SENT:
                message.status = MessageStatus.DELIVERED
                db.session.commit()
                return True
            return False
        except Exception as e:
            print(f"Error marking message as delivered: {str(e)}")
            db.session.rollback()
            return False
    
    @staticmethod
    def get_chat_history(user1_id: str, user2_id: str, limit: int = 50) -> list:
        """Get chat history between two users"""
        try:
            messages = Message.query.filter(
                db.or_(
                    db.and_(Message.sender_id == user1_id, Message.receiver_id == user2_id),
                    db.and_(Message.sender_id == user2_id, Message.receiver_id == user1_id)
                )
            ).order_by(Message.created_at.desc()).limit(limit).all()
            
            return [m.to_dict() for m in reversed(messages)]
        except Exception as e:
            print(f"Error getting chat history: {str(e)}")
            return []

class ContactService:
    """Contact management service"""
    
    @staticmethod
    def add_contact(user_id: str, phone_number: str, contact_name: str = None) -> dict:
        """Add a contact"""
        try:
            # Check if contact already exists
            existing = Contact.query.filter_by(
                user_id=user_id,
                phone_number=phone_number
            ).first()
            
            if existing:
                return {'success': False, 'error': 'Contact already exists'}
            
            # Find if user exists with this phone number
            contact_user = User.query.filter_by(phone_number=phone_number).first()
            
            contact = Contact(
                user_id=user_id,
                phone_number=phone_number,
                contact_name=contact_name or phone_number,
                contact_user_id=contact_user.id if contact_user else None
            )
            
            db.session.add(contact)
            db.session.commit()
            
            return {'success': True, 'contact': contact.to_dict()}
        
        except Exception as e:
            print(f"Error adding contact: {str(e)}")
            db.session.rollback()
            return {'success': False, 'error': str(e)}
    
    @staticmethod
    def get_contacts(user_id: str) -> list:
        """Get all contacts for a user"""
        try:
            contacts = Contact.query.filter_by(user_id=user_id).all()
            return [c.to_dict() for c in contacts]
        except Exception as e:
            print(f"Error getting contacts: {str(e)}")
            return []
    
    @staticmethod
    def block_contact(user_id: str, contact_id: str) -> bool:
        """Block a contact"""
        try:
            contact = Contact.query.filter_by(id=contact_id, user_id=user_id).first()
            if contact:
                contact.is_blocked = True
                db.session.commit()
                return True
            return False
        except Exception as e:
            print(f"Error blocking contact: {str(e)}")
            db.session.rollback()
            return False
