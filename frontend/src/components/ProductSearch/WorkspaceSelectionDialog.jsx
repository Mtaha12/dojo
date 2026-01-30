import React, { useState } from 'react';
import { useTheme } from '../../contexts/ThemeContext';
import { useAuthStore } from '../../store/authStore';
import { CheckCircle2, Building2 } from 'lucide-react';

const WorkspaceSelectionDialog = ({ isOpen, onClose, onConfirm, selectedProducts }) => {
  const { isDark } = useTheme();
  const { user, workspaces } = useAuthStore();
  const [selectedWorkspace, setSelectedWorkspace] = useState(null);

  if (!isOpen) return null;

  const handleConfirm = () => {
    if (selectedWorkspace) {
      onConfirm(selectedWorkspace);
    }
  };

  // Use workspaces from auth store or create default
  const availableWorkspaces = workspaces && workspaces.length > 0 
    ? workspaces 
    : [{
        _id: 'default',
        name: `${user?.name || 'My'} Workspace`,
        description: 'Default workspace',
        isDefault: true
      }];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black bg-opacity-50 backdrop-blur-sm">
      <div className={`relative w-full max-w-2xl rounded-2xl shadow-2xl overflow-hidden ${
        isDark ? 'bg-gray-900 border border-gray-700' : 'bg-white'
      }`}>
        {/* Header */}
        <div className={`px-8 py-6 border-b ${isDark ? 'border-gray-700' : 'border-gray-200'}`}>
          <div className="flex items-center justify-between">
            <div>
              <h2 className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                Select Deployment Workspace
              </h2>
              <p className={`text-sm mt-1 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                Choose workspace to deploy {selectedProducts?.[0]?.name || 'this product'}
              </p>
            </div>
            <button
              onClick={onClose}
              className={`p-2 rounded-lg transition-colors ${
                isDark ? 'hover:bg-gray-800 text-gray-400' : 'hover:bg-gray-100 text-gray-600'
              }`}
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="px-8 py-6 max-h-[60vh] overflow-y-auto">
          {/* Workspaces Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {availableWorkspaces.map((workspace) => (
              <button
                key={workspace._id}
                onClick={() => setSelectedWorkspace(workspace)}
                className={`relative p-6 rounded-xl border-2 transition-all text-left ${
                  selectedWorkspace?._id === workspace._id
                    ? 'border-cyan-500 bg-cyan-50 dark:bg-cyan-900/20'
                    : isDark
                    ? 'border-gray-700 bg-gray-800/50 hover:border-gray-600'
                    : 'border-gray-200 bg-gray-50 hover:border-gray-300'
                }`}
              >
                {/* Selection Indicator */}
                {selectedWorkspace?._id === workspace._id && (
                  <div className="absolute top-4 right-4">
                    <CheckCircle2 className="w-6 h-6 text-cyan-500" />
                  </div>
                )}

                {/* Workspace Icon */}
                <div className={`w-12 h-12 rounded-lg flex items-center justify-center mb-3 ${
                  selectedWorkspace?._id === workspace._id
                    ? 'bg-cyan-500'
                    : isDark
                    ? 'bg-gray-700'
                    : 'bg-gray-200'
                }`}>
                  <Building2 className={`w-6 h-6 ${
                    selectedWorkspace?._id === workspace._id ? 'text-white' : 'text-cyan-500'
                  }`} />
                </div>

                {/* Workspace Info */}
                <h3 className={`text-lg font-bold mb-1 ${
                  isDark ? 'text-white' : 'text-gray-900'
                }`}>
                  {workspace.name}
                </h3>
                <p className={`text-sm ${
                  isDark ? 'text-gray-400' : 'text-gray-600'
                }`}>
                  {workspace.description || 'Personal workspace'}
                </p>

                {workspace.isDefault && (
                  <span className="inline-block mt-2 px-2 py-1 text-xs font-medium rounded-full bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400">
                    Default
                  </span>
                )}
              </button>
            ))}
          </div>

          {/* Selected Product Summary */}
          {selectedProducts && selectedProducts.length > 0 && (
            <div className={`mt-6 p-4 rounded-xl ${
              isDark ? 'bg-gray-800/50 border border-gray-700' : 'bg-gray-50 border border-gray-200'
            }`}>
              <h4 className={`text-sm font-semibold mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                Product to Deploy:
              </h4>
              <div className="flex items-center gap-3">
                {selectedProducts[0].logo && (
                  <img 
                    src={selectedProducts[0].logo} 
                    alt={selectedProducts[0].name}
                    className="w-8 h-8 object-contain rounded"
                  />
                )}
                <div>
                  <p className={`text-sm font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                    {selectedProducts[0].name}
                  </p>
                  <p className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                    {selectedProducts[0].vendor || selectedProducts[0].category}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className={`px-8 py-4 border-t flex items-center justify-end gap-3 ${
          isDark ? 'border-gray-700 bg-gray-800/50' : 'border-gray-200 bg-gray-50'
        }`}>
          <button
            onClick={onClose}
            className={`px-6 py-2.5 rounded-lg font-medium transition-colors ${
              isDark 
                ? 'bg-gray-700 text-gray-300 hover:bg-gray-600' 
                : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
            }`}
          >
            Cancel
          </button>
          <button
            onClick={handleConfirm}
            disabled={!selectedWorkspace}
            className={`px-6 py-2.5 rounded-lg font-semibold transition-colors ${
              selectedWorkspace
                ? 'bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-600 hover:to-blue-700 text-white'
                : 'bg-gray-300 text-gray-500 cursor-not-allowed'
            }`}
          >
            Continue to Deployment
          </button>
        </div>
      </div>
    </div>
  );
};

export default WorkspaceSelectionDialog;
