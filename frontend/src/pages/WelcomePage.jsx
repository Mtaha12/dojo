import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { useTheme } from '../contexts/ThemeContext';
import DashboardLayout from '../components/Dashboard/DashboardLayout';

const WelcomePage = () => {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const { isDark } = useTheme();

  return (
    <DashboardLayout>
      {/* Welcome Content */}
      <div className="p-6 overflow-auto">
        <div className="max-w-7xl mx-auto">
            
            {/* Welcome Hero Section */}
            <div className={`relative ${isDark ? 'bg-gradient-to-r from-[#1E3A8A] to-[#3B82F6]' : 'bg-gradient-to-r from-blue-600 to-blue-700'} rounded-2xl p-8 mb-8 overflow-hidden`}>
              {/* Full Background Image */}
              <div className="absolute inset-0 rounded-2xl overflow-hidden">
                <img 
                  src="/dashabordbackground2.png" 
                  alt="AI Brain Background"
                  className="w-full h-full object-cover opacity-30"
                />
                <div className={`absolute inset-0 ${isDark ? 'bg-gradient-to-r from-blue-900/60 to-cyan-800/60' : 'bg-gradient-to-r from-blue-700/60 to-blue-800/60'}`}></div>
              </div>
              
              <div className="relative flex items-center justify-between">
                <div className="flex-1">
                  <h1 className="text-3xl font-bold text-white mb-2">
                    Welcome to SamurAI Dojo, {user?.firstName || user?.given_name || 'User'}
                  </h1>
                  <p className={`${isDark ? 'text-blue-200' : 'text-blue-100'} text-lg mb-4`}>
                    {user?.profile?.jobTitle || 'Healthcare Security Analyst'}
                  </p>
                  <p className={`${isDark ? 'text-blue-100' : 'text-blue-50'} max-w-md`}>
                    Your professional journey starts here. Discover AI-powered 
                    technology solutions tailored to your healthcare environment.
                  </p>
                </div>
                <div className="hidden lg:block">
                  <div className="relative">
                    <div className="text-white text-sm font-semibold bg-cyan-500 bg-opacity-80 px-4 py-2 rounded-full">
                      Explore Products
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Main Content Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
              
              {/* Healthcare Technology Path */}
              <div className={`${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} rounded-2xl p-6 border`}>
                <div className="flex items-center mb-4">
                  <div className="w-10 h-10 bg-green-500 rounded-full flex items-center justify-center mr-3">
                    <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  <h3 className={`text-xl font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>Healthcare Technology Path</h3>
                </div>
                <p className={`${isDark ? 'text-gray-300' : 'text-gray-600'} mb-4`}>
                  Customized solutions for healthcare environments
                </p>
                <div className="flex items-center space-x-2 mb-4">
                  <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center">
                    <span className="text-white text-xs font-bold">1</span>
                  </div>
                  <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center">
                    <span className="text-white text-xs font-bold">2</span>
                  </div>
                  <div className={`w-8 h-8 ${isDark ? 'bg-gray-600' : 'bg-gray-300'} rounded-full flex items-center justify-center`}>
                    <span className={`${isDark ? 'text-gray-400' : 'text-gray-600'} text-xs font-bold`}>3</span>
                  </div>
                  <div className={`w-8 h-8 ${isDark ? 'bg-gray-600' : 'bg-gray-300'} rounded-full flex items-center justify-center`}>
                    <span className={`${isDark ? 'text-gray-400' : 'text-gray-600'} text-xs font-bold`}>4</span>
                  </div>
                </div>
                <button 
                  onClick={() => navigate('/product-search')}
                  className="w-full bg-cyan-500 hover:bg-cyan-600 text-white py-3 px-4 rounded-lg font-medium transition-colors"
                >
                  Start Analysis
                </button>
              </div>

              {/* Trending in Healthcare */}
              <div className={`${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} rounded-2xl p-6 border`}>
                <div className="flex items-center mb-4">
                  <div className="w-10 h-10 bg-orange-500 rounded-full flex items-center justify-center mr-3">
                    <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                    </svg>
                  </div>
                  <h3 className={`text-xl font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>Trending in Healthcare</h3>
                </div>
                <p className={`${isDark ? 'text-gray-300' : 'text-gray-600'} mb-4`}>
                  Stay up-to-date with trending solutions and news
                </p>
                <div className="space-y-2 mb-4">
                  <div className={`flex items-center text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                    <span className="w-2 h-2 bg-green-400 rounded-full mr-2"></span>
                    Zero trust in Healthcare
                  </div>
                  <div className={`flex items-center text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                    <span className="w-2 h-2 bg-blue-400 rounded-full mr-2"></span>
                    GDPR Compliance Solutions
                  </div>
                </div>
                <button 
                  onClick={() => navigate('/analytics')}
                  className="w-full bg-cyan-500 hover:bg-cyan-600 text-white py-3 px-4 rounded-lg font-medium transition-colors"
                >
                  View Trending
                </button>
              </div>

              {/* Platform Tour */}
              <div className={`${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} rounded-xl p-6 border`}>
                <div className="flex items-center mb-4">
                  <div className="w-10 h-10 bg-blue-500 rounded-lg flex items-center justify-center mr-3">
                    <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14.828 14.828a4 4 0 01-5.656 0M9 10h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v3a3 3 0 003 3z" />
                    </svg>
                  </div>
                  <h3 className={`text-xl font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>Platform Tour</h3>
                </div>
                <p className={`${isDark ? 'text-gray-300' : 'text-gray-600'} mb-6`}>
                  Explore our AI Solutions for healthcare security
                </p>
                
                {/* Video Thumbnail */}
                <div className="relative mb-4">
                  <div className="w-full h-32 bg-gradient-to-br from-blue-600 to-purple-700 rounded-lg flex items-center justify-center">
                    <div className="w-12 h-12 bg-white bg-opacity-20 rounded-full flex items-center justify-center">
                      <svg className="w-6 h-6 text-white ml-1" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M8 5v14l11-7z"/>
                      </svg>
                    </div>
                  </div>
                </div>
                
                <button 
                  onClick={() => navigate('/security-labs')}
                  className="w-full bg-cyan-500 hover:bg-cyan-600 text-white py-3 px-4 rounded-lg font-medium transition-colors"
                >
                  Start Tour
                </button>
              </div>

              {/* AI Assistant */}
              <div className={`${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} rounded-xl p-6 border`}>
                <div className="flex items-center mb-4">
                  <div className="w-10 h-10 bg-purple-500 rounded-lg flex items-center justify-center mr-3">
                    <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                    </svg>
                  </div>
                  <h3 className={`text-xl font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>AI Assistant</h3>
                </div>
                <p className={`${isDark ? 'text-gray-300' : 'text-gray-600'} mb-6`}>
                  Get personalized security recommendations based on your profile
                </p>
                
                {/* AI Preview */}
                <div className="relative mb-4">
                  <div className="w-full h-32 bg-gradient-to-br from-purple-600 to-pink-600 rounded-lg flex items-center justify-center">
                    <div className="text-center">
                      <div className="w-8 h-8 bg-white bg-opacity-20 rounded-full mx-auto mb-2 flex items-center justify-center">
                        <span className="text-white text-sm">AI</span>
                      </div>
                      <p className="text-white text-sm">Ready to assist</p>
                    </div>
                  </div>
                </div>
                
                <button 
                  onClick={() => navigate('/dashboard')}
                  className="w-full bg-cyan-500 hover:bg-cyan-600 text-white py-3 px-4 rounded-lg font-medium transition-colors"
                >
                  Chat with AI
                </button>
              </div>
            </div>

            {/* Ready to explore section */}
            <div className={`${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} rounded-xl p-8 border text-center mb-8`}>
              <h2 className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-gray-900'} mb-2`}>
                Ready to explore Technology solutions?
              </h2>
              <p className={`${isDark ? 'text-gray-400' : 'text-gray-600'} mb-6`}>
                Discover targeted recommendations tailored to your needs
              </p>
              
              <div className="flex justify-center space-x-4">
                <button 
                  onClick={() => navigate('/product-search')}
                  className="bg-cyan-500 hover:bg-cyan-600 text-white font-semibold py-3 px-6 rounded-lg transition-colors"
                >
                  Start Discovering
                </button>
                <button 
                  onClick={() => navigate('/analytics')}
                  className={`border ${isDark ? 'border-gray-600 text-gray-300 hover:bg-gray-700' : 'border-gray-300 text-gray-700 hover:bg-gray-100'} font-semibold py-3 px-6 rounded-lg transition-colors`}
                >
                  Browse Catalog
                </button>
                <button 
                  onClick={() => navigate('/security-labs')}
                  className={`border ${isDark ? 'border-gray-600 text-gray-300 hover:bg-gray-700' : 'border-gray-300 text-gray-700 hover:bg-gray-100'} font-semibold py-3 px-6 rounded-lg transition-colors`}
                >
                  View Tech Stacks
                </button>
              </div>
            </div>

            {/* Trusted by section */}
            <div className="text-center">
              <h3 className={`text-lg font-semibold ${isDark ? 'text-gray-400' : 'text-gray-600'} mb-6`}>
                Trusted by security professionals worldwide
              </h3>
              
              <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-8 items-center opacity-80">
                {/* First Row */}
                <div className="flex items-center justify-center h-12">
                  <img src={`/${isDark ? 'DarkBrand' : 'LightBrand'}/google.png`} alt="Google" className="h-8 object-contain" />
                </div>
                <div className="flex items-center justify-center h-12">
                  <img src={`/${isDark ? 'DarkBrand' : 'LightBrand'}/microsoft.png`} alt="Microsoft" className="h-8 object-contain" />
                </div>
                <div className="flex items-center justify-center h-12">
                  <img src={`/${isDark ? 'DarkBrand' : 'LightBrand'}/wiz.png`} alt="WIZ" className="h-8 object-contain" />
                </div>
                <div className="flex items-center justify-center h-12">
                  <img src={`/${isDark ? 'DarkBrand' : 'LightBrand'}/paloalto.png`} alt="Palo Alto" className="h-8 object-contain" />
                </div>
                <div className="flex items-center justify-center h-12">
                  <img src={`/${isDark ? 'DarkBrand' : 'LightBrand'}/aws.png`} alt="AWS" className="h-8 object-contain" />
                </div>
                
                {/* Second Row */}
                <div className="flex items-center justify-center h-12">
                  <img src={`/${isDark ? 'DarkBrand' : 'LightBrand'}/cisco.png`} alt="Cisco" className="h-8 object-contain" />
                </div>
                <div className="flex items-center justify-center h-12">
                  <img src={`/${isDark ? 'DarkBrand' : 'LightBrand'}/crowdstrike.png`} alt="CrowdStrike" className="h-8 object-contain" />
                </div>
                <div className="flex items-center justify-center h-12">
                  <img src={`/${isDark ? 'DarkBrand' : 'LightBrand'}/splunk.png`} alt="Splunk" className="h-8 object-contain" />
                </div>
                <div className="flex items-center justify-center h-12">
                  <img src={`/${isDark ? 'DarkBrand' : 'LightBrand'}/mandinat.png`} alt="Mandiant" className="h-8 object-contain" />
                </div>
                <div className="flex items-center justify-center h-12">
                  <img src={`/${isDark ? 'DarkBrand' : 'LightBrand'}/sentinalone.png`} alt="SentinelOne" className="h-8 object-contain" />
                </div>
              </div>
              <p className={`${isDark ? 'text-gray-500' : 'text-gray-600'} text-sm mt-4`}>50+ Additional Partners</p>
            </div>
          </div>
        </div>
    </DashboardLayout>
  );
};

export default WelcomePage;
