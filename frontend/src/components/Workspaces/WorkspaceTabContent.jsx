import React from 'react';
import { useTheme } from '../../contexts/ThemeContext';

// Overview Tab Content
export const OverviewTab = ({ workspace }) => {
  const { isDark } = useTheme();
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div className={`${isDark ? 'bg-gray-700/50' : 'bg-gray-100'} rounded-lg p-4`}>
          <p className={`${isDark ? 'text-gray-400' : 'text-gray-600'} text-sm`}>Resource Usage</p>
          <p className="text-2xl font-bold text-cyan-400">6.5 GB</p>
        </div>
        <div className={`${isDark ? 'bg-gray-700/50' : 'bg-gray-100'} rounded-lg p-4`}>
          <p className={`${isDark ? 'text-gray-400' : 'text-gray-600'} text-sm`}>Active Resources</p>
          <p className="text-2xl font-bold text-cyan-400">5</p>
          <p className={`${isDark ? 'text-gray-400' : 'text-gray-500'} text-xs mt-1`}>2 VMs, 1 Browser, 2 Tools</p>
        </div>
      </div>
      <div className={`${isDark ? 'bg-gray-700/50' : 'bg-gray-100'} rounded-lg p-4`}>
        <p className={`${isDark ? 'text-gray-400' : 'text-gray-600'} text-sm mb-2`}>Recent Activity</p>
        <div className="flex items-center justify-between">
          <div>
            <p className={`${isDark ? 'text-gray-300' : 'text-gray-700'}`}>Last search: SOAR comparison (2h ago)</p>
            <p className={`${isDark ? 'text-gray-300' : 'text-gray-700'}`}>Active: Firewall testing environment</p>
          </div>
          <span className="px-2 py-1 bg-green-500/20 text-green-400 rounded text-xs">Active</span>
        </div>
      </div>
    </div>
  );
};

