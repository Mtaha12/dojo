import React, { useState } from 'react';
import { useTheme } from '../../contexts/ThemeContext';
import { OverviewTab, MembersTab, ComplianceTab, FocusAreaTab, ActivityTab } from './WorkspaceTabContent';

const WorkspaceCard = ({ workspace }) => {
  const { isDark } = useTheme();
  const [activeTab, setActiveTab] = useState(workspace.defaultTab || 'overview');

  const tabs = [
    { id: 'overview', label: 'Overview' },
    { id: 'members', label: 'Members' },
    { id: 'compliance', label: 'Compliance' },
    { id: 'focus-area', label: 'Focus Area' },
    { id: 'activity', label: 'Activity' }
  ];

  return (
    <div className={`${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} 
      rounded-xl border border-cyan-500/20 hover:border-cyan-400/40 
      transition-all duration-300 hover:scale-[1.02] overflow-hidden`}>
      
      {/* Workspace Header */}
      <div className={`p-6 border-b ${isDark ? 'border-gray-600/50' : 'border-gray-200'}`}>
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className={`${workspace.avatarBg} w-12 h-12 rounded-full flex items-center justify-center`}>
              <span className="text-white text-lg font-bold">{workspace.avatar}</span>
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h3 className={`text-xl font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>{workspace.name}</h3>
                <span className={`px-2 py-1 text-xs rounded-full ${
                  workspace.type === 'Personal' 
                    ? 'bg-cyan-500/20 text-cyan-400' 
                    : 'bg-blue-500/20 text-blue-400'
                }`}>
                  {workspace.type}
                </span>
              </div>
              <p className={`${isDark ? 'text-gray-300' : 'text-gray-600'} text-sm`}>{workspace.description}</p>
            </div>
          </div>
          
          <button className={`${isDark ? 'text-gray-400 hover:text-gray-300' : 'text-gray-500 hover:text-gray-700'} transition-colors`}>
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z" />
            </svg>
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className={`border-b ${isDark ? 'border-gray-600/50' : 'border-gray-200'}`}>
        <div className="flex space-x-0">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-3 text-sm font-medium transition-all duration-200 relative ${
                activeTab === tab.id
                  ? 'text-cyan-400 border-b-2 border-cyan-400'
                  : `${isDark ? 'text-gray-400 hover:text-gray-300' : 'text-gray-600 hover:text-gray-800'}`
              }`}
            >
              {tab.label}
              {activeTab === tab.id && (
                <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-cyan-400 animate-pulse"></div>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Tab Content */}
      <div className="p-6 min-h-[300px]">
        {activeTab === 'overview' && <OverviewTab workspace={workspace} />}
        {activeTab === 'members' && <MembersTab workspace={workspace} />}
        {activeTab === 'compliance' && <ComplianceTab workspace={workspace} />}
        {activeTab === 'focus-area' && <FocusAreaTab workspace={workspace} />}
        {activeTab === 'activity' && <ActivityTab workspace={workspace} />}
      </div>
    </div>
  );
};

export default WorkspaceCard;
