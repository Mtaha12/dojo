import React, { useState } from 'react';
import { useTheme } from '../../contexts/ThemeContext';
import { X, Plus, Award, Search, Check } from 'lucide-react';

const POPULAR_CERTIFICATIONS = [
  { name: 'CISSP', fullName: 'Certified Information Systems Security Professional', category: 'Security' },
  { name: 'CISM', fullName: 'Certified Information Security Manager', category: 'Security' },
  { name: 'CEH', fullName: 'Certified Ethical Hacker', category: 'Security' },
  { name: 'CompTIA Security+', fullName: 'CompTIA Security+', category: 'Security' },
  { name: 'CISA', fullName: 'Certified Information Systems Auditor', category: 'Audit' },
  { name: 'CRISC', fullName: 'Certified in Risk and Information Systems Control', category: 'Risk' },
  { name: 'PMP', fullName: 'Project Management Professional', category: 'Management' },
  { name: 'AWS Certified', fullName: 'AWS Certified Solutions Architect', category: 'Cloud' },
  { name: 'Azure Certified', fullName: 'Microsoft Azure Administrator', category: 'Cloud' },
  { name: 'GIAC', fullName: 'GIAC Security Certifications', category: 'Security' },
  { name: 'ISO 27001 Lead Auditor', fullName: 'ISO 27001 Lead Auditor', category: 'Compliance' },
  { name: 'CCSP', fullName: 'Certified Cloud Security Professional', category: 'Cloud Security' },
  { name: 'OSCP', fullName: 'Offensive Security Certified Professional', category: 'Penetration Testing' },
  { name: 'ITIL', fullName: 'ITIL Foundation', category: 'IT Service Management' }
];

