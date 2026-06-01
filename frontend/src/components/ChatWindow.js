import React, { useState, useEffect, useRef } from 'react';
import { useAuthStore, useChatStore } from '../services/store';
import api from '../services/api';
import { FiSend, FiSmile, FiPaperclip, FiMoreVertical, FiPhone, FiVideo } from 'react-icons/fi';
import { formatDistanceToNow } from 'date-fns';
import toast from 'react-hot-toast';
import EmojiPicker from './EmojiPicker';
import VoiceRecorder from './VoiceRecorder';
import LocationShare from './LocationShare';
import MessageActions from './MessageActions';
import ForwardModal from './ForwardModal';

function ChatWindow({ socket, onStartCall, onContactInfoClick, onBack }) {
  const { user } = useAuthStore();
  const { messages, activeChat, setMessages, addMessage, typing } = useChatStore();
  const [messageText, setMessageText] = useState('');
  const [showEmoji, setShowEmoji] = useState(false);
  const [contact, setContact] = useState(null);
  const [loading, setLoading] = useState(false);
  const [forwardMessage, setForwardMessage] = useState(null);
  const [editingMessage, setEditingMessage] = useState(null);
  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  useEffect(() => {
    if (activeChat) {
      loadChatHistory();
      loadContactInfo();
    }
  }, [activeChat]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const loadChatHistory = async () => {
    try {
      setLoading(true);
      const response = await api.get(`/messages/chat/${activeChat}`);
      setMessages(response.data.messages);
    } catch (error) {
      toast.error('Failed to load messages');
    } finally {
      setLoading(false);
    }
  };

  const loadContactInfo = async () => {
    try {
      const response = await api.get(`/contacts/${activeChat}`);
      setContact(response.data);
    } catch (error) {
      console.error('Failed to load contact:', error);
    }
  };

  const sendMessage = async (e) => {
    e.preventDefault();

    if (!messageText.trim()) return;

    try {
      const response = await api.post(`/messages/${activeChat}`, {
        content: messageText,
      });

      const messageData = response.data;
      addMessage(messageData);

      // Emit via socket for real-time
      if (socket) {
        socket.emit('message', {
          sender_id: user.id,
          receiver_id: activeChat,
          content: messageText,
          message_id: messageData.id,
          timestamp: new Date().toISOString(),
        });
      }

      setMessageText('');
      setShowEmoji(false);
    } catch (error) {
      toast.error('Failed to send message');
    }
  };

  const handleTyping = () => {
    if (socket) {
      socket.emit('typing', {
        user_id: user.id,
        receiver_id: activeChat,
      });

      clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = setTimeout(() => {
        socket.emit('stop_typing', {
          user_id: user.id,
          receiver_id: activeChat,
        });
      }, 1000);
    }
  };

  const addReaction = async (messageId, emoji) => {
    try {
      await api.post(`/messages/${messageId}/react`, { emoji });
      loadChatHistory();

      if (socket) {
        socket.emit('reaction', {
          message_id: messageId,
          user_id: user.id,
          emoji,
          receiver_id: activeChat,
        });
      }
    } catch (error) {
      console.error('Failed to add reaction:', error);
    }
  };

  if (!contact) {
    return <div className="flex items-center justify-center h-full">Loading...</div>;
  }

  return (
    <div className="flex flex-col h-full">
      {/* Chat Header */}
      <div className="bg-white border-b border-gray-200 p-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-green-400 to-blue-500 flex items-center justify-center text-white font-bold">
            {contact.contact_name?.[0] || '?'}
          </div>
          <div>
            <h3 className="font-semibold text-gray-800">
              {contact.contact_name || contact.phone_number}
            </h3>
            <p className="text-sm text-gray-500">
              {typing[activeChat] ? 'typing...' : 'online'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            title="Voice call"
            onClick={() => onStartCall && onStartCall(
              { id: activeChat, full_name: contact.contact_name, avatar_url: contact.avatar_url },
              'audio'
            )}
            className="p-2 hover:bg-gray-100 rounded-full transition-colors"
          >
            <FiPhone size={20} className="text-gray-600" />
          </button>
          <button
            title="Video call"
            onClick={() => onStartCall && onStartCall(
              { id: activeChat, full_name: contact.contact_name, avatar_url: contact.avatar_url },
              'video'
            )}
            className="p-2 hover:bg-gray-100 rounded-full transition-colors"
          >
            <FiVideo size={20} className="text-gray-600" />
          </button>
          <button
            title="Contact info"
            onClick={onContactInfoClick}
            className="p-2 hover:bg-gray-100 rounded-full transition-colors"
          >
            <FiMoreVertical size={20} className="text-gray-600" />
          </button>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 bg-gray-50">
        {loading ? (
          <div className="flex items-center justify-center h-full">Loading messages...</div>
        ) : messages.length === 0 ? (
          <div className="flex items-center justify-center h-full text-gray-500">
            No messages yet. Start a conversation!
          </div>
        ) : (
          messages.map((message) => (
            <div
              key={message.id}
              className={`mb-4 flex group ${
                message.sender_id === user.id ? 'justify-end' : 'justify-start'
              }`}
            >
              <div
                className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg relative ${
                  message.sender_id === user.id
                    ? 'bg-gradient-to-r from-green-400 to-blue-500 text-white'
                    : 'bg-white text-gray-800 border border-gray-200'
                }`}
              >
                {message.replied_to && (
                  <div className="bg-black bg-opacity-10 p-2 rounded mb-2 text-sm">
                    <p className="font-semibold">Replied to</p>
                    <p className="truncate">{message.replied_to.content}</p>
                  </div>
                )}

                {message.forwarded_from_id && (
                  <p className="text-xs opacity-70 mb-1">Forwarded</p>
                )}

                {message.media_type === 'voice' && (
                  <audio controls className="mb-2">
                    <source src={message.media_url} type="audio/ogg" />
                  </audio>
                )}

                {message.media_type === 'location' && (
                  <div className="mb-2">
                    <p className="font-semibold">📍 {message.location_name}</p>
                    <a
                      href={`https://maps.google.com/?q=${message.latitude},${message.longitude}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm underline"
                    >
                      View on map
                    </a>
                  </div>
                )}

                {message.media_type === 'contact' && message.contact && (
                  <div className="mb-2">
                    <p className="font-semibold">👤 {message.contact.name}</p>
                    <p className="text-sm">{message.contact.phone}</p>
                  </div>
                )}

                {message.content && <p className="break-words">{message.content}</p>}
                
                <div className="flex items-center justify-end gap-1 mt-1">
                  <p className="text-xs opacity-60">
                    {formatDistanceToNow(new Date(message.created_at), { addSuffix: true })}
                    {message.is_edited && ' ✎'}
                  </p>
                  {message.sender_id === user.id && (
                    <span className={`text-xs leading-none ${
                      message.status === 'read' ? 'text-blue-300' : 'opacity-60'
                    }`} title={message.status}>
                      {message.status === 'read' ? '✓✓' : message.status === 'delivered' ? '✓✓' : '✓'}
                    </span>
                  )}
                </div>

                {/* Reactions */}
                {message.reactions && message.reactions.length > 0 && (
                  <div className="flex gap-1 mt-2 flex-wrap">
                    {message.reactions.map((reaction) => (
                      <span key={reaction.id} className="text-lg">
                        {reaction.emoji}
                      </span>
                    ))}
                  </div>
                )}

                <MessageActions
                  message={message}
                  isOwnMessage={message.sender_id === user.id}
                  onDelete={() => loadChatHistory()}
                  onEdit={(msg) => {
                    setEditingMessage(msg);
                    setMessageText(msg.content);
                  }}
                  onForward={(msg) => setForwardMessage(msg)}
                />
              </div>
            </div>
          ))
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Message Input */}
      <div className="bg-white border-t border-gray-200 p-4">
        <form onSubmit={sendMessage} className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowEmoji(!showEmoji)}
            className="p-2 text-gray-500 hover:bg-gray-100 rounded-full transition"
          >
            <FiSmile size={20} />
          </button>

          <LocationShare
            receiverId={activeChat}
            onSent={(msg) => addMessage(msg)}
            socket={socket}
          />

          <input
            type="text"
            value={messageText}
            onChange={(e) => {
              setMessageText(e.target.value);
              handleTyping();
            }}
            placeholder="Type a message..."
            className="flex-1 px-4 py-2 bg-gray-100 rounded-full focus:outline-none focus:ring-2 focus:ring-green-500"
          />

          {messageText.trim() ? (
            <button
              type="submit"
              className="p-2 text-white bg-gradient-to-r from-green-400 to-blue-500 rounded-full hover:shadow-lg transition"
            >
              <FiSend size={20} />
            </button>
          ) : (
            <VoiceRecorder
              receiverId={activeChat}
              onSent={(msg) => addMessage(msg)}
              socket={socket}
            />
          )}
        </form>

        {/* Emoji Picker */}
        {showEmoji && <EmojiPicker onEmojiSelect={(emoji) => setMessageText(messageText + emoji)} />}
      </div>

      {/* Forward Modal */}
      {forwardMessage && (
        <ForwardModal
          message={forwardMessage}
          onClose={() => setForwardMessage(null)}
          socket={socket}
        />
      )}
    </div>
  );
}

export default ChatWindow;
