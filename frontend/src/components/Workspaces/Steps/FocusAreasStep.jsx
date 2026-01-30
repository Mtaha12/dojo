import React from 'react';
import { useTheme } from '../../../contexts/ThemeContext';

const FocusAreasStep = ({ formData, setFormData, validationErrors }) => {
  const { isDark } = useTheme();
  
  const hasSelections = formData.focusAreas.security.length > 0 || formData.focusAreas.business.length > 0;

  const securityAreas = [
    { id: 'Financial Protection', label: 'Financial Protection', description: 'Financial incident security validation' },
    { id: 'Network Security', label: 'Network Security', description: 'Firewall, IDS/IPS, and network monitoring' },
    { id: 'Identity & Access Management', label: 'Identity & Access Management', description: 'SSO, MFA, and identity governance' },
    { id: 'Data Protection', label: 'Data Protection', description: 'DLP, encryption, and data governance' },
    { id: 'Cloud Security', label: 'Cloud Security', description: 'CSPM, CWPP, and cloud-native security' },
    { id: 'Vulnerability Management', label: 'Vulnerability Management', description: 'Scanning, assessment, and remediation' },
    { id: 'Incident Response', label: 'Incident Response', description: 'SOAR, forensics, and incident management' },
    { id: 'Compliance Management', label: 'Compliance Management', description: 'GRC, audit, and regulatory compliance' },
    { id: 'Threat Intelligence', label: 'Threat Intelligence', description: 'Threat feeds, analysis, and hunting' },
    { id: 'Security Awareness', label: 'Security Awareness', description: 'Training, phishing simulation, and education' },
    { id: 'Application Security', label: 'Application Security', description: 'SAST, DAST, and application protection' },
    { id: 'Zero Trust Architecture', label: 'Zero Trust Architecture', description: 'Zero trust network and security frameworks' }
  ];

  const businessAreas = [
    { id: 'Business Intelligence', label: 'Business Intelligence', description: 'Analytics, reporting, and data visualization' },
    { id: 'Collaboration Tools', label: 'Collaboration Tools', description: 'Communication, file sharing, and teamwork' },
    { id: 'Project Management', label: 'Project Management', description: 'Planning, tracking, and resource management' },
    { id: 'Customer Relationship Management', label: 'Customer Relationship Management', description: 'CRM, sales, and customer service tools' }
  ];

  const toggleFocusArea = (category, areaId) => {
    const currentAreas = formData.focusAreas[category];
    const newAreas = currentAreas.includes(areaId)
      ? currentAreas.filter(id => id !== areaId)
      : [...currentAreas, areaId];
    
    setFormData({
      ...formData,
      focusAreas: {
        ...formData.focusAreas,
        [category]: newAreas
      }
    });
  };

  return (
    <div className="space-y-6">
      {/* Validation Error */}
      {validationErrors?.focusAreas && (
        <div className="flex items-center gap-2 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg text-sm text-red-600 dark:text-red-400">
          <svg className="w-5 h-5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
          </svg>
          {validationErrors.focusAreas}
        </div>
      )}
      
      {/* Security & Compliance Focus */}
      <div>
        <div className="flex items-center gap-2 mb-4">
          <svg className="w-5 h-5 text-cyan-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
          </svg>
          <h3 className={`text-base font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
            Security & Compliance Focus
          </h3>
        </div>
        <p className={`text-sm mb-4 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
          Select security and compliance areas for evaluation and testing
        </p>

        <div className="grid grid-cols-2 gap-3 max-h-96 overflow-y-auto custom-scrollbar pr-2">
          {securityAreas.map((area) => (
            <button
              key={area.id}
              onClick={() => toggleFocusArea('security', area.id)}
              className={`text-left p-4 rounded-lg border transition-all ${
                formData.focusAreas.security.includes(area.id)
                  ? isDark
                    ? 'bg-cyan-900/30 border-cyan-500 ring-2 ring-cyan-500'
                    : 'bg-cyan-50 border-cyan-500 ring-2 ring-cyan-500'
                  : isDark
                  ? 'bg-gray-700/30 border-gray-600 hover:border-gray-500'
                  : 'bg-white border-gray-200 hover:border-gray-300'
              }`}
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className={`text-sm font-semibold mb-1 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                    {area.label}
                  </div>
                  <div className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                    {area.description}
                  </div>
                </div>
                {formData.focusAreas.security.includes(area.id) && (
                  <svg className="w-5 h-5 text-cyan-500 flex-shrink-0 ml-2" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                  </svg>
                )}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Business & Operations Focus */}
      <div>
        <div className="flex items-center gap-2 mb-4">
          <svg className="w-5 h-5 text-cyan-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
          </svg>
          <h3 className={`text-base font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
            Business & Operations Focus
          </h3>
        </div>
        <p className={`text-sm mb-4 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
          Select business and operational tools for evaluation
        </p>

        <div className="grid grid-cols-2 gap-3">
          {businessAreas.map((area) => (
            <button
              key={area.id}
              onClick={() => toggleFocusArea('business', area.id)}
              className={`text-left p-4 rounded-lg border transition-all ${
                formData.focusAreas.business.includes(area.id)
                  ? isDark
                    ? 'bg-cyan-900/30 border-cyan-500 ring-2 ring-cyan-500'
                    : 'bg-cyan-50 border-cyan-500 ring-2 ring-cyan-500'
                  : isDark
                  ? 'bg-gray-700/30 border-gray-600 hover:border-gray-500'
                  : 'bg-white border-gray-200 hover:border-gray-300'
              }`}
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className={`text-sm font-semibold mb-1 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                    {area.label}
                  </div>
                  <div className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                    {area.description}
                  </div>
                </div>
                {formData.focusAreas.business.includes(area.id) && (
                  <svg className="w-5 h-5 text-cyan-500 flex-shrink-0 ml-2" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                  </svg>
                )}
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default FocusAreasStep;
