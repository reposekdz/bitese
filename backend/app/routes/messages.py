from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from app.models.models import db, Message, MessageReaction, User
from app.services.app_services import MessageService
from datetime import datetime

messages_bp = Blueprint('messages', __name__, url_prefix='/api/messages')

@messages_bp.route('/<receiver_id>', methods=['POST'])
@jwt_required()
def send_message(receiver_id):
    """Send a message"""
    try:
        sender_id = get_jwt_identity()
        data = request.json
        
        content = data.get('content', '').strip()
        media_url = data.get('media_url')
        replied_to_id = data.get('replied_to_id')
        
        if not content and not media_url:
            return jsonify({'error': 'Message content or media is required'}), 400
        
        # Check if receiver exists
        receiver = User.query.get(receiver_id)
        if not receiver:
            return jsonify({'error': 'Receiver not found'}), 404
        
        result = MessageService.create_message(
            sender_id=sender_id,
            receiver_id=receiver_id,
            content=content,
            media_url=media_url,
            replied_to_id=replied_to_id
        )
        
        if result['success']:
            return jsonify(result['message']), 201
        else:
            return jsonify({'error': result['error']}), 500
    
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@messages_bp.route('/<message_id>/read', methods=['PUT'])
@jwt_required()
def mark_as_read(message_id):
    """Mark message as read"""
    try:
        message = Message.query.get(message_id)
        
        if not message:
            return jsonify({'error': 'Message not found'}), 404
        
        if MessageService.mark_as_read(message_id):
            return jsonify({'message': 'Message marked as read'}), 200
        else:
            return jsonify({'error': 'Failed to mark message as read'}), 500
    
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@messages_bp.route('/<message_id>/delivered', methods=['PUT'])
@jwt_required()
def mark_as_delivered(message_id):
    """Mark message as delivered"""
    try:
        if MessageService.mark_as_delivered(message_id):
            return jsonify({'message': 'Message marked as delivered'}), 200
        else:
            return jsonify({'error': 'Failed to mark message as delivered'}), 500
    
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@messages_bp.route('/chat/<user_id>', methods=['GET'])
@jwt_required()
def get_chat_history(user_id):
    """Get chat history with a user"""
    try:
        current_user_id = get_jwt_identity()
        limit = request.args.get('limit', 50, type=int)
        
        messages = MessageService.get_chat_history(current_user_id, user_id, limit)
        
        return jsonify({'messages': messages}), 200
    
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@messages_bp.route('/<message_id>/edit', methods=['PUT'])
@jwt_required()
def edit_message(message_id):
    """Edit a message"""
    try:
        user_id = get_jwt_identity()
        data = request.json
        new_content = data.get('content', '').strip()
        
        if not new_content:
            return jsonify({'error': 'Message content is required'}), 400
        
        message = Message.query.get(message_id)
        
        if not message:
            return jsonify({'error': 'Message not found'}), 404
        
        if message.sender_id != user_id:
            return jsonify({'error': 'Cannot edit other user\'s message'}), 403
        
        message.content = new_content
        message.is_edited = True
        message.edited_at = datetime.utcnow()
        
        db.session.commit()
        
        return jsonify({
            'message': 'Message edited successfully',
            'message_data': message.to_dict()
        }), 200
    
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500

@messages_bp.route('/<message_id>/delete', methods=['DELETE'])
@jwt_required()
def delete_message(message_id):
    """Delete a message"""
    try:
        user_id = get_jwt_identity()
        
        message = Message.query.get(message_id)
        
        if not message:
            return jsonify({'error': 'Message not found'}), 404
        
        if message.sender_id != user_id:
            return jsonify({'error': 'Cannot delete other user\'s message'}), 403
        
        db.session.delete(message)
        db.session.commit()
        
        return jsonify({'message': 'Message deleted successfully'}), 200
    
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500

@messages_bp.route('/<message_id>/react', methods=['POST'])
@jwt_required()
def add_reaction(message_id):
    """Add reaction to a message"""
    try:
        user_id = get_jwt_identity()
        data = request.json
        emoji = data.get('emoji')
        
        if not emoji:
            return jsonify({'error': 'Emoji is required'}), 400
        
        message = Message.query.get(message_id)
        
        if not message:
            return jsonify({'error': 'Message not found'}), 404
        
        # Check if user already reacted with this emoji
        existing = MessageReaction.query.filter_by(
            message_id=message_id,
            user_id=user_id,
            reaction_emoji=emoji
        ).first()
        
        if existing:
            return jsonify({'error': 'Already reacted with this emoji'}), 409
        
        reaction = MessageReaction(
            message_id=message_id,
            user_id=user_id,
            reaction_emoji=emoji
        )
        
        db.session.add(reaction)
        db.session.commit()
        
        return jsonify({
            'message': 'Reaction added successfully',
            'reaction': reaction.to_dict()
        }), 201
    
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500

@messages_bp.route('/<message_id>/reactions/<emoji>', methods=['DELETE'])
@jwt_required()
def remove_reaction(message_id, emoji):
    """Remove reaction from a message"""
    try:
        user_id = get_jwt_identity()
        
        reaction = MessageReaction.query.filter_by(
            message_id=message_id,
            user_id=user_id,
            reaction_emoji=emoji
        ).first()
        
        if not reaction:
            return jsonify({'error': 'Reaction not found'}), 404
        
        db.session.delete(reaction)
        db.session.commit()
        
        return jsonify({'message': 'Reaction removed successfully'}), 200
    
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500