// Members Tab Content
export const MembersTab = ({ workspace }) => {
  const { isDark } = useTheme();
  if (workspace.type === 'Personal') {
    return (
      <div className="space-y-4">
        <div className="text-center py-8">
          <div className="w-16 h-16 bg-cyan-500 rounded-full flex items-center justify-center mx-auto mb-4">
            <span className="text-white text-xl font-bold">E</span>
          </div>
          <p className={`${isDark ? 'text-white' : 'text-gray-900'} font-medium`}>Erika (You)</p>
          <p className={`${isDark ? 'text-gray-400' : 'text-gray-600'} text-sm`}>erika@secops.general.com</p>
          <span className="inline-block mt-2 px-3 py-1 bg-cyan-500/20 text-cyan-400 rounded-full text-xs">
            Owner
          </span>
        </div>
        
        <div className={`border-t ${isDark ? 'border-gray-600/50' : 'border-gray-300'} pt-4`}>
          <div className="flex items-center justify-between">
            <p className={`${isDark ? 'text-gray-300' : 'text-gray-700'} text-sm`}>Team Members 1/5</p>
            <button className="bg-cyan-500 hover:bg-cyan-600 text-white px-4 py-2 rounded-lg text-sm transition-colors">
              Invite
            </button>
          </div>
          
          <div className="mt-4">
            <input
              type="email"
              placeholder="Enter email to invite team member"
              className={`w-full ${isDark ? 'bg-gray-700/50 border-gray-600 text-white placeholder-gray-400' : 'bg-white border-gray-300 text-gray-900 placeholder-gray-500'} border rounded-lg px-4 py-2 focus:outline-none focus:border-cyan-400`}
            />
            <p className={`${isDark ? 'text-gray-500' : 'text-gray-600'} text-xs mt-2`}>
              Invited users will get access to this workspace's data, searches, and reports.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h4 className={`${isDark ? 'text-white' : 'text-gray-900'} font-semibold`}>Members (5)</h4>
        <button className="bg-cyan-500 hover:bg-cyan-600 text-white px-4 py-2 rounded-lg text-sm transition-colors">
          Invite
        </button>
      </div>
      
      <div className="space-y-3">
        <div className={`flex items-center justify-between p-3 ${isDark ? 'bg-gray-700/50' : 'bg-gray-100'} rounded-lg`}>
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center">
              <span className="text-white text-sm font-bold">J</span>
            </div>
            <div>
              <p className={`${isDark ? 'text-white' : 'text-gray-900'} font-medium`}>John Smith</p>
              <p className={`${isDark ? 'text-gray-400' : 'text-gray-600'} text-sm`}>john@techcorp.com</p>
            </div>
          </div>
          <span className="px-2 py-1 bg-blue-500/20 text-blue-400 rounded text-xs">Admin</span>
        </div>
        
        <div className={`flex items-center justify-between p-3 ${isDark ? 'bg-gray-700/50' : 'bg-gray-100'} rounded-lg`}>
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-green-500 rounded-full flex items-center justify-center">
              <span className="text-white text-sm font-bold">E</span>
            </div>
            <div>
              <p className={`${isDark ? 'text-white' : 'text-gray-900'} font-medium`}>Erika (You)</p>
              <p className={`${isDark ? 'text-gray-400' : 'text-gray-600'} text-sm`}>erika@techcorp.com</p>
            </div>
          </div>
          <span className="px-2 py-1 bg-green-500/20 text-green-400 rounded text-xs">Member</span>
        </div>
        
        <div className={`flex items-center justify-between p-3 ${isDark ? 'bg-gray-700/50' : 'bg-gray-100'} rounded-lg`}>
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-purple-500 rounded-full flex items-center justify-center">
              <span className="text-white text-sm font-bold">S</span>
            </div>
            <div>
              <p className={`${isDark ? 'text-white' : 'text-gray-900'} font-medium`}>Sarah Wilson</p>
              <p className={`${isDark ? 'text-gray-400' : 'text-gray-600'} text-sm`}>sarah@techcorp.com</p>
            </div>
          </div>
          <span className="px-2 py-1 bg-purple-500/20 text-purple-400 rounded text-xs">Member</span>
        </div>
      </div>
      
      <div className={`mt-4 pt-4 border-t ${isDark ? 'border-gray-600/50' : 'border-gray-300'}`}>
        <button className="w-full text-cyan-400 hover:text-cyan-300 text-sm transition-colors">
          View 2 more
        </button>
      </div>
    </div>
  );
};

// Compliance Tab Content
export const ComplianceTab = ({ workspace }) => {
  const { isDark } = useTheme();
  return (
  <div className="space-y-6">
    <div>
      <div className="flex items-center space-x-2 mb-4">
        <div className="w-6 h-6 bg-cyan-500 rounded-full flex items-center justify-center">
          <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <h4 className={`${isDark ? 'text-white' : 'text-gray-900'} font-semibold`}>Professional Standards</h4>
      </div>
      <p className={`${isDark ? 'text-gray-400' : 'text-gray-600'} text-sm mb-4`}>
        Based on your industry (Healthcare) and location (Asia • Philippines)
      </p>
      <p className="text-cyan-400 text-sm mb-4">Recommended for your context:</p>
      
      <div className="space-y-3">
        <div className="flex items-center justify-between p-3 bg-cyan-500/10 border border-cyan-500/30 rounded-lg">
          <div className="flex items-center space-x-3">
            <div className="w-5 h-5 bg-cyan-500 rounded flex items-center justify-center">
              <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <span className="text-cyan-400 font-medium">NCA Critical Infrastructure Framework</span>
          </div>
          <svg className="w-4 h-4 text-cyan-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
          </svg>
        </div>
        
        <div className="flex items-center justify-between p-3 bg-cyan-500/10 border border-cyan-500/30 rounded-lg">
          <div className="flex items-center space-x-3">
            <div className="w-5 h-5 bg-cyan-500 rounded flex items-center justify-center">
              <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <span className="text-cyan-400 font-medium">PDPL</span>
          </div>
          <svg className="w-4 h-4 text-cyan-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
          </svg>
        </div>
        
        <div className="flex items-center justify-between p-3 bg-cyan-500/10 border border-cyan-500/30 rounded-lg">
          <div className="flex items-center space-x-3">
            <div className="w-5 h-5 bg-cyan-500 rounded flex items-center justify-center">
              <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <span className="text-cyan-400 font-medium">ISO 27001</span>
          </div>
          <svg className="w-4 h-4 text-cyan-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
          </svg>
        </div>
      </div>
    </div>

    <div>
      <p className={`${isDark ? 'text-gray-400' : 'text-gray-600'} text-sm mb-3`}>Additional standards (if applicable):</p>
      <div className="grid grid-cols-2 gap-3">
        {[
          'NIST Standards', 'ACHP Guidelines', 
          'ACSC Guidelines', 'ANSSI Framework',
          'BFISIG', 'BCB Guidelines',
          'BSI GS', 'BaFin Guidelines',
          'BIS Standards'
        ].map((standard, index) => (
          <label key={index} className="flex items-center space-x-2 cursor-pointer">
            <input type="checkbox" className={`w-4 h-4 rounded ${isDark ? 'border-gray-600 bg-gray-700' : 'border-gray-300 bg-white'} text-cyan-500 focus:ring-cyan-500`} />
            <span className={`${isDark ? 'text-gray-300' : 'text-gray-700'} text-sm`}>{standard}</span>
          </label>
        ))}
      </div>
    </div>
  </div>
  );
};

// Focus Area Tab Content
export const FocusAreaTab = ({ workspace }) => {
  const { isDark } = useTheme();
  return (
  <div className="space-y-6">
    <div>
      <div className="flex items-center space-x-2 mb-4">
        <div className="w-6 h-6 bg-blue-500 rounded-full flex items-center justify-center">
          <span className="text-white text-xs">🛡️</span>
        </div>
        <h4 className={`${isDark ? 'text-white' : 'text-gray-900'} font-semibold`}>Healthcare Security Path</h4>
      </div>
      <p className="text-gray-400 text-sm mb-4">
        Select areas where you evaluate protection and verification solutions
      </p>
      
      <div className="grid grid-cols-2 gap-3">
        <div className="p-3 bg-cyan-500/10 border border-cyan-500/30 rounded-lg cursor-pointer hover:bg-cyan-500/20 transition-colors">
          <div className="flex items-center space-x-2">
            <div className="w-5 h-5 bg-cyan-500 rounded flex items-center justify-center">
              <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <span className="text-cyan-400 font-medium text-sm">Endpoint Protection</span>
          </div>
        </div>
        
        <div className="p-3 bg-cyan-500/10 border border-cyan-500/30 rounded-lg cursor-pointer hover:bg-cyan-500/20 transition-colors">
          <div className="flex items-center space-x-2">
            <div className="w-5 h-5 bg-cyan-500 rounded flex items-center justify-center">
              <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <span className="text-cyan-400 font-medium text-sm">Network Security</span>
          </div>
        </div>
        
        <div className="p-3 bg-gray-700/50 border border-gray-600 rounded-lg cursor-pointer hover:bg-gray-600/50 transition-colors">
          <div className="flex items-center space-x-2">
            <div className="w-5 h-5 border border-gray-500 rounded"></div>
            <span className={`${isDark ? 'text-gray-300' : 'text-gray-700'} font-medium text-sm`}>Data Protection</span>
          </div>
        </div>
        
        <div className={`p-3 ${isDark ? 'bg-gray-700/50 border-gray-600 hover:bg-gray-600/50' : 'bg-gray-100 border-gray-300 hover:bg-gray-200'} border rounded-lg cursor-pointer transition-colors`}>
          <div className="flex items-center space-x-2">
            <div className={`w-5 h-5 border ${isDark ? 'border-gray-500' : 'border-gray-400'} rounded`}></div>
            <span className={`${isDark ? 'text-gray-300' : 'text-gray-700'} font-medium text-sm`}>Cloud Security</span>
          </div>
        </div>
        
        <div className="p-3 bg-gray-700/50 border border-gray-600 rounded-lg cursor-pointer hover:bg-gray-600/50 transition-colors">
          <div className="flex items-center space-x-2">
            <div className="w-5 h-5 border border-gray-500 rounded"></div>
            <span className="text-gray-300 font-medium text-sm">Identity Management</span>
          </div>
        </div>
        
        <div className="p-3 bg-gray-700/50 border border-gray-600 rounded-lg cursor-pointer hover:bg-gray-600/50 transition-colors">
          <div className="flex items-center space-x-2">
            <div className="w-5 h-5 border border-gray-500 rounded"></div>
            <span className="text-gray-300 font-medium text-sm">Compliance Management</span>
          </div>
        </div>
      </div>
    </div>

    <div>
      <div className="flex items-center space-x-2 mb-4">
        <div className="w-6 h-6 bg-purple-500 rounded-full flex items-center justify-center">
          <span className="text-white text-xs">💼</span>
        </div>
        <h4 className={`${isDark ? 'text-white' : 'text-gray-900'} font-semibold`}>Business Utility Focus</h4>
      </div>
      <p className="text-gray-400 text-sm mb-4">
        Select areas where you evaluate protection and verification solutions
      </p>
      
      <div className="grid grid-cols-2 gap-3">
        <div className="p-3 bg-cyan-500/10 border border-cyan-500/30 rounded-lg cursor-pointer hover:bg-cyan-500/20 transition-colors">
          <div className="flex items-center space-x-2">
            <div className="w-5 h-5 bg-cyan-500 rounded flex items-center justify-center">
              <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <span className="text-cyan-400 font-medium text-sm">Productivity Tools</span>
          </div>
        </div>
        
        <div className="p-3 bg-gray-700/50 border border-gray-600 rounded-lg cursor-pointer hover:bg-gray-600/50 transition-colors">
          <div className="flex items-center space-x-2">
            <div className="w-5 h-5 border border-gray-500 rounded"></div>
            <span className="text-gray-300 font-medium text-sm">Communication Platforms</span>
          </div>
        </div>
        
        <div className="p-3 bg-gray-700/50 border border-gray-600 rounded-lg cursor-pointer hover:bg-gray-600/50 transition-colors">
          <div className="flex items-center space-x-2">
            <div className="w-5 h-5 border border-gray-500 rounded"></div>
            <span className="text-gray-300 font-medium text-sm">Business Analytics</span>
          </div>
        </div>
        
        <div className="p-3 bg-gray-700/50 border border-gray-600 rounded-lg cursor-pointer hover:bg-gray-600/50 transition-colors">
          <div className="flex items-center space-x-2">
            <div className="w-5 h-5 border border-gray-500 rounded"></div>
            <span className="text-gray-300 font-medium text-sm">Process Automation</span>
          </div>
        </div>
        
        <div className="p-3 bg-gray-700/50 border border-gray-600 rounded-lg cursor-pointer hover:bg-gray-600/50 transition-colors">
          <div className="flex items-center space-x-2">
            <div className="w-5 h-5 border border-gray-500 rounded"></div>
            <span className="text-gray-300 font-medium text-sm">Team Collaboration</span>
          </div>
        </div>
        
        <div className="p-3 bg-gray-700/50 border border-gray-600 rounded-lg cursor-pointer hover:bg-gray-600/50 transition-colors">
          <div className="flex items-center space-x-2">
            <div className="w-5 h-5 border border-gray-500 rounded"></div>
            <span className="text-gray-300 font-medium text-sm">IT Infrastructure</span>
          </div>
        </div>
      </div>
    </div>
  </div>
  );
};

// Activity Tab Content
export const ActivityTab = ({ workspace }) => {
  const { isDark } = useTheme();
  const activities = [
    {
      id: 1,
      type: 'deployment',
      title: 'Lab deployed',
      user: 'John Smith',
      time: '2h ago',
      color: 'green'
    },
    {
      id: 2,
      type: 'report',
      title: 'Report generated',
      user: 'Sarah Wilson',
      time: '4h ago',
      color: 'blue'
    },
    {
      id: 3,
      type: 'search',
      title: 'Search completed',
      user: 'Mike Johnson',
      time: '6h ago',
      color: 'orange'
    }
  ];

  const getActivityIcon = (type) => {
    switch (type) {
      case 'deployment':
        return (
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
          </svg>
        );
      case 'report':
        return (
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
        );
      case 'search':
        return (
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        );
      default:
        return null;
    }
  };

  const getColorClasses = (color) => {
    switch (color) {
      case 'green':
        return 'bg-green-500 text-green-400';
      case 'blue':
        return 'bg-blue-500 text-blue-400';
      case 'orange':
        return 'bg-orange-500 text-orange-400';
      default:
        return 'bg-gray-500 text-gray-400';
    }
  };

  return (
    <div className="space-y-4">
      {activities.map((activity) => (
        <div key={activity.id} className={`flex items-center space-x-3 p-3 ${isDark ? 'bg-gray-700/50 hover:bg-gray-700/70' : 'bg-gray-100 hover:bg-gray-200'} rounded-lg transition-colors`}>
          <div className={`w-8 h-8 ${getColorClasses(activity.color).split(' ')[0]} rounded-full flex items-center justify-center`}>
            <div className="text-white">
              {getActivityIcon(activity.type)}
            </div>
          </div>
          <div className="flex-1">
            <p className={`${isDark ? 'text-white' : 'text-gray-900'} font-medium`}>{activity.title}</p>
            <p className={`${isDark ? 'text-gray-400' : 'text-gray-600'} text-sm`}>by {activity.user} • {activity.time}</p>
          </div>
        </div>
      ))}
    </div>
  );
};
