import React, { useState } from 'react';
import {
  FiMessageCircle, FiUsers, FiRadio, FiPhone, FiSettings,
  FiLogOut, FiUser, FiCircle,
} from 'react-icons/fi';
import ChatsTab from './ChatsTab';
import CommunitiesTab from './CommunitiesTab';
import ChannelsTab from './ChannelsTab';
import CallsTab from './CallsTab';
import StatusTab from './StatusTab';
import { motion, AnimatePresence } from 'framer-motion';

function MainNavigation({ socket, onChatSelect, onNewChat, onProfileClick, onLogout }) {
  const [activeTab, setActiveTab] = useState('chats');
  const [showUserMenu, setShowUserMenu] = useState(false);

  const tabs = [
    { id: 'chats',       label: 'Chats',    icon: FiMessageCircle },
    { id: 'status',      label: 'Status',   icon: FiCircle },
    { id: 'calls',       label: 'Calls',    icon: FiPhone },
    { id: 'communities', label: 'Groups',   icon: FiUsers },
    { id: 'channels',    label: 'Channels', icon: FiRadio },
  ];

  return (
    <div className="flex flex-col h-full bg-white">
      {/* ── Header ── */}
      <div className="bg-[#008069] px-4 pt-10 pb-2 flex-shrink-0">
        <div className="flex items-center justify-between mb-3">
          <h1 className="text-xl font-bold text-white tracking-wide">Bitese</h1>
          <div className="flex items-center gap-1 relative">
            <button
              onClick={() => setShowUserMenu(v => !v)}
              className="p-2 hover:bg-white/10 rounded-full transition-colors"
              title="Menu"
            >
              <FiSettings size={20} className="text-white" />
            </button>

            <AnimatePresence>
              {showUserMenu && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.9, y: -8 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.9, y: -8 }}
                  className="absolute top-10 right-0 bg-white rounded-xl shadow-2xl w-48 overflow-hidden z-50 border border-gray-100"
                  onMouseLeave={() => setShowUserMenu(false)}
                >
                  <button
                    onClick={() => { setShowUserMenu(false); onProfileClick?.(); }}
                    className="w-full flex items-center gap-3 px-4 py-3 hover:bg-gray-50 text-gray-700 text-sm font-medium"
                  >
                    <FiUser size={16} className="text-gray-500" /> Profile
                  </button>
                  <button
                    onClick={() => { setShowUserMenu(false); onLogout?.(); }}
                    className="w-full flex items-center gap-3 px-4 py-3 hover:bg-red-50 text-red-600 text-sm font-medium"
                  >
                    <FiLogOut size={16} /> Logout
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Tab Bar */}
        <div className="flex">
          {tabs.map(tab => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex-1 flex flex-col items-center gap-1 py-2 border-b-2 transition-all ${
                  isActive
                    ? 'border-white text-white'
                    : 'border-transparent text-white/60 hover:text-white/80'
                }`}
              >
                <Icon size={18} />
                <span className="text-[10px] font-semibold tracking-wide">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Tab Content ── */}
      <div className="flex-1 overflow-hidden">
        {activeTab === 'chats' && (
          <ChatsTab
            socket={socket}
            onChatSelect={onChatSelect}
            onNewChat={onNewChat}
          />
        )}
        {activeTab === 'calls' && (
          <CallsTab onStartCall={(user, type) => {
            if (onChatSelect) onChatSelect(user.id);
          }} />
        )}
        {activeTab === 'status' && <StatusTab />}
        {activeTab === 'communities' && <CommunitiesTab socket={socket} />}
        {activeTab === 'channels' && <ChannelsTab socket={socket} />}
      </div>
    </div>
  );
}

export default MainNavigation;
