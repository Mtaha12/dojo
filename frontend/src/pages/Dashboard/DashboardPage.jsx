import React from 'react'
import DashboardLayout from '../../components/Dashboard/DashboardLayout'
import { useTheme } from '../../contexts/ThemeContext'

const DashboardPage = ({ user }) => {
  const { isDark } = useTheme()

  return (
    <DashboardLayout user={user}>
      <div className="p-6 space-y-6">
        {/* Hero Section with Brain Background */}
        <div 
          className="relative bg-gradient-to-r from-blue-600 to-blue-800 dark:from-blue-800 dark:to-blue-900 rounded-2xl p-8 overflow-hidden group transition-all duration-300 hover:shadow-2xl"
          style={{
            backgroundImage: `url('/backgroundDashabord.jpg')`,
            backgroundSize: '150%',
            backgroundPosition: 'center',
            backgroundBlendMode: 'overlay'
          }}
        >
          {/* Animated background overlay */}
          <div className="absolute inset-0 bg-gradient-to-r from-blue-600/80 to-blue-800/80 dark:from-blue-800/80 dark:to-blue-900/80"></div>
          
          {/* Floating animation elements */}
          <div className="absolute top-4 right-4 w-2 h-2 bg-white/30 rounded-full animate-pulse"></div>
          <div className="absolute top-8 right-16 w-1 h-1 bg-cyan-300/50 rounded-full animate-ping" style={{animationDelay: '0.5s'}}></div>
          <div className="absolute top-12 right-8 w-1.5 h-1.5 bg-blue-200/40 rounded-full animate-pulse" style={{animationDelay: '1s'}}></div>

          <div className="relative z-10 flex items-center justify-between">
            <div className="transform group-hover:translate-x-2 transition-transform duration-300">
              <h2 className="text-3xl font-bold text-white mb-2 animate-fade-in">
                Welcome, Erika
              </h2>
              <p className="text-blue-200 text-sm mb-4">
                Last active: 2 hours ago
              </p>
              <div className="flex items-center space-x-4">
                <div className="bg-white/20 hover:bg-white/30 text-white px-4 py-2 rounded-lg text-sm font-medium transition-all duration-300 backdrop-blur-sm border border-white/10 hover:border-white/20 hover:scale-105">
                  📊 Training Completed - 78% Complete
                </div>
                <div className="bg-white/20 hover:bg-white/30 text-white px-4 py-2 rounded-lg text-sm font-medium transition-all duration-300 backdrop-blur-sm border border-white/10 hover:border-white/20 hover:scale-105">
                  📈 Productivity Review
                </div>
              </div>
            </div>
            <div className="flex items-center space-x-4 transform group-hover:translate-x-2 transition-transform duration-300">
              <button className="bg-cyan-500 hover:bg-cyan-600 text-white px-6 py-2 rounded-lg font-medium transition-all duration-300 hover:shadow-lg hover:scale-105 hover:-translate-y-1">
                New Session
              </button>
              <button className="bg-white/20 hover:bg-white/30 text-white px-6 py-2 rounded-lg font-medium transition-all duration-300 backdrop-blur-sm border border-white/10 hover:border-white/20 hover:shadow-lg hover:scale-105">
                View Reports
              </button>
              <button className="bg-white/20 hover:bg-white/30 text-white px-6 py-2 rounded-lg font-medium transition-all duration-300 backdrop-blur-sm border border-white/10 hover:border-white/20 hover:shadow-lg hover:scale-105">
                Resume Project
              </button>
            </div>
          </div>
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column - Main Cards */}
          <div className="lg:col-span-2 space-y-6">
            {/* AI Recommendations & Recent Labs */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* AI Recommendations */}
              <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 group hover:shadow-lg transition-all duration-300 hover:scale-[1.02]">
                <div className="p-4 border-b border-gray-200 dark:border-gray-700">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <div className="w-5 h-5 bg-blue-100 dark:bg-blue-900 rounded flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                        <svg className="w-3 h-3 text-blue-600 dark:text-blue-400" fill="currentColor" viewBox="0 0 24 24">
                          <path d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"/>
                        </svg>
                      </div>
                      <h3 className="font-medium text-gray-900 dark:text-white">AI Recommendations</h3>
                    </div>
                    <span className="text-xs bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200 px-2 py-1 rounded-full animate-pulse">
                      99% Accuracy
                    </span>
                  </div>
                </div>
                <div className="p-4 space-y-4">
                  {/* Microsoft 365 Suite */}
                  <div className="bg-gradient-to-br from-cyan-500 to-cyan-600 rounded-lg p-4 text-white transform hover:scale-105 transition-all duration-300 hover:shadow-xl group/card">
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="font-medium group-hover/card:translate-x-1 transition-transform duration-300">Microsoft 365 Suite</h4>
                      <span className="text-xs bg-white/20 px-2 py-1 rounded animate-bounce">+23%</span>
                    </div>
                    <p className="text-sm text-cyan-100 mb-3">Productivity optimization potential</p>
                    <div className="text-2xl font-bold mb-1 group-hover/card:scale-110 transition-transform duration-300">+23%</div>
                    <p className="text-xs text-cyan-200">productivity gain potential</p>
                    
                    {/* Animated background elements */}
                    <div className="absolute top-2 right-2 w-1 h-1 bg-white/30 rounded-full animate-ping"></div>
                    <div className="absolute bottom-2 left-2 w-0.5 h-0.5 bg-white/20 rounded-full animate-pulse" style={{animationDelay: '0.5s'}}></div>
                  </div>
                  
                  {/* Slack Enterprise Grid */}
                  <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-4 hover:border-blue-300 dark:hover:border-blue-600 transition-all duration-300 hover:bg-gray-50 dark:hover:bg-gray-700/50 group/slack">
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="font-medium text-gray-900 dark:text-white group-hover/slack:translate-x-1 transition-transform duration-300">Slack Enterprise Grid</h4>
                      <span className="text-xs bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 px-2 py-1 rounded group-hover/slack:scale-105 transition-transform duration-300">+16%</span>
                    </div>
                    <p className="text-sm text-gray-600 dark:text-gray-400">Team collaboration enhancement</p>
                  </div>
                </div>
              </div>

              {/* Recent Labs & Environment */}
              <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700">
                <div className="p-4 border-b border-gray-200 dark:border-gray-700">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <div className="w-5 h-5 bg-orange-100 dark:bg-orange-900 rounded flex items-center justify-center">
                        <svg className="w-3 h-3 text-orange-600 dark:text-orange-400" fill="currentColor" viewBox="0 0 24 24">
                          <path d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"/>
                        </svg>
                      </div>
                      <h3 className="font-medium text-gray-900 dark:text-white">Recent Labs & Environment</h3>
                    </div>
                    <span className="text-xs bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 px-2 py-1 rounded-full">
                      Deploy Environment
                    </span>
                  </div>
                </div>
                <div className="p-4 space-y-4">
                  {/* Office 365 Setup */}
                  <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                    <div className="flex items-center space-x-3">
                      <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                      <div>
                        <h4 className="text-sm font-medium text-gray-900 dark:text-white">Office 365 Setup</h4>
                        <p className="text-xs text-gray-500 dark:text-gray-400">Exchange Security Mechanisms</p>
                      </div>
                    </div>
                    <span className="text-xs text-green-600 dark:text-green-400">Active</span>
                  </div>

                  {/* Network Security Test */}
                  <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                    <div className="flex items-center space-x-3">
                      <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                      <div>
                        <h4 className="text-sm font-medium text-gray-900 dark:text-white">Network Security Test</h4>
                        <p className="text-xs text-gray-500 dark:text-gray-400">DNS SOCSEC Workspaces</p>
                      </div>
                    </div>
                    <span className="text-xs text-green-600 dark:text-green-400">Active</span>
                  </div>

                  <div className="pt-2">
                    <h5 className="text-sm font-medium text-gray-900 dark:text-white mb-2">Recent Activity</h5>
                    <div className="space-y-2">
                      <div className="flex items-center space-x-2">
                        <div className="w-6 h-6 bg-blue-100 dark:bg-blue-900 rounded-full flex items-center justify-center">
                          <span className="text-xs text-blue-600 dark:text-blue-400">T</span>
                        </div>
                        <div className="flex-1">
                          <p className="text-xs text-gray-900 dark:text-white">Teams Integration Lab</p>
                          <p className="text-xs text-gray-500 dark:text-gray-400">Completed 23 min • 1 hr test session</p>
                        </div>
                        <span className="text-xs text-gray-400">Completed</span>
                      </div>

                      <div className="flex items-center space-x-2">
                        <div className="w-6 h-6 bg-orange-100 dark:bg-orange-900 rounded-full flex items-center justify-center">
                          <span className="text-xs text-orange-600 dark:text-orange-400">F</span>
                        </div>
                        <div className="flex-1">
                          <p className="text-xs text-gray-900 dark:text-white">Firewall Configuration</p>
                          <p className="text-xs text-gray-500 dark:text-gray-400">Completed 4h ago • 1.5 hr test session</p>
                        </div>
                        <span className="text-xs text-gray-400">Completed</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Business Intelligence & Recent Activity */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Business Intelligence */}
              <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 group hover:shadow-xl transition-all duration-300 hover:scale-[1.02]">
                <div className="p-4 border-b border-gray-200 dark:border-gray-700">
                  <div className="flex items-center space-x-2">
                    <div className="w-5 h-5 bg-cyan-100 dark:bg-cyan-900 rounded flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                      <svg className="w-3 h-3 text-cyan-600 dark:text-cyan-400" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"/>
                      </svg>
                    </div>
                    <h3 className="font-medium text-gray-900 dark:text-white">Business Intelligence</h3>
                  </div>
                </div>
                <div className="p-6 text-center">
                  <div className="text-4xl font-bold text-cyan-500 mb-2 group-hover:scale-110 transition-all duration-300 animate-float">78</div>
                  <p className="text-sm text-green-600 dark:text-green-400 mb-4 animate-pulse">+15 this quarter</p>
                  
                  <div className="grid grid-cols-3 gap-4 mb-4">
                    <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-3 hover:bg-green-50 dark:hover:bg-green-900/20 transition-all duration-300 group/metric transform hover:scale-105">
                      <div className="text-lg font-bold text-gray-900 dark:text-white group-hover/metric:text-green-600 dark:group-hover/metric:text-green-400 transition-colors duration-300">+19</div>
                      <p className="text-xs text-gray-600 dark:text-gray-400">Productivity Tools</p>
                    </div>
                    <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-3 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-all duration-300 group/metric transform hover:scale-105">
                      <div className="text-lg font-bold text-gray-900 dark:text-white group-hover/metric:text-blue-600 dark:group-hover/metric:text-blue-400 transition-colors duration-300">8</div>
                      <p className="text-xs text-gray-600 dark:text-gray-400">Security Posture</p>
                    </div>
                    <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-3 hover:bg-orange-50 dark:hover:bg-orange-900/20 transition-all duration-300 group/metric transform hover:scale-105">
                      <div className="text-lg font-bold text-gray-900 dark:text-white group-hover/metric:text-orange-600 dark:group-hover/metric:text-orange-400 transition-colors duration-300">-5</div>
                      <p className="text-xs text-gray-600 dark:text-gray-400">Process Efficiency</p>
                    </div>
                  </div>

                  <div className="bg-cyan-100 dark:bg-cyan-900/30 rounded-lg p-3 hover:bg-cyan-200 dark:hover:bg-cyan-900/50 transition-colors duration-300">
                    <p className="text-sm font-medium text-cyan-800 dark:text-cyan-200">Top 20% in Manufacturing</p>
                  </div>
                </div>
              </div>

              {/* Recent Activity */}
              <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 group hover:shadow-xl transition-all duration-300 hover:scale-[1.02]">
                <div className="p-4 border-b border-gray-200 dark:border-gray-700">
                  <div className="flex items-center space-x-2">
                    <div className="w-5 h-5 bg-purple-100 dark:bg-purple-900 rounded flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                      <svg className="w-3 h-3 text-purple-600 dark:text-purple-400" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
                      </svg>
                    </div>
                    <h3 className="font-medium text-gray-900 dark:text-white">Recent Activity</h3>
                  </div>
                </div>
                <div className="p-4 space-y-3">
                  <div className="flex items-center space-x-3 p-2 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-all duration-300 group/activity">
                    <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse group-hover/activity:scale-125 transition-transform duration-300"></div>
                    <div className="flex-1 group-hover/activity:translate-x-1 transition-transform duration-300">
                      <p className="text-sm font-medium text-gray-900 dark:text-white">Productivity Suite Comparison</p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">2m</p>
                    </div>
                  </div>

                  <div className="flex items-center space-x-3 p-2 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-all duration-300 group/activity">
                    <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse group-hover/activity:scale-125 transition-transform duration-300" style={{animationDelay: '0.2s'}}></div>
                    <div className="flex-1 group-hover/activity:translate-x-1 transition-transform duration-300">
                      <p className="text-sm font-medium text-gray-900 dark:text-white">Security Assessment Report</p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">15m</p>
                    </div>
                  </div>

                  <div className="flex items-center space-x-3 p-2 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-all duration-300 group/activity">
                    <div className="w-2 h-2 bg-orange-500 rounded-full animate-pulse group-hover/activity:scale-125 transition-transform duration-300" style={{animationDelay: '0.4s'}}></div>
                    <div className="flex-1 group-hover/activity:translate-x-1 transition-transform duration-300">
                      <p className="text-sm font-medium text-gray-900 dark:text-white">Teams Integration Deployed</p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">1h</p>
                    </div>
                  </div>

                  <div className="flex items-center space-x-3 p-2 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-all duration-300 group/activity">
                    <div className="w-2 h-2 bg-purple-500 rounded-full animate-pulse group-hover/activity:scale-125 transition-transform duration-300" style={{animationDelay: '0.6s'}}></div>
                    <div className="flex-1 group-hover/activity:translate-x-1 transition-transform duration-300">
                      <p className="text-sm font-medium text-gray-900 dark:text-white">Workflow Automation Setup</p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">2h</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column - Sidebar Content */}
          <div className="space-y-6">
            {/* Current Workspace */}
            <div className="bg-white dark:bg-gray-800 rounded-xl p-6 border border-gray-200 dark:border-gray-700">
              <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-4">
                Current Workspace
              </h3>
              <div className="space-y-3">
                <div className="flex items-center space-x-3 p-3 bg-purple-50 dark:bg-purple-900/20 rounded-lg">
                  <div className="w-8 h-8 bg-purple-500 rounded-lg flex items-center justify-center">
                    <span className="text-white text-sm font-bold">E</span>
                  </div>
                  <div>
                    <div className="text-sm font-medium text-gray-900 dark:text-white">Erika - Workspace</div>
                    <div className="text-xs text-gray-500 dark:text-gray-400">Healthcare</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="bg-white dark:bg-gray-800 rounded-xl p-6 border border-gray-200 dark:border-gray-700">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                Ready to explore Technology solutions?
              </h3>
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                Discover product recommendations tailored to your needs
              </p>
              <div className="space-y-3">
                <button className="w-full bg-cyan-500 hover:bg-cyan-600 text-white py-2 px-4 rounded-lg text-sm font-medium transition-colors">
                  Start Product Search
                </button>
                <button className="w-full border border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 py-2 px-4 rounded-lg text-sm font-medium transition-colors">
                  Browse by Category
                </button>
                <button className="w-full border border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 py-2 px-4 rounded-lg text-sm font-medium transition-colors">
                  View Use Cases
                </button>
              </div>
            </div>

            {/* Trusted Partners */}
            <div className="bg-white dark:bg-gray-800 rounded-xl p-6 border border-gray-200 dark:border-gray-700 hover:shadow-lg transition-all duration-300">
              <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-4">
                Trusted by security professionals worldwide
              </h3>
              <div className="grid grid-cols-3 gap-4">
                <div className="flex items-center justify-center p-2 bg-gray-50 dark:bg-gray-700 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors duration-300 group">
                  <span className="text-xs font-medium text-gray-600 dark:text-gray-400 group-hover:text-blue-600 dark:group-hover:text-blue-400">Google</span>
                </div>
                <div className="flex items-center justify-center p-2 bg-gray-50 dark:bg-gray-700 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors duration-300 group">
                  <span className="text-xs font-medium text-gray-600 dark:text-gray-400 group-hover:text-blue-600 dark:group-hover:text-blue-400">Microsoft</span>
                </div>
                <div className="flex items-center justify-center p-2 bg-gray-50 dark:bg-gray-700 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors duration-300 group">
                  <span className="text-xs font-medium text-gray-600 dark:text-gray-400 group-hover:text-blue-600 dark:group-hover:text-blue-400">AWS</span>
                </div>
                <div className="flex items-center justify-center p-2 bg-gray-50 dark:bg-gray-700 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors duration-300 group">
                  <span className="text-xs font-medium text-gray-600 dark:text-gray-400 group-hover:text-blue-600 dark:group-hover:text-blue-400">Cisco</span>
                </div>
                <div className="flex items-center justify-center p-2 bg-gray-50 dark:bg-gray-700 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors duration-300 group">
                  <span className="text-xs font-medium text-gray-600 dark:text-gray-400 group-hover:text-blue-600 dark:group-hover:text-blue-400">Splunk</span>
                </div>
                <div className="flex items-center justify-center p-2 bg-gray-50 dark:bg-gray-700 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors duration-300 group">
                  <span className="text-xs font-medium text-gray-600 dark:text-gray-400 group-hover:text-blue-600 dark:group-hover:text-blue-400">Palo Alto</span>
                </div>
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400 text-center mt-4">
                50+ Additional Partners
              </p>
            </div>
          </div>
        </div>

        {/* Bottom CTA Section */}
        <div className="bg-white dark:bg-gray-800 rounded-2xl p-8 border border-gray-200 dark:border-gray-700 text-center mt-8">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
            Ready to explore cybersecurity solutions?
          </h2>
          <p className="text-gray-600 dark:text-gray-400 mb-6 max-w-2xl mx-auto">
            Discover AI-powered product recommendations tailored to your needs
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
            <button className="bg-cyan-500 hover:bg-cyan-600 text-white px-6 py-3 rounded-lg font-medium transition-all duration-300 hover:shadow-lg hover:scale-105">
              Start Product Search
            </button>
            <button className="border border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 px-6 py-3 rounded-lg font-medium transition-all duration-300 hover:shadow-lg hover:scale-105">
              Browse by Category
            </button>
            <button className="border border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 px-6 py-3 rounded-lg font-medium transition-all duration-300 hover:shadow-lg hover:scale-105">
              View Use Cases
            </button>
          </div>
        </div>

        {/* Trusted by Section - Full Width at Bottom */}
        <div className="bg-white dark:bg-gray-800 rounded-2xl p-8 border border-gray-200 dark:border-gray-700 mt-8">
          <div className="text-center mb-8">
            <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
              Trusted by security professionals worldwide
            </h3>
            <p className="text-gray-600 dark:text-gray-400">
              Leading organizations rely on our platform
            </p>
          </div>
          
          <div className="flex flex-wrap items-center justify-center gap-8 opacity-60 dark:opacity-40">
            {/* Google */}
            <div className="flex items-center justify-center p-4 hover:opacity-100 transition-all duration-300 transform hover:scale-110">
              <img src="/LightBrand/google.png" alt="Google" className="h-8 dark:hidden" />
              <img src="/DarkBrand/google.png" alt="Google" className="h-8 hidden dark:block" />
            </div>
            
            {/* Microsoft */}
            <div className="flex items-center justify-center p-4 hover:opacity-100 transition-all duration-300 transform hover:scale-110">
              <img src="/LightBrand/microsoft.png" alt="Microsoft" className="h-8 dark:hidden" />
              <img src="/DarkBrand/microsoft.png" alt="Microsoft" className="h-8 hidden dark:block" />
            </div>
            
            {/* AWS */}
            <div className="flex items-center justify-center p-4 hover:opacity-100 transition-all duration-300 transform hover:scale-110">
              <img src="/LightBrand/aws.png" alt="AWS" className="h-8 dark:hidden" />
              <img src="/DarkBrand/aws.png" alt="AWS" className="h-8 hidden dark:block" />
            </div>
            
            {/* Cisco */}
            <div className="flex items-center justify-center p-4 hover:opacity-100 transition-all duration-300 transform hover:scale-110">
              <img src="/LightBrand/cisco.png" alt="Cisco" className="h-8 dark:hidden" />
              <img src="/DarkBrand/cisco.png" alt="Cisco" className="h-8 hidden dark:block" />
            </div>
            
            {/* Splunk */}
            <div className="flex items-center justify-center p-4 hover:opacity-100 transition-all duration-300 transform hover:scale-110">
              <img src="/LightBrand/splunk.png" alt="Splunk" className="h-8 dark:hidden" />
              <img src="/DarkBrand/splunk.png" alt="Splunk" className="h-8 hidden dark:block" />
            </div>
          </div>
          
          <div className="text-center mt-6">
            <p className="text-sm text-gray-500 dark:text-gray-400">
              50+ Additional Partners
            </p>
          </div>
        </div>
      </div>
    </DashboardLayout>
  )
}

export default DashboardPage