const CertificateDialog = ({ isOpen, onClose, onAddCertification, existingCertifications = [] }) => {
  const { isDark } = useTheme();
  const [searchQuery, setSearchQuery] = useState('');
  const [customCert, setCustomCert] = useState('');
  const [selectedCerts, setSelectedCerts] = useState([]);
  const [showCustomInput, setShowCustomInput] = useState(false);

  if (!isOpen) return null;

  const filteredCertifications = POPULAR_CERTIFICATIONS.filter(cert =>
    !existingCertifications.includes(cert.name) &&
    !existingCertifications.includes(cert.fullName) &&
    (cert.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
     cert.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
     cert.category.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const handleToggleCert = (certName) => {
    setSelectedCerts(prev =>
      prev.includes(certName)
        ? prev.filter(c => c !== certName)
        : [...prev, certName]
    );
  };

  const handleAddCustom = () => {
    if (customCert.trim() && !existingCertifications.includes(customCert.trim())) {
      setSelectedCerts(prev => [...prev, customCert.trim()]);
      setCustomCert('');
      setShowCustomInput(false);
    }
  };

  const handleConfirm = () => {
    selectedCerts.forEach(cert => onAddCertification(cert));
    setSelectedCerts([]);
    setSearchQuery('');
    setCustomCert('');
    setShowCustomInput(false);
    onClose();
  };

  const groupedCerts = filteredCertifications.reduce((acc, cert) => {
    if (!acc[cert.category]) {
      acc[cert.category] = [];
    }
    acc[cert.category].push(cert);
    return acc;
  }, {});

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black bg-opacity-50 backdrop-blur-sm">
      <div
        className={`relative w-full max-w-3xl max-h-[85vh] rounded-2xl shadow-2xl overflow-hidden ${
          isDark ? 'bg-gray-800 text-white' : 'bg-white text-gray-900'
        }`}
      >
        {/* Header */}
        <div className={`sticky top-0 z-10 px-6 py-4 border-b ${
          isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'
        }`}>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-gradient-to-br from-cyan-500 to-blue-600 rounded-lg">
                <Award className="w-6 h-6 text-white" />
              </div>
              <div>
                <h2 className="text-xl font-bold">Add Certifications</h2>
                <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                  Select from popular certifications or add your own
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className={`p-2 rounded-lg transition-colors ${
                isDark ? 'hover:bg-gray-700' : 'hover:bg-gray-100'
              }`}
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Search Bar */}
          <div className="relative">
            <Search className={`absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 ${
              isDark ? 'text-gray-400' : 'text-gray-500'
            }`} />
            <input
              type="text"
              placeholder="Search certifications..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className={`w-full pl-10 pr-4 py-2.5 rounded-lg border transition-colors ${
                isDark
                  ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400 focus:border-cyan-500'
                  : 'bg-white border-gray-300 text-gray-900 placeholder-gray-500 focus:border-cyan-500'
              } focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:ring-opacity-20`}
            />
          </div>

          {/* Selected Count */}
          {selectedCerts.length > 0 && (
            <div className="mt-3 flex items-center gap-2">
              <span className="px-3 py-1 bg-cyan-500 text-white text-sm font-medium rounded-full">
                {selectedCerts.length} selected
              </span>
              <button
                onClick={() => setSelectedCerts([])}
                className={`text-sm ${isDark ? 'text-gray-400 hover:text-white' : 'text-gray-600 hover:text-gray-900'}`}
              >
                Clear all
              </button>
            </div>
          )}
        </div>

        {/* Content */}
        <div className="overflow-y-auto px-6 py-4" style={{ maxHeight: 'calc(85vh - 220px)' }}>
          {/* Custom Certification Input */}
          <div className="mb-6">
            {showCustomInput ? (
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Enter custom certification name..."
                  value={customCert}
                  onChange={(e) => setCustomCert(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleAddCustom()}
                  autoFocus
                  className={`flex-1 px-4 py-2.5 rounded-lg border transition-colors ${
                    isDark
                      ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400 focus:border-cyan-500'
                      : 'bg-white border-gray-300 text-gray-900 placeholder-gray-500 focus:border-cyan-500'
                  } focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:ring-opacity-20`}
                />
                <button
                  onClick={handleAddCustom}
                  disabled={!customCert.trim()}
                  className="px-4 py-2.5 bg-cyan-500 text-white rounded-lg font-medium hover:bg-cyan-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Add
                </button>
                <button
                  onClick={() => {
                    setShowCustomInput(false);
                    setCustomCert('');
                  }}
                  className={`px-4 py-2.5 rounded-lg font-medium transition-colors ${
                    isDark ? 'bg-gray-700 hover:bg-gray-600' : 'bg-gray-100 hover:bg-gray-200'
                  }`}
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                onClick={() => setShowCustomInput(true)}
                className={`w-full px-4 py-3 rounded-lg border-2 border-dashed transition-all flex items-center justify-center gap-2 ${
                  isDark
                    ? 'border-gray-600 text-gray-400 hover:border-cyan-500 hover:text-cyan-500 hover:bg-gray-700'
                    : 'border-gray-300 text-gray-600 hover:border-cyan-500 hover:text-cyan-500 hover:bg-cyan-50'
                }`}
              >
                <Plus className="w-5 h-5" />
                <span className="font-medium">Add Custom Certification</span>
              </button>
            )}
          </div>

          {/* Grouped Certifications */}
          {Object.entries(groupedCerts).map(([category, certs]) => (
            <div key={category} className="mb-6">
              <h3 className={`text-sm font-semibold mb-3 px-2 ${
                isDark ? 'text-gray-400' : 'text-gray-600'
              }`}>
                {category}
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {certs.map((cert) => {
                  const isSelected = selectedCerts.includes(cert.name);
                  return (
                    <button
                      key={cert.name}
                      onClick={() => handleToggleCert(cert.name)}
                      className={`relative p-4 rounded-lg border-2 text-left transition-all ${
                        isSelected
                          ? 'border-cyan-500 bg-cyan-50 dark:bg-cyan-900/20'
                          : isDark
                          ? 'border-gray-700 hover:border-gray-600 hover:bg-gray-700'
                          : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div className={`flex-shrink-0 mt-0.5 w-5 h-5 rounded border-2 flex items-center justify-center transition-colors ${
                          isSelected
                            ? 'bg-cyan-500 border-cyan-500'
                            : isDark
                            ? 'border-gray-600'
                            : 'border-gray-300'
                        }`}>
                          {isSelected && <Check className="w-3 h-3 text-white" />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className={`font-semibold mb-0.5 ${
                            isSelected ? 'text-cyan-600 dark:text-cyan-400' : ''
                          }`}>
                            {cert.name}
                          </div>
                          <div className={`text-xs ${
                            isDark ? 'text-gray-400' : 'text-gray-500'
                          }`}>
                            {cert.fullName}
                          </div>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}

          {filteredCertifications.length === 0 && !showCustomInput && (
            <div className="text-center py-12">
              <Award className={`w-16 h-16 mx-auto mb-4 ${
                isDark ? 'text-gray-600' : 'text-gray-300'
              }`} />
              <p className={`text-lg font-medium mb-2 ${
                isDark ? 'text-gray-400' : 'text-gray-600'
              }`}>
                No certifications found
              </p>
              <p className={`text-sm ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>
                Try a different search or add a custom certification
              </p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className={`sticky bottom-0 px-6 py-4 border-t ${
          isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'
        }`}>
          <div className="flex gap-3 justify-end">
            <button
              onClick={onClose}
              className={`px-6 py-2.5 rounded-lg font-medium transition-colors ${
                isDark
                  ? 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              Cancel
            </button>
            <button
              onClick={handleConfirm}
              disabled={selectedCerts.length === 0}
              className="px-6 py-2.5 bg-gradient-to-r from-cyan-500 to-blue-600 text-white rounded-lg font-medium hover:from-cyan-600 hover:to-blue-700 transition-all shadow-lg shadow-cyan-500/25 disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none"
            >
              Add {selectedCerts.length > 0 && `(${selectedCerts.length})`} Certification{selectedCerts.length !== 1 ? 's' : ''}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CertificateDialog;
