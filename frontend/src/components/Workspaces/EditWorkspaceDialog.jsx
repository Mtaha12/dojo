import React, { useState, useEffect } from 'react';
import { useTheme } from '../../contexts/ThemeContext';
import { useAuthStore } from '../../store/authStore';
import { showError, showSuccess } from '../../utils/toast';
import RolesStep from './Steps/RolesStep';
import MembersManagementStep from './Steps/MembersManagementStep';
import FocusAreasStep from './Steps/FocusAreasStep';
import StandardsStep from './Steps/StandardsStep';
import ConfigurationStep from './Steps/ConfigurationStep';

const EditWorkspaceDialog = ({ workspace, isOpen, onClose, onWorkspaceUpdated }) => {
  const { isDark } = useTheme();
  const { user, token } = useAuthStore();
  const [currentStep, setCurrentStep] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [validationErrors, setValidationErrors] = useState({});
  const [formData, setFormData] = useState({
    name: '',
    industry: 'Healthcare',
    country: 'USA',
    teamMembers: [],
    focusAreas: {
      security: [],
      business: []
    },
    complianceStandards: [],
    configuration: {
      resourceManagement: {
        storageLimit: 50,
        computeResources: 'Medium (4 vCPU, 8GB RAM)',
        maxLabDuration: 4,
        concurrentLabs: 3
      },
      security: {
        requireMFA: false,
        allowGuestAccess: false,
        sessionTimeout: 8,
        ipWhitelist: '',
        requireVPN: false,
        encryptData: false,
        enableAuditLogs: false
      },
      advanced: {
        apiKey: '',
        webhookUrl: '',
        logRetention: 90
      }
    }
  });

  // Load workspace data when dialog opens
  useEffect(() => {
    if (workspace && isOpen) {
      setFormData({
        name: workspace.name || '',
        industry: workspace.industry || 'Healthcare',
        country: workspace.country || 'USA',
        teamMembers: workspace.teamMembers || [],
        focusAreas: workspace.focusAreas || { security: [], business: [] },
        complianceStandards: workspace.complianceStandards || [],
        configuration: workspace.configuration || {
          resourceManagement: {
            storageLimit: 50,
            computeResources: 'Medium (4 vCPU, 8GB RAM)',
            maxLabDuration: 4,
            concurrentLabs: 3
          },
          security: {
            requireMFA: false,
            allowGuestAccess: false,
            sessionTimeout: 8,
            ipWhitelist: ''
          },
          integrations: {
            requireMFA: false
          }
        }
      });
      setCurrentStep(0);
    }
  }, [workspace, isOpen]);

  const steps = [
    { id: 'roles', label: 'Roles & Members' },
    { id: 'members', label: 'Manage Members' },
    { id: 'focus', label: 'Focus Areas' },
    { id: 'standards', label: 'Standards' },
    { id: 'configuration', label: 'Configuration' }
  ];

  // Check if current user can manage members (always true for workspace creator)
  // Use useMemo to recalculate when workspace or user changes
  const canManageMembers = React.useMemo(() => {
    if (!user || !workspace) return false;
    
    return (
      String(workspace.createdBy) === String(user._id) || // Workspace creator can always manage
      (user.workspacePermissions && user.workspacePermissions[workspace._id]?.canManageMembers)
    );
  }, [user, workspace]);
  
  // Debug permission checking
  console.log('🔍 Permission Debug:', {
    user: user ? { id: user._id, email: user.email, role: user.role } : null,
    workspace: workspace ? { id: workspace._id, createdBy: workspace.createdBy, name: workspace.name } : null,
    canManageMembers,
    creatorMatch: String(workspace?.createdBy) === String(user?._id),
    creatorMatchExact: workspace?.createdBy === user?._id,
    creatorId: workspace?.createdBy,
    userId: user?._id,
    workspacePermissions: user?.workspacePermissions?.[workspace?._id],
    renderingStep: 'EditWorkspaceDialog'
  });

  if (!isOpen || !workspace) return null;

  const validateStep = (step) => {
    const errors = {};
    
    switch (step) {
      case 0: // Roles & Members
        if (!formData.name.trim()) {
          errors.name = 'Workspace name is required';
        }
        break;
        
      case 1: // Manage Members - no validation needed
        break;
        
      case 2: // Focus Areas
        const hasSecurity = formData.focusAreas.security.length > 0;
        const hasBusiness = formData.focusAreas.business.length > 0;
        if (!hasSecurity && !hasBusiness) {
          errors.focusAreas = 'At least one focus area is required';
        }
        break;
        
      case 3: // Standards
        if (formData.complianceStandards.length === 0) {
          errors.standards = 'At least one compliance standards is required';
        }
        break;
        
      default:
        break;
    }
    
    return errors;
  };

  const handleNext = () => {
    // Validate current step
    const errors = validateStep(currentStep);
    setValidationErrors(errors);
    
    if (Object.keys(errors).length > 0) {
      // Show first error
      const firstError = Object.values(errors)[0];
      showError(firstError);
      return;
    }
    
    if (currentStep < steps.length - 1) {
      setCurrentStep(currentStep + 1);
      setValidationErrors({});
    } else {
      handleSubmit();
    }
  };

  const handleBack = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleSubmit = async () => {
    // Final validation
    const errors = validateStep(currentStep);
    if (Object.keys(errors).length > 0) {
      const firstError = Object.values(errors)[0];
      showError(firstError);
      return;
    }

    if (!formData.name.trim()) {
      showError('Please enter a workspace name');
      return;
    }

    setIsSubmitting(true);
    try {
      const authToken = token || localStorage.getItem('token') || localStorage.getItem('samurai_auth_token');
      
      if (!authToken) {
        showError('Authentication required. Please log in again.');
        return;
      }

      const apiUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';
      const response = await fetch(`${apiUrl}/workspaces/${workspace._id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`
        },
        body: JSON.stringify(formData)
      });

      const data = await response.json();

      if (data.status === 'success') {
        showSuccess('🎉 Workspace updated successfully!');
        onWorkspaceUpdated(data.data);
        onClose();
      } else {
        // Handle invalid emails specifically
        if (data.invalidEmails && data.invalidEmails.length > 0) {
          showError(data.details || `User not found: ${data.invalidEmails.join(', ')}`);
          setCurrentStep(0);
        } else {
          showError(data.message || 'Failed to update workspace');
        }
      }
    } catch (error) {
      console.error('Update workspace error:', error);
      showError('Failed to update workspace');
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderStep = () => {
    switch (currentStep) {
      case 0:
        return <RolesStep formData={formData} setFormData={setFormData} user={user} validationErrors={validationErrors} />;
      case 1:
        return (
          <MembersManagementStep 
            formData={formData} 
            setFormData={setFormData} 
            workspaceId={workspace._id}
            userRole={user?.role}
            canManageMembers={canManageMembers}
          />
        );
      case 2:
        return <FocusAreasStep formData={formData} setFormData={setFormData} validationErrors={validationErrors} />;
      case 3:
        return <StandardsStep formData={formData} setFormData={setFormData} validationErrors={validationErrors} />;
      case 4:
        return <ConfigurationStep formData={formData} setFormData={setFormData} />;
      default:
        return null;
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-60 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div 
        className={`relative w-full max-w-4xl rounded-2xl shadow-2xl max-h-[90vh] overflow-hidden ${
          isDark ? 'bg-gray-800' : 'bg-white'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          className={`absolute top-6 right-6 w-10 h-10 rounded-lg flex items-center justify-center transition-colors z-10 ${
            isDark ? 'hover:bg-gray-700 text-gray-400' : 'hover:bg-gray-100 text-gray-600'
          }`}
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        {/* Content */}
        <div className="p-8 overflow-y-auto max-h-[90vh] custom-scrollbar">
          {/* Header */}
          <h2 className={`text-2xl font-bold mb-6 ${isDark ? 'text-white' : 'text-gray-900'}`}>
            Edit Workspace
          </h2>

          {/* Step Tabs */}
          <div className="flex items-center gap-2 mb-8 overflow-x-auto">
            {steps.map((step, index) => (
              <button
                key={step.id}
                onClick={() => setCurrentStep(index)}
                className={`px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
                  currentStep === index
                    ? 'bg-cyan-500 text-white'
                    : isDark
                    ? 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {step.label}
              </button>
            ))}
          </div>

          {/* Step Content */}
          <div className="mb-8">
            {renderStep()}
          </div>

          {/* Navigation Buttons */}
          <div className="flex justify-between gap-4 pt-6 border-t border-gray-200 dark:border-gray-700">
            <button
              onClick={handleBack}
              disabled={currentStep === 0}
              className={`px-6 py-3 rounded-lg font-semibold border-2 transition-colors ${
                currentStep === 0
                  ? 'opacity-50 cursor-not-allowed'
                  : ''
              } ${
                isDark
                  ? 'border-gray-600 text-gray-300 hover:bg-gray-700'
                  : 'border-gray-300 text-gray-700 hover:bg-gray-50'
              }`}
            >
              {currentStep === 0 ? 'Cancel' : 'Back'}
            </button>
            <button
              onClick={handleNext}
              disabled={isSubmitting}
              className={`px-8 py-3 bg-cyan-500 hover:bg-cyan-600 text-white rounded-lg font-semibold transition-colors shadow-lg ${
                isSubmitting ? 'opacity-50 cursor-not-allowed' : ''
              }`}
            >
              {isSubmitting ? 'Updating...' : currentStep === steps.length - 1 ? 'Update Workspace' : 'Next'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EditWorkspaceDialog;
