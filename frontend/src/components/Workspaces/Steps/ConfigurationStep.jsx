import React, { useState } from 'react';
import { useTheme } from '../../../contexts/ThemeContext';
import { showSuccess, showError } from '../../../utils/toast';
import jsPDF from 'jspdf';

const ConfigurationStep = ({ formData, setFormData }) => {
  const { isDark } = useTheme();
  const [apiKey, setApiKey] = useState('');

  const updateConfig = (category, field, value) => {
    setFormData({
      ...formData,
      configuration: {
        ...formData.configuration,
        [category]: {
          ...formData.configuration[category],
          [field]: value
        }
      }
    });
  };

  const generateAPIKey = () => {
    // Generate random API key
    const key = 'sk_' + Array.from({length: 32}, () => Math.random().toString(36)[2]).join('');
    setApiKey(key);
    updateConfig('advanced', 'apiKey', key);
    showSuccess('API Key generated successfully!');
  };

  const testWebhook = async () => {
    const webhookUrl = formData.configuration.advanced?.webhookUrl;
    if (!webhookUrl) {
      showError('Please enter a webhook URL');
      return;
    }

    try {
      const response = await fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ test: true, event: 'webhook_test', timestamp: new Date().toISOString() })
      });
      
      if (response.ok) {
        showSuccess('Webhook test successful!');
      } else {
        showError(`Webhook test failed: ${response.status}`);
      }
    } catch (error) {
      showError(`Webhook test failed: ${error.message}`);
    }
  };

  const exportConfigurationPDF = () => {
    const doc = new jsPDF();
    const config = formData.configuration;

    // Title
    doc.setFontSize(20);
    doc.setFont(undefined, 'bold');
    doc.text('Workspace Configuration', 20, 20);

    // Workspace name
    doc.setFontSize(14);
    doc.setFont(undefined, 'normal');
    doc.text(`Workspace: ${formData.name || 'New Workspace'}`, 20, 35);
    doc.text(`Industry: ${formData.industry || 'N/A'}`, 20, 45);
    doc.text(`Country: ${formData.country || 'N/A'}`, 20, 55);

    // Security & Access Control
    doc.setFontSize(16);
    doc.setFont(undefined, 'bold');
    doc.text('Security & Access Control', 20, 70);
    doc.setFontSize(12);
    doc.setFont(undefined, 'normal');
    doc.text(`Require MFA: ${config.security?.requireMFA ? 'Yes' : 'No'}`, 30, 80);
    doc.text(`Allow Guest Access: ${config.security?.allowGuestAccess ? 'Yes' : 'No'}`, 30, 88);
    doc.text(`Session Timeout: ${config.security?.sessionTimeout || 8} hours`, 30, 96);
    doc.text(`IP Whitelist: ${config.security?.ipWhitelist || 'None'}`, 30, 104);
    doc.text(`Require VPN: ${config.security?.requireVPN ? 'Yes' : 'No'}`, 30, 112);
    doc.text(`Encrypt Workspace Data: ${config.security?.encryptData ? 'Yes' : 'No'}`, 30, 120);
    doc.text(`Enable Audit Logs: ${config.security?.enableAuditLogs ? 'Yes' : 'No'}`, 30, 128);

    // Advanced Settings
    doc.setFontSize(16);
    doc.setFont(undefined, 'bold');
    doc.text('Advanced Settings', 20, 145);
    doc.setFontSize(12);
    doc.setFont(undefined, 'normal');
    doc.text(`API Key: ${config.advanced?.apiKey ? '***' + config.advanced.apiKey.slice(-8) : 'Not generated'}`, 30, 155);
    doc.text(`Webhook URL: ${config.advanced?.webhookUrl || 'Not configured'}`, 30, 163);
    doc.text(`Lab Logs Retention: ${config.advanced?.logRetention || 90} days`, 30, 171);

    // Footer
    doc.setFontSize(10);
    doc.setTextColor(150);
    doc.text(`Generated on: ${new Date().toLocaleString()}`, 20, 280);

    // Save PDF
    doc.save(`${formData.name || 'workspace'}-configuration.pdf`);
    showSuccess('Configuration exported successfully!');
  };

  return (
    <div className="space-y-6">
      {/* Export Button - Top Right */}
      <div className="flex justify-end mb-4">
        <button
          onClick={exportConfigurationPDF}
          className="flex items-center gap-2 px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-600 text-white font-medium transition-colors"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          Export Configuration (PDF)
        </button>
      </div>

      {/* Security & Access Control */}
      <div className={`p-6 rounded-xl border ${isDark ? 'bg-gray-800/50 border-gray-700' : 'bg-gray-50 border-gray-200'}`}>
        <div className="flex items-center gap-2 mb-6">
          <svg className="w-5 h-5 text-cyan-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
          </svg>
          <h3 className={`text-lg font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
            Security & Access Control
          </h3>
        </div>

        <div className="space-y-4">
          {/* Require MFA Toggle */}
          <div className="flex items-center justify-between py-3">
            <div className="flex-1">
              <div className={`text-sm font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                Require Multi-Factor Authentication
              </div>
              <div className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                All workspace members must use MFA
              </div>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={formData.configuration.security?.requireMFA || false}
                onChange={(e) => updateConfig('security', 'requireMFA', e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-gray-600 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-cyan-500"></div>
            </label>
          </div>

          {/* Allow Guest Access Toggle */}
          <div className="flex items-center justify-between py-3">
            <div className="flex-1">
              <div className={`text-sm font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                Allow Guest Access
              </div>
              <div className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                Temporary access for external users
              </div>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={formData.configuration.security?.allowGuestAccess || false}
                onChange={(e) => updateConfig('security', 'allowGuestAccess', e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-gray-600 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-cyan-500"></div>
            </label>
          </div>

          <div className="grid grid-cols-2 gap-4 py-3">
            <div>
              <label className={`block text-sm font-semibold mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                Session Timeout (hours)
              </label>
              <select
                value={formData.configuration.security?.sessionTimeout || 8}
                onChange={(e) => updateConfig('security', 'sessionTimeout', parseInt(e.target.value))}
                className={`w-full px-3 py-2 rounded-lg border ${
                  isDark ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300 text-gray-900'
                } focus:outline-none focus:ring-2 focus:ring-cyan-500`}
              >
                <option value={2}>2 hours</option>
                <option value={4}>4 hours</option>
                <option value={8}>8 hours</option>
                <option value={24}>24 hours</option>
              </select>
            </div>

            <div>
              <label className={`block text-sm font-semibold mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                IP Whitelist (Optional)
              </label>
              <input
                type="text"
                value={formData.configuration.security?.ipWhitelist || ''}
                onChange={(e) => updateConfig('security', 'ipWhitelist', e.target.value)}
                placeholder="192.168.1.0/24, 10.0.0.0/8"
                className={`w-full px-3 py-2 rounded-lg border ${
                  isDark ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400' : 'bg-white border-gray-300 text-gray-900 placeholder-gray-500'
                } focus:outline-none focus:ring-2 focus:ring-cyan-500`}
              />
            </div>
          </div>

          {/* Require VPN Connection Toggle */}
          <div className="flex items-center justify-between py-3">
            <div className="flex-1">
              <div className={`text-sm font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                Require VPN Connection
              </div>
              <div className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                Secure encrypted connection for all lab access
              </div>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={formData.configuration.security?.requireVPN || false}
                onChange={(e) => updateConfig('security', 'requireVPN', e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-gray-600 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-cyan-500"></div>
            </label>
          </div>

          {/* Encrypt Workspace Data Toggle */}
          <div className="flex items-center justify-between py-3">
            <div className="flex-1">
              <div className={`text-sm font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                Encrypt Workspace Data
              </div>
              <div className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                AES-256 encryption for all stored files and logs
              </div>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={formData.configuration.security?.encryptData || false}
                onChange={(e) => updateConfig('security', 'encryptData', e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-gray-600 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-cyan-500"></div>
            </label>
          </div>

          {/* Enable Audit Logs Toggle */}
          <div className="flex items-center justify-between py-3">
            <div className="flex-1">
              <div className={`text-sm font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                Enable Audit Logs
              </div>
              <div className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                Track all workspace access and modifications
              </div>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={formData.configuration.security?.enableAuditLogs || false}
                onChange={(e) => updateConfig('security', 'enableAuditLogs', e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-gray-600 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-cyan-500"></div>
            </label>
          </div>
        </div>
      </div>

      {/* Advanced Settings */}
      <div className={`p-6 rounded-xl border ${isDark ? 'bg-gray-800/50 border-gray-700' : 'bg-gray-50 border-gray-200'}`}>
        <div className="flex items-center gap-2 mb-6">
          <svg className="w-5 h-5 text-cyan-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
          <h3 className={`text-lg font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
            Advanced Settings
            <span className={`ml-2 text-xs font-normal ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>(Optional)</span>
          </h3>
        </div>

        <div className="space-y-6">
          {/* API Access */}
          <div>
            <label className={`block text-sm font-semibold mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
              API Access
            </label>
            <div className={`text-xs mb-2 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
              Programmatic access to workspace data
            </div>
            <div className="flex gap-2">
              {apiKey ? (
                <input
                  type="text"
                  value={apiKey}
                  readOnly
                  className={`flex-1 px-3 py-2 rounded-lg border font-mono text-xs ${
                    isDark ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300 text-gray-900'
                  }`}
                />
              ) : (
                <div className="flex-1"></div>
              )}
              <button
                onClick={generateAPIKey}
                className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                  isDark ? 'bg-gray-700 hover:bg-gray-600 text-gray-300' : 'bg-gray-200 hover:bg-gray-300 text-gray-700'
                }`}
              >
                Generate API Key
              </button>
            </div>
          </div>

          {/* Webhooks */}
          <div>
            <label className={`block text-sm font-semibold mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
              Webhooks
            </label>
            <div className={`text-xs mb-2 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
              Receive real-time workspace events
            </div>
            <div className="flex gap-2">
              <input
                type="url"
                value={formData.configuration.advanced?.webhookUrl || ''}
                onChange={(e) => updateConfig('advanced', 'webhookUrl', e.target.value)}
                placeholder="https://your-webhook-url.com"
                className={`flex-1 px-3 py-2 rounded-lg border ${
                  isDark ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400' : 'bg-white border-gray-300 text-gray-900 placeholder-gray-500'
                } focus:outline-none focus:ring-2 focus:ring-cyan-500`}
              />
              <button
                onClick={testWebhook}
                className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                  isDark ? 'bg-gray-700 hover:bg-gray-600 text-gray-300' : 'bg-gray-200 hover:bg-gray-300 text-gray-700'
                }`}
              >
                Test
              </button>
            </div>
          </div>

          {/* Lab Logs Retention Period */}
          <div>
            <label className={`block text-sm font-semibold mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
              Lab Logs Retention Period
            </label>
            <select
              value={formData.configuration.advanced?.logRetention || 90}
              onChange={(e) => updateConfig('advanced', 'logRetention', parseInt(e.target.value))}
              className={`w-full px-3 py-2 rounded-lg border ${
                isDark ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300 text-gray-900'
              } focus:outline-none focus:ring-2 focus:ring-cyan-500`}
            >
              <option value={30}>30 days</option>
              <option value={60}>60 days</option>
              <option value={90}>90 days</option>
              <option value={180}>180 days</option>
              <option value={365}>365 days</option>
            </select>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ConfigurationStep;
