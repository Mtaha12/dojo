import React, { useState, useEffect } from 'react';
import { useTheme } from '../../contexts/ThemeContext';

const NotificationsTab = ({ user }) => {
  const { isDark } = useTheme();
  
  const [notifications, setNotifications] = useState({
    platformUpdates: false,
    consultationInsights: true,
    industryUpdates: true,
    labNotifications: false,
    securityThreats: true,
    complianceDeadlines: true,
    trainingOpportunities: false
  });

  useEffect(() => {
    if (user?.preferences?.notifications) {
      setNotifications({
        platformUpdates: user.preferences.notifications.email || false,
        consultationInsights: user.preferences.notifications.weeklyDigest !== false,
        industryUpdates: user.preferences.notifications.securityAlerts !== false,
        labNotifications: false,
        securityThreats: user.preferences.notifications.securityAlerts !== false,
        complianceDeadlines: user.preferences.notifications.securityAlerts !== false,
        trainingOpportunities: false
      });
    }
  }, [user]);

  const toggleNotification = (key) => {
    setNotifications(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const notificationItems = [
    {
      key: 'platformUpdates',
      label: 'Platform Updates',
      description: 'New features and improvements'
    },
    {
      key: 'consultationInsights',
      label: 'Consultation Insights',
      description: 'Weekly summary of recommendations'
    },
    {
      key: 'industryUpdates',
      label: 'Industry Updates',
      description: 'Relevant industry news and trends'
    },
    {
      key: 'labNotifications',
      label: 'Lab Notifications',
      description: 'Lab completion and results'
    },
    {
      key: 'securityThreats',
      label: 'Security Threats Alerts',
      description: 'Industry-specific security threats and advisories'
    },
    {
      key: 'complianceDeadlines',
      label: 'Compliance Deadlines',
      description: 'Regulatory requirement reminders and updates'
    },
    {
      key: 'trainingOpportunities',
      label: 'Training Opportunities',
      description: 'Certification and professional development'
    }
  ];

  return (
    <div className={`max-w-3xl p-6 rounded-xl border ${
      isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'
    }`}>
      <h3 className={`text-lg font-semibold mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
        Notification Preferences
      </h3>
      <p className={`text-sm mb-6 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
        Manage how you receive updates and alerts
      </p>

      <div className="space-y-1">
        {notificationItems.map((item) => (
          <div key={item.key} className="flex items-center justify-between py-4 border-b border-gray-200 dark:border-gray-700 last:border-0">
            <div className="flex-1">
              <div className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                {item.label}
              </div>
              <div className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                {item.description}
              </div>
            </div>
            <button
              onClick={() => toggleNotification(item.key)}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                notifications[item.key] ? 'bg-cyan-500' : isDark ? 'bg-gray-600' : 'bg-gray-300'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  notifications[item.key] ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

export default NotificationsTab;
