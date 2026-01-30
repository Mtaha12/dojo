import React, { useState } from 'react';
import { useTheme } from '../../contexts/ThemeContext';
import { useAuthStore } from '../../store/authStore';
import { showSuccess, showError } from '../../utils/toast';
import { Loader2, AlertCircle, CheckCircle2, ExternalLink } from 'lucide-react';

const ProductDeploymentDialog = ({ isOpen, onClose, product, workspace, onSuccess }) => {
  const { isDark } = useTheme();
  const { user } = useAuthStore();
  const [isDeploying, setIsDeploying] = useState(false);
  const [deploymentStatus, setDeploymentStatus] = useState(null);
  const [deploymentData, setDeploymentData] = useState(null);

  if (!isOpen || !product) return null;

  const handleConfirmDeployment = async () => {
    console.log('🔍 Deployment Check:', { user: user?._id, workspace: workspace?._id });
    
    if (!user || !user._id) {
      showError('User not authenticated. Please log in again.');
      return;
    }

    if (!workspace || !workspace._id) {
      showError('Workspace not selected. Please select a workspace.');
      return;
    }

    setIsDeploying(true);
    setDeploymentStatus(null);

    try {
      const apiUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';
      const token = localStorage.getItem('token');

      // Step 1: Deploy to AWS Gateway
      console.log('🚀 Deploying to AWS:', {
        product: product.name,
        product_id: product.product_id,
        user_id: user._id,
        workspace_id: workspace._id,
        user_name: `${user.firstName || user.name || ''} ${user.lastName || ''}`.trim()
      });
      
      const deployResponse = await fetch(`${apiUrl}/labs/deploy`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          product_id: product.product_id,
          user_name: `${user.firstName || user.name || ''} ${user.lastName || ''}`.trim() || 'User',
          client_email: user.email || 'user@company.com'
        })
      });

      const deployResult = await deployResponse.json();

      if (deployResult.status === 'success') {
        showSuccess(`✅ ${product.name} deployment initiated!`);
        setDeploymentData(deployResult.data);
        setDeploymentStatus('deploying');

        // Step 2: Save Product Selection to MongoDB
        console.log('💾 Saving product selection to database...', {
          product_id: product.product_id,
          workspace_id: workspace._id,
          user_id: user._id
        });
        
        const selectionResponse = await fetch(`${apiUrl}/product-selections`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({
            product_id: product.product_id,
            workspace_id: workspace._id,
            use_case: product.use_cases?.[0] || 'Security Enhancement',
            requirements: product.short_description || '',
            budget: product.cost_tier || 'medium',
            metadata: {
              source: 'product-search',
              deployment_initiated: true,
              product_name: product.name,
              product_vendor: product.vendor,
              product_category: product.category
            }
          })
        });

        const selectionResult = await selectionResponse.json();

        if (selectionResult.success) {
          console.log('✅ Product selection saved:', selectionResult.data.selection._id);
          
          // Step 3: Update deployment status in selection
          await fetch(`${apiUrl}/product-selections/${selectionResult.data.selection._id}/deployment`, {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({
              status: 'deploying',
              deployment_id: deployResult.data.s3_key || 'pending',
              platform: deployResult.data.deployment_type || 'ec2',
              region: 'eu-central-1'
            })
          });

          showSuccess(`✅ Product selection saved successfully!`);
          setDeploymentStatus('success');

          // Call success callback
          if (onSuccess) {
            onSuccess(deployResult.data, selectionResult.data);
          }

          // Auto close after 3 seconds
          setTimeout(() => {
            onClose();
          }, 3000);

        } else {
          throw new Error(selectionResult.message || 'Failed to save product selection');
        }

      } else if (deployResult.status === 'error') {
        throw new Error(deployResult.message || 'Deployment failed');
      }

    } catch (error) {
      console.error('❌ Deployment Error:', error);
      showError(error.message || 'Failed to deploy product');
      setDeploymentStatus('error');
    } finally {
      setIsDeploying(false);
    }
  };

  const getDeploymentIcon = () => {
    if (!product.aws_config) {
      return (
        <div className="w-16 h-16 rounded-full bg-yellow-100 dark:bg-yellow-900/30 flex items-center justify-center">
          <AlertCircle className="w-8 h-8 text-yellow-600" />
        </div>
      );
    }

    switch (product.aws_config.service_type) {
      case 'ec2':
        return (
          <div className="w-16 h-16 rounded-full bg-orange-100 dark:bg-orange-900/30 flex items-center justify-center">
            <svg className="w-8 h-8 text-orange-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 12h14M5 12a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v4a2 2 0 01-2 2M5 12a2 2 0 00-2 2v4a2 2 0 002 2h14a2 2 0 002-2v-4a2 2 0 00-2-2m-2-4h.01M17 16h.01" />
            </svg>
          </div>
        );
      case 'eks':
        return (
          <div className="w-16 h-16 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
            <svg className="w-8 h-8 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
            </svg>
          </div>
        );
      case 'saas':
        return (
          <div className="w-16 h-16 rounded-full bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center">
            <svg className="w-8 h-8 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 15a4 4 0 004 4h9a5 5 0 10-.1-9.999 5.002 5.002 0 10-9.78 2.096A4.001 4.001 0 003 15z" />
            </svg>
          </div>
        );
      default:
        return (
          <div className="w-16 h-16 rounded-full bg-cyan-100 dark:bg-cyan-900/30 flex items-center justify-center">
            <CheckCircle2 className="w-8 h-8 text-cyan-600" />
          </div>
        );
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black bg-opacity-50 backdrop-blur-sm">
      <div 
        className={`relative w-full max-w-2xl rounded-2xl shadow-2xl overflow-hidden ${
          isDark ? 'bg-gray-900 border border-gray-700' : 'bg-white'
        }`}
      >
        {/* Header */}
        <div className={`px-8 py-6 border-b ${isDark ? 'border-gray-700' : 'border-gray-200'}`}>
          <div className="flex items-center justify-between">
            <h2 className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>
              {deploymentStatus === 'success' ? 'Deployment Successful!' : 'Confirm Product Deployment'}
            </h2>
            <button
              onClick={onClose}
              disabled={isDeploying}
              className={`p-2 rounded-lg transition-colors ${
                isDark ? 'hover:bg-gray-800 text-gray-400' : 'hover:bg-gray-100 text-gray-600'
              } ${isDeploying ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="px-8 py-6">
          {/* Success State */}
          {deploymentStatus === 'success' && deploymentData && (
            <div className="space-y-6">
              <div className="flex flex-col items-center text-center">
                <div className="w-20 h-20 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center mb-4">
                  <CheckCircle2 className="w-10 h-10 text-green-600" />
                </div>
                <h3 className={`text-xl font-bold mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                  {product.name} is being deployed!
                </h3>
                <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                  Estimated time: {deploymentData.estimated_time || '15-20 minutes'}
                </p>
              </div>

              {/* Deployment Info */}
              <div className={`p-4 rounded-xl ${isDark ? 'bg-gray-800/50' : 'bg-gray-50'}`}>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className={`block font-medium mb-1 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                      Deployment Type
                    </span>
                    <span className={`font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                      {deploymentData.deployment_type?.toUpperCase() || 'AWS'}
                    </span>
                  </div>
                  <div>
                    <span className={`block font-medium mb-1 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                      Status
                    </span>
                    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-400 text-xs font-semibold">
                      <Loader2 className="w-3 h-3 animate-spin" />
                      Deploying
                    </span>
                  </div>
                </div>

                {deploymentData.jenkins_console && (
                  <div className="mt-4">
                    <a
                      href={deploymentData.jenkins_console}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 text-sm text-cyan-600 hover:text-cyan-700 font-medium"
                    >
                      View Deployment Console
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Error State */}
          {deploymentStatus === 'error' && (
            <div className="flex flex-col items-center text-center py-4">
              <div className="w-20 h-20 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center mb-4">
                <AlertCircle className="w-10 h-10 text-red-600" />
              </div>
              <h3 className={`text-xl font-bold mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                Deployment Failed
              </h3>
              <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                Please try again or contact support if the issue persists.
              </p>
            </div>
          )}

          {/* Initial/Loading State */}
          {!deploymentStatus && (
            <div className="space-y-6">
              {/* Product Info */}
              <div className="flex items-start gap-4">
                {product.logo ? (
                  <img 
                    src={product.logo} 
                    alt={product.name}
                    className="w-16 h-16 object-contain rounded-xl"
                  />
                ) : (
                  <div className={`w-16 h-16 rounded-xl flex items-center justify-center ${
                    isDark ? 'bg-gray-800' : 'bg-gray-100'
                  }`}>
                    <span className="text-2xl font-bold text-cyan-500">
                      {product.name?.charAt(0)}
                    </span>
                  </div>
                )}
                <div className="flex-1">
                  <h3 className={`text-lg font-bold mb-1 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                    {product.name}
                  </h3>
                  <p className={`text-sm mb-2 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                    {product.vendor || product.category}
                  </p>
                  {product.short_description && (
                    <p className={`text-sm ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                      {product.short_description}
                    </p>
                  )}
                </div>
              </div>

              {/* Deployment Details */}
              <div className={`p-6 rounded-xl border-2 ${
                isDark ? 'border-gray-700 bg-gray-800/50' : 'border-gray-200 bg-gray-50'
              }`}>
                <div className="flex items-start gap-4 mb-4">
                  {getDeploymentIcon()}
                  <div className="flex-1">
                    <h4 className={`text-lg font-semibold mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                      Deployment Configuration
                    </h4>
                    {product.aws_config ? (
                      <div className="space-y-2 text-sm">
                        <div className="flex justify-between">
                          <span className={isDark ? 'text-gray-400' : 'text-gray-600'}>Platform:</span>
                          <span className={`font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                            {product.aws_config.service_type?.toUpperCase() || 'AWS'}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className={isDark ? 'text-gray-400' : 'text-gray-600'}>Estimated Time:</span>
                          <span className={`font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                            {product.aws_config.deployment_time || '15-20 minutes'}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className={isDark ? 'text-gray-400' : 'text-gray-600'}>Cost Tier:</span>
                          <span className={`font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                            {product.cost_tier || 'Medium'}
                          </span>
                        </div>
                      </div>
                    ) : (
                      <p className={`text-sm ${isDark ? 'text-yellow-400' : 'text-yellow-600'}`}>
                        ⚠️ This product doesn't have AWS deployment configuration. It may be a SaaS product.
                      </p>
                    )}
                  </div>
                </div>

                {/* Workspace Info */}
                <div className={`pt-4 border-t ${isDark ? 'border-gray-700' : 'border-gray-200'}`}>
                  <div className="flex items-center justify-between text-sm">
                    <span className={`block font-medium mb-1 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                      Deploying to workspace:
                    </span>
                    <span className={`font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                      {workspace?.name || 'Default Workspace'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Warning Message */}
              <div className={`p-4 rounded-lg border ${
                isDark ? 'border-yellow-700/50 bg-yellow-900/20' : 'border-yellow-300 bg-yellow-50'
              }`}>
                <div className="flex items-start gap-3">
                  <AlertCircle className={`w-5 h-5 flex-shrink-0 mt-0.5 ${
                    isDark ? 'text-yellow-400' : 'text-yellow-600'
                  }`} />
                  <div className="text-sm">
                    <p className={`font-medium mb-1 ${isDark ? 'text-yellow-300' : 'text-yellow-800'}`}>
                      Important Note
                    </p>
                    <p className={isDark ? 'text-yellow-200' : 'text-yellow-700'}>
                      This will initiate AWS deployment and create a product selection record in your workspace. 
                      Deployment may incur AWS costs based on your infrastructure configuration.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        {!deploymentStatus && (
          <div className={`px-8 py-4 border-t flex items-center justify-end gap-3 ${
            isDark ? 'border-gray-700 bg-gray-800/50' : 'border-gray-200 bg-gray-50'
          }`}>
            <button
              onClick={onClose}
              disabled={isDeploying}
              className={`px-6 py-2.5 rounded-lg font-medium transition-colors ${
                isDark 
                  ? 'bg-gray-700 text-gray-300 hover:bg-gray-600' 
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              } ${isDeploying ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              Cancel
            </button>
            <button
              onClick={handleConfirmDeployment}
              disabled={isDeploying}
              className={`px-6 py-2.5 rounded-lg font-semibold transition-colors flex items-center gap-2 ${
                isDeploying
                  ? 'bg-gray-400 cursor-not-allowed'
                  : 'bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-600 hover:to-blue-700'
              } text-white`}
            >
              {isDeploying && <Loader2 className="w-4 h-4 animate-spin" />}
              {isDeploying ? 'Deploying...' : 'Confirm & Deploy'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default ProductDeploymentDialog;
