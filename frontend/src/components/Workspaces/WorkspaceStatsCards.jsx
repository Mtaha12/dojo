import React from 'react';
import { useTheme } from '../../contexts/ThemeContext';

const WorkspaceStatsCards = () => {
  const { isDark } = useTheme();

  const stats = [
    {
      title: 'Active Workspaces',
      value: '10',
      icon: (
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
        </svg>
      ),
      bgColor: 'bg-yellow-500',
      hoverBgColor: 'hover:bg-yellow-600'
    },
    {
      title: 'Team Members',
      value: '6',
      icon: (
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197m13.5-9a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0z" />
        </svg>
      ),
      bgColor: 'bg-blue-500',
      hoverBgColor: 'hover:bg-blue-600'
    },
    {
      title: 'Active Labs',
      value: '15',
      icon: (
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
        </svg>
      ),
      bgColor: 'bg-green-500',
      hoverBgColor: 'hover:bg-green-600'
    }
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      {stats.map((stat, index) => (
        <div
          key={index}
          className={`${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} 
            rounded-xl p-6 border border-cyan-500/20 hover:border-cyan-400/40 
            transition-all duration-300 hover:scale-105 hover:shadow-lg hover:shadow-cyan-500/10 
            cursor-pointer group animate-fade-in-up`}
          style={{ animationDelay: `${index * 150}ms` }}
        >
          <div className="flex items-center justify-between">
            <div>
              <p className={`${isDark ? 'text-gray-300' : 'text-gray-600'} text-sm font-medium mb-1`}>
                {stat.title}
              </p>
              <p className={`text-3xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                {stat.value}
              </p>
            </div>
            
            <div className={`${stat.bgColor} ${stat.hoverBgColor} 
              rounded-lg p-3 text-white transition-all duration-200 
              group-hover:scale-110 group-hover:rotate-3`}>
              {stat.icon}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};

export default WorkspaceStatsCards;
