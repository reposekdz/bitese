import React, { useState } from 'react';
import { FiMessageCircle, FiUsers, FiRadio, FiSettings } from 'react-icons/fi';
import ChatsTab from './ChatsTab';
import CommunitiesTab from './CommunitiesTab';
import ChannelsTab from './ChannelsTab';

function MainNavigation({ socket }) {
  const [activeTab, setActiveTab] = useState('chats');

  const tabs = [
    { id: 'chats', label: 'Chats', icon: FiMessageCircle },
    { id: 'communities', label: 'Communities', icon: FiUsers },
    { id: 'channels', label: 'Channels', icon: FiRadio },
  ];

  return (
    <div className="flex flex-col h-screen bg-gray-50">
      {/* Top Navigation */}
      <div className="bg-white border-b">
        <div className="flex items-center justify-between p-4">
          <h1 className="text-2xl font-bold text-green-600">RedOrrange</h1>
          <button className="p-2 hover:bg-gray-100 rounded-full">
            <FiSettings size={24} className="text-gray-600" />
          </button>
        </div>

        {/* Tab Bar */}
        <div className="flex border-t">
          {tabs.map(tab => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex-1 flex items-center justify-center gap-2 py-3 border-b-2 transition ${
                  activeTab === tab.id
                    ? 'border-green-500 text-green-600'
                    : 'border-transparent text-gray-600 hover:bg-gray-50'
                }`}
              >
                <Icon size={20} />
                <span className="font-medium">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab Content */}
      <div className="flex-1 overflow-hidden">
        {activeTab === 'chats' && <ChatsTab socket={socket} />}
        {activeTab === 'communities' && <CommunitiesTab socket={socket} />}
        {activeTab === 'channels' && <ChannelsTab socket={socket} />}
      </div>
    </div>
  );
}

export default MainNavigation;
