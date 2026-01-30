import React from 'react';
import { useTheme } from '../../../contexts/ThemeContext';

const StandardsStep = ({ formData, setFormData, validationErrors }) => {
  const { isDark } = useTheme();

  const complianceOptions = [
    { id: 'HIPAA', label: 'HIPAA', description: 'Healthcare data protection and privacy' },
    { id: 'PCI DSS', label: 'PCI DSS', description: 'Payment card industry data security' },
    { id: 'SOX', label: 'SOX', description: 'Sarbanes-Oxley financial reporting' },
    { id: 'GDPR', label: 'GDPR', description: 'European data protection regulation' },
    { id: 'CCPA', label: 'CCPA', description: 'California consumer privacy act' },
    { id: 'ISO 27001', label: 'ISO 27001', description: 'Information security management' },
    { id: 'NIST Cybersecurity Framework', label: 'NIST Cybersecurity Framework', description: 'National cybersecurity standards' },
    { id: 'FedRAMP', label: 'FedRAMP', description: 'Federal cloud security authorization' },
    { id: 'FISMA', label: 'FISMA', description: 'Federal information security management' },
    { id: 'CIS Controls', label: 'CIS Controls', description: 'Center for Internet Security authorization' },
    { id: 'COBIT', label: 'COBIT', description: 'IT governance and management framework' },
    { id: 'ITIL', label: 'ITIL', description: 'IT service management best practices' },
    { id: 'CMMC', label: 'CMMC', description: 'Cybersecurity maturity model certification' },
    { id: 'NERC CIP', label: 'NERC CIP', description: 'Critical infrastructure protection' },
    { id: 'FFIEC', label: 'FFIEC', description: 'Financial institution examination council' },
    { id: 'GLBA', label: 'GLBA', description: 'Gramm-Leach-Bliley Act financial privacy' },
    { id: 'FERPA', label: 'FERPA', description: 'Educational records privacy' },
    { id: 'COSO', label: 'COSO', description: 'Committee of Sponsoring Organizations framework' }
  ];

  const toggleCompliance = (standardId) => {
    const newStandards = formData.complianceStandards.includes(standardId)
      ? formData.complianceStandards.filter(id => id !== standardId)
      : [...formData.complianceStandards, standardId];
    
    setFormData({
      ...formData,
      complianceStandards: newStandards
    });
  };

  return (
    <div className="space-y-4">
      {/* Validation Error */}
      {validationErrors?.standards && (
        <div className="flex items-center gap-2 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg text-sm text-red-600 dark:text-red-400">
          <svg className="w-5 h-5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
          </svg>
          {validationErrors.standards}
        </div>
      )}
      
      <div>
        <h3 className={`text-base font-semibold mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
          Compliance & Regulatory Standards
        </h3>
        <p className={`text-sm mb-4 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
          Select applicable compliance frameworks and standards for your workspace
        </p>

        <div className="grid grid-cols-2 gap-3 max-h-[500px] overflow-y-auto custom-scrollbar pr-2">
          {complianceOptions.map((standard) => (
            <button
              key={standard.id}
              onClick={() => toggleCompliance(standard.id)}
              className={`text-left p-4 rounded-lg border transition-all ${
                formData.complianceStandards.includes(standard.id)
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
                    {standard.label}
                  </div>
                  <div className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                    {standard.description}
                  </div>
                </div>
                {formData.complianceStandards.includes(standard.id) && (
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

export default StandardsStep;
