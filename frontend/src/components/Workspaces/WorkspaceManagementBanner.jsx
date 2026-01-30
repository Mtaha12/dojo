import React, { useState } from 'react';
import { useTheme } from '../../contexts/ThemeContext';
import CreateWorkspaceModal from './CreateWorkspaceModal';

const WorkspaceManagementBanner = () => {
  const { isDark } = useTheme();
  const [isModalOpen, setIsModalOpen] = useState(false);

  return (
    <>
      <CreateWorkspaceModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
      />
      <div className={`relative ${isDark ? 'bg-gray-800' : 'bg-gray-100'} rounded-2xl border ${isDark ? 'border-cyan-500/30' : 'border-gray-300'} overflow-hidden`}>
      {/* Background Image with Hexagonal Pattern */}
      <div className="absolute inset-0">
        <img 
          src="/workspaceBackground.png" 
          alt="Hexagonal Background"
          className="w-full h-full object-cover opacity-40"
        />
        <div className={`absolute inset-0 ${isDark ? 'bg-gray-800/60' : 'bg-gray-200/60'}`}></div>
        
        {/* Blue Animated Elements for Light Mode */}
        {!isDark && (
          <>
            {/* Floating Blue Particles */}
            <div className="absolute top-4 left-12 w-2 h-2 bg-blue-400 rounded-full animate-bounce opacity-60" 
                 style={{ animationDelay: '0s', animationDuration: '3s' }}></div>
            <div className="absolute top-8 right-20 w-3 h-3 bg-cyan-500 rounded-full animate-bounce opacity-50" 
                 style={{ animationDelay: '1s', animationDuration: '4s' }}></div>
            <div className="absolute bottom-6 left-24 w-1.5 h-1.5 bg-blue-500 rounded-full animate-bounce opacity-70" 
                 style={{ animationDelay: '2s', animationDuration: '2.5s' }}></div>
            <div className="absolute bottom-12 right-16 w-2.5 h-2.5 bg-cyan-400 rounded-full animate-bounce opacity-60" 
                 style={{ animationDelay: '0.5s', animationDuration: '3.5s' }}></div>
            
            {/* Pulsing Blue Rings */}
            <div className="absolute top-1/2 left-1/4 w-8 h-8 border-2 border-blue-300 rounded-full animate-ping opacity-30" 
                 style={{ animationDelay: '1.5s' }}></div>
            <div className="absolute top-1/3 right-1/3 w-6 h-6 border border-cyan-400 rounded-full animate-ping opacity-40" 
                 style={{ animationDelay: '2.5s' }}></div>
          </>
        )}
      </div>
      
      {/* Content */}
      <div className="relative flex items-center justify-between p-6">
        <div>
          <h2 className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-gray-800'} mb-2`}>
            Workspace Management
          </h2>
          <p className={`${isDark ? 'text-gray-300' : 'text-gray-600'} mb-6`}>
            Manage your workspaces, team members, and settings
          </p>
        </div>
        
        <button 
          onClick={() => setIsModalOpen(true)}
          className="bg-cyan-500 hover:bg-cyan-600 text-white px-6 py-2 rounded-lg font-medium transition-all duration-200 hover:scale-105 hover:shadow-lg hover:shadow-cyan-500/25 flex items-center space-x-2 group"
        >
          <svg className="w-4 h-4 transition-transform duration-200 group-hover:rotate-90" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
          </svg>
          <span>Create Workspace</span>
        </button>
      </div>
      </div>
    </>
  );
};

export default WorkspaceManagementBanner;
