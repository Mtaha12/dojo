import React, { useState } from 'react';
import { useTheme } from '../../contexts/ThemeContext';

const CreateWorkspaceModal = ({ isOpen, onClose }) => {
  const { isDark } = useTheme();
  const [formData, setFormData] = useState({
    workspaceName: '',
    description: '',
    inviteEmails: '',
    professionalStandards: {
      'NCA Critical Infrastructure Framework': true,
      'PDPL': true,
      'ISO 27001': true
    },
    additionalStandards: {
      'NIST Standards': false,
      'ACSG Guidelines': false,
      'BFSIG': false,
      'BSI GS': false,
      'BIS Standards': false,
      'ACHP Guidelines': false,
      'ANSSI Framework': false,
      'BCB Guidelines': false,
      'BaFin Guidelines': false
    }
  });

  if (!isOpen) return null;

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleStandardChange = (category, standard) => {
    setFormData(prev => ({
      ...prev,
      [category]: {
        ...prev[category],
        [standard]: !prev[category][standard]
      }
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    // Handle workspace creation logic here
    console.log('Creating workspace:', formData);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      ></div>
      
      {/* Modal */}
      <div className={`relative ${isDark ? 'bg-gray-800' : 'bg-white'} rounded-2xl w-full max-w-lg max-h-[90vh] overflow-hidden`}>
        {/* Header */}
        <div className={`flex items-center justify-between p-6 border-b ${isDark ? 'border-gray-600' : 'border-gray-200'}`}>
          <h2 className={`text-xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>Create New Workspace</h2>
          <button
            onClick={onClose}
            className={`${isDark ? 'text-gray-400 hover:text-gray-300' : 'text-gray-500 hover:text-gray-700'} transition-colors`}
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Form */}
        <div className="overflow-y-auto max-h-[calc(90vh-140px)] scrollbar-hide">
          <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Workspace Name */}
          <div>
            <label className={`block ${isDark ? 'text-gray-300' : 'text-gray-700'} text-sm font-medium mb-2`}>
              Workspace Name
            </label>
            <input
              type="text"
              name="workspaceName"
              value={formData.workspaceName}
              onChange={handleInputChange}
              placeholder="e.g., Marketing SecOps, Finance Team"
              className={`w-full ${isDark ? 'bg-gray-700/50 border-gray-600 text-white placeholder-gray-400' : 'bg-gray-50 border-gray-300 text-gray-900 placeholder-gray-500'} border rounded-lg px-4 py-3 focus:outline-none focus:border-cyan-400 transition-colors`}
              required
            />
            <p className={`${isDark ? 'text-gray-500' : 'text-gray-600'} text-xs mt-1`}>
              Choose a descriptive name for your team or project.
            </p>
          </div>

          {/* Description */}
          <div>
            <label className={`block ${isDark ? 'text-gray-300' : 'text-gray-700'} text-sm font-medium mb-2`}>
              Description (Optional)
            </label>
            <textarea
              name="description"
              value={formData.description}
              onChange={handleInputChange}
              placeholder="Brief description of this workspace's purpose..."
              rows={3}
              className={`w-full ${isDark ? 'bg-gray-700/50 border-gray-600 text-white placeholder-gray-400' : 'bg-gray-50 border-gray-300 text-gray-900 placeholder-gray-500'} border rounded-lg px-4 py-3 focus:outline-none focus:border-cyan-400 transition-colors resize-none`}
            />
          </div>

          {/* Invite Team Members */}
          <div>
            <label className={`block ${isDark ? 'text-gray-300' : 'text-gray-700'} text-sm font-medium mb-2`}>
              Invite Team Members
            </label>
            <input
              type="email"
              name="inviteEmails"
              value={formData.inviteEmails}
              onChange={handleInputChange}
              placeholder="Type email and press Enter to add"
              className={`w-full ${isDark ? 'bg-gray-700/50 border-gray-600 text-white placeholder-gray-400' : 'bg-gray-50 border-gray-300 text-gray-900 placeholder-gray-500'} border rounded-lg px-4 py-3 focus:outline-none focus:border-cyan-400 transition-colors`}
            />
            <p className={`${isDark ? 'text-gray-500' : 'text-gray-600'} text-xs mt-1`}>
              Only users from your organization (erika@secops.general.com) can be invited. Users will get access when they join us.
            </p>
          </div>

          {/* Professional Standards */}
          <div>
            <div className="flex items-center space-x-2 mb-3">
              <div className="w-5 h-5 bg-cyan-500 rounded flex items-center justify-center">
                <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <h3 className="text-white font-semibold">Professional Standards</h3>
            </div>
            <p className="text-gray-400 text-sm mb-4">
              Based on your industry (Healthcare) and location (Asia • Philippines).
              <br />
              You can modify these for this workspace.
            </p>
            <p className="text-cyan-400 text-sm mb-4">Recommended for your context:</p>
            
            <div className="space-y-3 mb-6">
              {Object.entries(formData.professionalStandards).map(([standard, isChecked]) => (
                <div key={standard} className="flex items-center justify-between p-3 bg-cyan-500/10 border border-cyan-500/30 rounded-lg">
                  <div className="flex items-center space-x-3">
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => handleStandardChange('professionalStandards', standard)}
                      className="w-5 h-5 rounded border-cyan-500 bg-transparent text-cyan-500 focus:ring-cyan-500"
                    />
                    <span className="text-cyan-400 font-medium">{standard}</span>
                  </div>
                  <svg className="w-4 h-4 text-cyan-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
                  </svg>
                </div>
              ))}
            </div>

            {/* Additional Standards */}
            <p className="text-gray-400 text-sm mb-3">Additional standards (if applicable):</p>
            <div className="grid grid-cols-2 gap-3">
              {Object.entries(formData.additionalStandards).map(([standard, isChecked]) => (
                <label key={standard} className="flex items-center space-x-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isChecked}
                    onChange={() => handleStandardChange('additionalStandards', standard)}
                    className="w-4 h-4 rounded border-gray-600 bg-gray-700 text-cyan-500 focus:ring-cyan-500"
                  />
                  <span className="text-gray-300 text-sm">{standard}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex justify-end space-x-3 pt-4 border-t border-gray-600">
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-2 border border-gray-600 text-gray-300 rounded-lg hover:bg-gray-700/50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-6 py-2 bg-cyan-500 hover:bg-cyan-600 text-white rounded-lg font-medium transition-colors"
            >
              Create Workspace
            </button>
          </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default CreateWorkspaceModal;
