import requests
import qrcode
from io import BytesIO
import base64
import os
from datetime import datetime, timedelta

class AfricanTalkingService:
    """African Talking SMS Service for verification"""
    
    BASE_URL = "https://api.sandbox.africastalking.com/version1/messaging"
    
    def __init__(self):
        self.api_key = os.environ.get('AFRICAN_TALKING_API_KEY')
        self.username = os.environ.get('AFRICAN_TALKING_USERNAME')
    
    def send_verification_code(self, phone_number: str, code: str) -> bool:
        """Send SMS verification code"""
        try:
            if not self.api_key or not self.username:
                print("Warning: African Talking credentials not configured")
                return False
            
            # Format phone number to international format
            if not phone_number.startswith('+'):
                phone_number = '+' + phone_number
            
            message = f"Your RedOrrange verification code is: {code}. Valid for 10 minutes."
            
            headers = {
                'Accept': 'application/json',
                'Content-Type': 'application/x-www-form-urlencoded',
                'apikey': self.api_key
            }
            
            payload = {
                'username': self.username,
                'to': phone_number,
                'message': message
            }
            
            response = requests.post(self.BASE_URL, headers=headers, data=payload)
            
            if response.status_code == 200:
                return True
            else:
                print(f"Failed to send SMS: {response.text}")
                return False
                
        except Exception as e:
            print(f"Error sending verification code: {str(e)}")
            return False

class QRCodeService:
    """QR Code generation service"""
    
    @staticmethod
    def generate_qr_code(user_id: str, user_phone: str) -> str:
        """Generate QR code for adding contacts"""
        try:
            qr_data = f"redorrange://{user_id}/{user_phone}"
            qr = qrcode.QRCode(
                version=1,
                error_correction=qrcode.constants.ERROR_CORRECT_L,
                box_size=10,
                border=4,
            )
            qr.add_data(qr_data)
            qr.make(fit=True)
            
            img = qr.make_image(fill_color="black", back_color="white")
            
            # Convert to base64
            buffer = BytesIO()
            img.save(buffer, format='PNG')
            buffer.seek(0)
            img_base64 = base64.b64encode(buffer.read()).decode()
            
            return f"data:image/png;base64,{img_base64}"
        except Exception as e:
            print(f"Error generating QR code: {str(e)}")
            return None

class EncryptionService:
    """Message encryption service"""
    
    @staticmethod
    def encrypt_message(message: str, key: str) -> str:
        """Simple encryption - in production use proper encryption like AES"""
        # This is a basic implementation. Use proper encryption in production
        from cryptography.fernet import Fernet
        import base64
        
        try:
            cipher = Fernet(base64.urlsafe_b64encode(key.encode().ljust(32)[:32]))
            encrypted = cipher.encrypt(message.encode())
            return encrypted.decode()
        except Exception as e:
            print(f"Encryption error: {str(e)}")
            return message
    
    @staticmethod
    def decrypt_message(encrypted_message: str, key: str) -> str:
        """Decrypt message"""
        from cryptography.fernet import Fernet
        import base64
        
        try:
            cipher = Fernet(base64.urlsafe_b64encode(key.encode().ljust(32)[:32]))
            decrypted = cipher.decrypt(encrypted_message.encode())
            return decrypted.decode()
        except Exception as e:
            print(f"Decryption error: {str(e)}")
            return encrypted_message
