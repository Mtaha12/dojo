import React, { useState } from 'react';
import { useTheme } from '../../contexts/ThemeContext';
import { showSuccess, showError } from '../../utils/toast';

const IntegrationTab = ({ user }) => {
  const { isDark } = useTheme();
  
  const [vmConnection, setVmConnection] = useState({
    connectionType: '',
    hostAddress: '',
    port: '',
    username: '',
    password: ''
  });

  const [showPassword, setShowPassword] = useState(false);
  const [workspaceKey, setWorkspaceKey] = useState('●●●●●●●●●●●●');

  const handleConnectionChange = (field, value) => {
    setVmConnection(prev => ({ ...prev, [field]: value }));
  };

  const handleTestConnection = async () => {
    try {
      showSuccess('Connection test successful!');
    } catch (error) {
      showError('Connection test failed');
    }
  };

  const handleSaveConfiguration = async () => {
    try {
      showSuccess('Configuration saved successfully');
    } catch (error) {
      showError('Failed to save configuration');
    }
  };

  const handleResetWorkspace = () => {
    if (window.confirm('Are you sure you want to reset the workspace? This action cannot be undone.')) {
      showSuccess('Workspace reset successfully');
    }
  };

  const handleExportData = () => {
    showSuccess('Data export started. You will receive an email when complete.');
  };

  return (
    <div className="space-y-6">
      {/* Platform Integration */}
      <div className={`p-6 rounded-xl border ${
        isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'
      }`}>
        <h3 className={`text-lg font-semibold mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
          Platform Integration
        </h3>
        <p className={`text-sm mb-6 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
          Manage your workspace access and integrations
        </p>

        {/* External VM Connection */}
        <div className="mb-6">
          <div className="flex items-center gap-2 mb-4">
            <svg className="w-5 h-5 text-cyan-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
            <h4 className={`font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
              External VM Connection
            </h4>
            <span className={`px-2 py-0.5 rounded text-xs font-medium ${
              isDark ? 'bg-blue-600 text-white' : 'bg-blue-100 text-blue-700'
            }`}>
              Beta
            </span>
          </div>
          <p className={`text-sm mb-4 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
            Connect your external VMs or VMware infrastructure for secure lab access
          </p>

          {/* Connection Type */}
          <div className="mb-4">
            <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
              Connection Type
            </label>
            <select
              value={vmConnection.connectionType}
              onChange={(e) => handleConnectionChange('connectionType', e.target.value)}
              className={`w-full px-4 py-2.5 rounded-lg border ${
                isDark
                  ? 'bg-gray-700 border-gray-600 text-white'
                  : 'bg-white border-gray-300 text-gray-900'
              } focus:outline-none focus:ring-2 focus:ring-cyan-500`}
            >
              <option value="">Select Connection Type</option>
              <option value="ssh">SSH</option>
              <option value="rdp">RDP</option>
              <option value="vmware">VMware vSphere</option>
              <option value="hyperv">Hyper-V</option>
            </select>
          </div>

          {/* Host Address and Port */}
          <div className="grid grid-cols-2 gap-4 mb-4">
            <div>
              <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                Host Address
              </label>
              <input
                type="text"
                value={vmConnection.hostAddress}
                onChange={(e) => handleConnectionChange('hostAddress', e.target.value)}
                placeholder="192.168.1.100"
                className={`w-full px-4 py-2.5 rounded-lg border ${
                  isDark
                    ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-500'
                    : 'bg-white border-gray-300 text-gray-900 placeholder-gray-400'
                } focus:outline-none focus:ring-2 focus:ring-cyan-500`}
              />
            </div>
            <div>
              <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                Port
              </label>
              <input
                type="text"
                value={vmConnection.port}
                onChange={(e) => handleConnectionChange('port', e.target.value)}
                placeholder="443"
                className={`w-full px-4 py-2.5 rounded-lg border ${
                  isDark
                    ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-500'
                    : 'bg-white border-gray-300 text-gray-900 placeholder-gray-400'
                } focus:outline-none focus:ring-2 focus:ring-cyan-500`}
              />
            </div>
          </div>

          {/* Username and Password */}
          <div className="grid grid-cols-2 gap-4 mb-4">
            <div>
              <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                Username
              </label>
              <input
                type="text"
                value={vmConnection.username}
                onChange={(e) => handleConnectionChange('username', e.target.value)}
                placeholder="admin"
                className={`w-full px-4 py-2.5 rounded-lg border ${
                  isDark
                    ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-500'
                    : 'bg-white border-gray-300 text-gray-900 placeholder-gray-400'
                } focus:outline-none focus:ring-2 focus:ring-cyan-500`}
              />
            </div>
            <div>
              <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={vmConnection.password}
                  onChange={(e) => handleConnectionChange('password', e.target.value)}
                  placeholder="●●●●●●"
                  className={`w-full px-4 py-2.5 rounded-lg border ${
                    isDark
                      ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-500'
                      : 'bg-white border-gray-300 text-gray-900 placeholder-gray-400'
                  } focus:outline-none focus:ring-2 focus:ring-cyan-500`}
                />
                <button
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2"
                >
                  <svg className={`w-5 h-5 ${isDark ? 'text-gray-400' : 'text-gray-500'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    {showPassword ? (
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                    ) : (
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                    )}
                  </svg>
                </button>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-2">
            <button
              onClick={handleTestConnection}
              className="flex-1 py-2.5 bg-cyan-500 hover:bg-cyan-600 text-white rounded-lg font-medium transition-colors"
            >
              Test Connection
            </button>
            <button
              onClick={handleSaveConfiguration}
              className={`flex-1 py-2.5 rounded-lg font-medium transition-colors border ${
                isDark
                  ? 'border-cyan-500 text-cyan-500 hover:bg-cyan-500/10'
                  : 'border-cyan-500 text-cyan-500 hover:bg-cyan-50'
              }`}
            >
              Save Configuration
            </button>
          </div>
        </div>

        {/* Workspace Access */}
        <div className="mb-6">
          <h4 className={`font-semibold mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>
            Workspace Access
          </h4>
          <div className="mb-4">
            <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
              Workspace API Key
            </label>
            <div className={`flex items-center gap-2 px-4 py-2.5 rounded-lg border ${
              isDark ? 'bg-gray-700 border-gray-600' : 'bg-gray-50 border-gray-300'
            }`}>
              <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
              </svg>
              <span className={`flex-1 font-mono text-sm ${isDark ? 'text-white' : 'text-gray-900'}`}>
                {workspaceKey}
              </span>
              <button className="text-cyan-500 hover:text-cyan-600">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                </svg>
              </button>
            </div>
          </div>

          <div className="flex gap-2">
            <button
              onClick={handleResetWorkspace}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                isDark
                  ? 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              Reset Workspace
            </button>
            <button
              onClick={handleExportData}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                isDark
                  ? 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              Export Data
            </button>
          </div>
        </div>

        {/* API Usage & Monitoring */}
        <div>
          <h4 className={`font-semibold mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>
            API Usage & Monitoring
          </h4>
          <div className="mb-3">
            <div className="flex items-center justify-between mb-2">
              <span className={`text-sm font-medium ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                Monthly API Calls
              </span>
              <span className="text-cyan-500 font-semibold">
                2,847 / 10,000
              </span>
            </div>
            <div className={`w-full h-2 rounded-full overflow-hidden ${
              isDark ? 'bg-gray-700' : 'bg-gray-200'
            }`}>
              <div className="h-full bg-cyan-500" style={{ width: '28.47%' }} />
            </div>
          </div>

          <div className="flex gap-2">
            <button
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                isDark
                  ? 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              View Usage Details
            </button>
            <button
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                isDark
                  ? 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              Audit Logs
            </button>
          </div>
        </div>
      </div>

      {/* Active Integrations */}
      <div className={`p-6 rounded-xl border ${
        isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'
      }`}>
        <h3 className={`text-lg font-semibold mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>
          Active Integrations
        </h3>

        <div className="space-y-3">
          {/* Healthcare Analytics Integration */}
          <div className={`p-4 rounded-lg border flex items-center justify-between ${
            isDark ? 'bg-gray-700 border-gray-600' : 'bg-gray-50 border-gray-200'
          }`}>
            <div className="flex items-center gap-3">
              <div className={`p-2 rounded-lg ${
                isDark ? 'bg-blue-600/20' : 'bg-blue-100'
              }`}>
                <svg className="w-6 h-6 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                </svg>
              </div>
              <div>
                <div className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                  Healthcare Analytics
                </div>
                <div className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                  Connected via API
                </div>
              </div>
            </div>
            <span className={`px-3 py-1 rounded-full text-xs font-medium ${
              isDark ? 'bg-green-600 text-white' : 'bg-green-100 text-green-700'
            }`}>
              Active
            </span>
          </div>

          {/* Compliance Monitoring Integration */}
          <div className={`p-4 rounded-lg border flex items-center justify-between ${
            isDark ? 'bg-gray-700 border-gray-600' : 'bg-gray-50 border-gray-200'
          }`}>
            <div className="flex items-center gap-3">
              <div className={`p-2 rounded-lg ${
                isDark ? 'bg-cyan-600/20' : 'bg-cyan-100'
              }`}>
                <svg className="w-6 h-6 text-cyan-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                </svg>
              </div>
              <div>
                <div className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                  Compliance Monitoring
                </div>
                <div className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                  Real-time compliance tracking
                </div>
              </div>
            </div>
            <span className={`px-3 py-1 rounded-full text-xs font-medium ${
              isDark ? 'bg-green-600 text-white' : 'bg-green-100 text-green-700'
            }`}>
              Active
            </span>
          </div>
        </div>
      </div>

      {/* SSO Configuration */}
      <div className={`p-6 rounded-xl border ${
        isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'
      }`}>
        <h3 className={`text-lg font-semibold mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>
          SSO Configuration
        </h3>

        <div className={`p-4 rounded-lg border flex items-center justify-between ${
          isDark ? 'bg-gray-700 border-gray-600' : 'bg-gray-50 border-gray-200'
        }`}>
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-lg ${
              isDark ? 'bg-yellow-600/20' : 'bg-yellow-100'
            }`}>
              <svg className="w-6 h-6 text-yellow-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
              </svg>
            </div>
            <div>
              <div className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                SAML 2.0
              </div>
              <div className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                mercy-general.okta.com
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className={`px-3 py-1 rounded-full text-xs font-medium ${
              isDark ? 'bg-green-600 text-white' : 'bg-green-100 text-green-700'
            }`}>
              Connected
            </span>
            <button
              className={`px-3 py-1 rounded-lg text-sm font-medium transition-colors ${
                isDark
                  ? 'bg-gray-600 text-gray-300 hover:bg-gray-500'
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              }`}
            >
              Configure SSO
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default IntegrationTab;
