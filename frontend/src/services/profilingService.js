import api from '../utils/api';
import { handleError } from '../utils/errorHandler';
import { showSuccess, showError } from '../utils/toast';

const profilingService = {
  // Get current profiling status and AI suggestions
  getProfilingStatus: async () => {
    try {
      const response = await api.get('/profiling/status');
      return response.data;
    } catch (error) {
      const errorInfo = handleError(error, 'Get profiling status');
      throw errorInfo;
    }
  },

  // Update professional identity (Step 1)
  updateProfessionalIdentity: async (data) => {
    try {
      const response = await api.put('/profiling/professional-identity', data);
      showSuccess('Professional identity updated successfully!');
      return response.data;
    } catch (error) {
      const errorInfo = handleError(error, 'Professional identity update');
      showError(errorInfo.message);
      throw errorInfo;
    }
  },

  // Update industry and location (Step 2)
  updateIndustryLocation: async (data) => {
    try {
      const response = await api.put('/profiling/industry-location', data);
      showSuccess('Industry and location updated successfully!');
      return response.data;
    } catch (error) {
      const errorInfo = handleError(error, 'Industry location update');
      showError(errorInfo.message);
      throw errorInfo;
    }
  },

  // Update security context (Step 3)
  updateSecurityContext: async (data) => {
    try {
      const response = await api.put('/profiling/security-context', data);
      
      // Check if workspace was created
      if (response.data?.data?.workspace) {
        showSuccess('Profile completed! Your default workspace has been created.');
      } else {
        showSuccess('Security profile completed successfully!');
      }
      
      return response.data;
    } catch (error) {
      const errorInfo = handleError(error, 'Security context update');
      showError(errorInfo.message);
      throw errorInfo;
    }
  },

  // Get AI suggestions for specific step
  getAISuggestions: async (step) => {
    try {
      const response = await api.get(`/profiling/ai-suggestions/${step}`);
      return response.data;
    } catch (error) {
      const errorInfo = handleError(error, 'Get AI suggestions');
      throw errorInfo;
    }
  },

  // Reset profiling data
  resetProfiling: async () => {
    try {
      const response = await api.delete('/profiling/reset');
      showSuccess('Profiling data reset successfully!');
      return response.data;
    } catch (error) {
      const errorInfo = handleError(error, 'Reset profiling');
      showError(errorInfo.message);
      throw errorInfo;
    }
  },

  // Helper functions for form validation
  validateStep1: (data) => {
    const errors = {};
    
    if (!data.role && !data.customRole) {
      errors.role = 'Please select or specify your role';
    }
    
    if (!data.seniority) {
      errors.seniority = 'Please select your seniority level';
    }
    
    if (!data.experience || data.experience < 0) {
      errors.experience = 'Please specify your years of experience';
    }
    
    return {
      isValid: Object.keys(errors).length === 0,
      errors
    };
  },

  validateStep2: (data) => {
    const errors = {};
    
    if (!data.industry) {
      errors.industry = 'Please select your industry';
    }
    
    if (!data.country) {
      errors.country = 'Please select your country';
    }
    
    return {
      isValid: Object.keys(errors).length === 0,
      errors
    };
  },

  validateStep3: (data) => {
    const errors = {};
    
    if (!data.maturityLevel) {
      errors.maturityLevel = 'Please select your security maturity level';
    }
    
    if (!data.primarySecurityFocus) {
      errors.primarySecurityFocus = 'Please specify your primary security focus';
    }
    
    if (!data.riskTolerance) {
      errors.riskTolerance = 'Please select your risk tolerance level';
    }
    
    return {
      isValid: Object.keys(errors).length === 0,
      errors
    };
  },

  // Get predefined options for dropdowns
  getFormOptions: () => {
    return {
      roles: [
        'Security Engineer',
        'Security Analyst',
        'CISO',
        'Security Manager',
        'DevSecOps Engineer',
        'Compliance Officer',
        'Risk Analyst',
        'Penetration Tester',
        'Security Architect',
        'Other'
      ],
      
      seniorities: [
        'Junior',
        'Mid-level',
        'Senior',
        'Lead',
        'Manager',
        'Director',
        'VP',
        'C-level'
      ],
      
      organizationSizes: [
        '1-10',
        '11-50',
        '51-200',
        '201-1000',
        '1000+'
      ],
      
      industries: [
        'Technology',
        'Financial Services',
        'Healthcare',
        'Government',
        'Education',
        'Manufacturing',
        'Retail',
        'Energy',
        'Telecommunications',
        'Other'
      ],
      
      countries: [
        'United States',
        'United Kingdom',
        'Canada',
        'Australia',
        'Germany',
        'France',
        'Netherlands',
        'Singapore',
        'Japan',
        'Other'
      ],
      
      maturityLevels: [
        'Basic',
        'Developing', 
        'Defined',
        'Managed',
        'Optimizing'
      ],
      
      riskTolerances: [
        'Low',
        'Medium',
        'High'
      ],
      
      securityBudgets: [
        '< $10k',
        '$10k - $50k',
        '$50k - $100k',
        '$100k - $500k',
        '$500k+'
      ]
    };
  }
};

export default profilingService;
