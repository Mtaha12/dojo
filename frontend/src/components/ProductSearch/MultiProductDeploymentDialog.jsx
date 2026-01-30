import React, { useState } from 'react';
import { useTheme } from '../../contexts/ThemeContext';
import { Loader2, AlertCircle, CheckCircle2, XCircle } from 'lucide-react';

const MultiProductDeploymentDialog = ({ isOpen, onClose, selectedProducts, onSuccess }) => {
  const { isDark } = useTheme();
  const [isDeploying, setIsDeploying] = useState(false);
  const [deploymentStatus, setDeploymentStatus] = useState(null); // null | 'deploying' | 'success' | 'error'
  const [deploymentResponse, setDeploymentResponse] = useState(null);

  if (!isOpen) return null;

  const handleDeploy = async () => {
    setIsDeploying(true);
    setDeploymentStatus('deploying');
    setDeploymentResponse(null);

    try {
      // Get API base URL and token
      const apiUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';
      const token = localStorage.getItem('token');

      console.log('🚀 Deploying products:', { count: selectedProducts.length });

      // Deploy each product through backend proxy
      const deploymentResults = [];
      
      for (const product of selectedProducts) {
        console.log(`📦 Deploying ${product.name}...`);
        
        const response = await fetch(`${apiUrl}/labs/deploy`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({
            product_id: product.product_id || product.id,
            user_name: product.user_name || 'User',
            client_email: product.client_email || 'user@company.com'
          })
        });

        const result = await response.json();
        
        if (result.status === 'success') {
          deploymentResults.push({
            product: product.name,
            success: true,
            data: result.data
          });
          console.log(`✅ ${product.name} deployed successfully`);
        } else {
          throw new Error(result.message || `Failed to deploy ${product.name}`);
        }
      }

      // All products deployed successfully
      setDeploymentStatus('success');
      setDeploymentResponse({
        status: 'success',
        message: `Successfully deployed ${selectedProducts.length} product${selectedProducts.length > 1 ? 's' : ''}`,
        deployments: deploymentResults,
        total_deployed: selectedProducts.length
      });
      
      console.log('✅ All products deployed successfully');
      
      // Call success callback after 2 seconds
      setTimeout(() => {
        if (onSuccess) {
          onSuccess(deploymentResults);
        }
      }, 2000);

    } catch (error) {
      console.error('❌ Deployment Error:', error);
      setDeploymentStatus('error');
      setDeploymentResponse({
        error: true,
        message: error.message || 'Failed to deploy products',
        details: error.toString()
      });
    } finally {
      setIsDeploying(false);
    }
  };


  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black bg-opacity-50 backdrop-blur-sm">
      <div 
        className={`relative w-full max-w-3xl rounded-2xl shadow-2xl overflow-hidden ${
          isDark ? 'bg-gray-900 border border-gray-700' : 'bg-white'
        }`}
        style={{ maxHeight: '90vh' }}
      >
        {/* Header */}
        <div className={`px-8 py-6 border-b ${isDark ? 'border-gray-700' : 'border-gray-200'}`}>
          <div className="flex items-center justify-between">
            <h2 className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>
              {deploymentStatus === 'success' ? '✅ Deployment Successful!' : 
               deploymentStatus === 'error' ? '❌ Deployment Failed' : 
               'Deploy Selected Products'}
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
        <div className="px-8 py-6 overflow-y-auto" style={{ maxHeight: 'calc(90vh - 200px)' }}>
          
          {/* Loading State */}
          {deploymentStatus === 'deploying' && (
            <div className="flex flex-col items-center justify-center py-12">
              <Loader2 className="w-16 h-16 text-cyan-500 animate-spin mb-4" />
              <h3 className={`text-xl font-bold mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                Deploying Products...
              </h3>
              <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                Please wait while we process your deployment
              </p>
            </div>
          )}

          {/* Success State */}
          {deploymentStatus === 'success' && deploymentResponse && (
            <div className="space-y-6">
              <div className="flex flex-col items-center text-center">
                <div className="w-20 h-20 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center mb-4">
                  <CheckCircle2 className="w-10 h-10 text-green-600" />
                </div>
                <h3 className={`text-xl font-bold mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                  {selectedProducts.length} Product{selectedProducts.length > 1 ? 's' : ''} Deployed Successfully!
                </h3>
                <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                  Your products are being processed
                </p>
              </div>

              {/* Response Details */}
              <div className={`p-4 rounded-xl ${isDark ? 'bg-gray-800/50' : 'bg-gray-50'}`}>
                <h4 className={`font-semibold mb-3 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                  Deployment Response:
                </h4>
                <pre className={`text-xs p-3 rounded-lg overflow-auto max-h-64 ${
                  isDark ? 'bg-gray-900 text-gray-300' : 'bg-white text-gray-700'
                }`}>
                  {JSON.stringify(deploymentResponse, null, 2)}
                </pre>
              </div>
            </div>
          )}

          {/* Error State */}
          {deploymentStatus === 'error' && deploymentResponse && (
            <div className="space-y-6">
              <div className="flex flex-col items-center text-center">
                <div className="w-20 h-20 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center mb-4">
                  <XCircle className="w-10 h-10 text-red-600" />
                </div>
                <h3 className={`text-xl font-bold mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                  Deployment Failed
                </h3>
                <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                  {deploymentResponse.message || 'An error occurred during deployment'}
                </p>
              </div>

              {/* Error Details */}
              <div className={`p-4 rounded-xl border-2 ${
                isDark ? 'border-red-800 bg-red-900/20' : 'border-red-200 bg-red-50'
              }`}>
                <h4 className={`font-semibold mb-3 ${isDark ? 'text-red-400' : 'text-red-700'}`}>
                  Error Details:
                </h4>
                <pre className={`text-xs p-3 rounded-lg overflow-auto max-h-64 ${
                  isDark ? 'bg-gray-900 text-red-300' : 'bg-white text-red-700'
                }`}>
                  {JSON.stringify(deploymentResponse, null, 2)}
                </pre>
              </div>
            </div>
          )}

          {/* Initial State - Show Products */}
          {!deploymentStatus && (
            <div className="space-y-6">
              {/* Product List */}
              <div>
                <h3 className={`text-lg font-semibold mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                  Selected Products ({selectedProducts.length})
                </h3>
                <div className="space-y-2 max-h-96 overflow-y-auto">
                  {selectedProducts.map((product, index) => (
                    <div
                      key={product.product_id || index}
                      className={`flex items-center gap-4 p-3 rounded-lg border ${
                        isDark ? 'border-gray-700 bg-gray-800/50' : 'border-gray-200 bg-gray-50'
                      }`}
                    >
                      {/* Product Logo */}
                      {product.logo ? (
                        <img 
                          src={product.logo} 
                          alt={product.name}
                          className="w-12 h-12 object-contain rounded-lg flex-shrink-0"
                          onError={(e) => { e.target.style.display = 'none'; }}
                        />
                      ) : (
                        <div className={`w-12 h-12 rounded-lg flex items-center justify-center flex-shrink-0 ${
                          isDark ? 'bg-gray-700' : 'bg-gray-200'
                        }`}>
                          <span className="text-cyan-500 text-lg font-bold">
                            {product.name?.charAt(0)}
                          </span>
                        </div>
                      )}

                      {/* Product Info */}
                      <div className="flex-1 min-w-0">
                        <h4 className={`font-semibold text-sm truncate ${
                          isDark ? 'text-white' : 'text-gray-900'
                        }`}>
                          {product.name}
                        </h4>
                        <p className={`text-xs truncate ${
                          isDark ? 'text-gray-400' : 'text-gray-600'
                        }`}>
                          {product.vendor || product.category}
                        </p>
                      </div>

                      {/* Deployment Badge */}
                      <span className={`px-2 py-1 rounded-md text-xs font-medium flex-shrink-0 ${
                        isDark ? 'bg-blue-900/30 text-blue-400' : 'bg-blue-100 text-blue-700'
                      }`}>
                        {product.deployment_type || 'EC2'}
                      </span>
                    </div>
                  ))}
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
                      This will initiate AWS deployment for all {selectedProducts.length} selected product{selectedProducts.length > 1 ? 's' : ''}. 
                      The deployment will be processed through AWS API Gateway and may incur AWS infrastructure costs.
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
              onClick={handleDeploy}
              disabled={isDeploying || selectedProducts.length === 0}
              className={`px-6 py-2.5 rounded-lg font-semibold transition-colors flex items-center gap-2 ${
                isDeploying || selectedProducts.length === 0
                  ? 'bg-gray-400 cursor-not-allowed'
                  : 'bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-600 hover:to-blue-700'
              } text-white`}
            >
              {isDeploying && <Loader2 className="w-4 h-4 animate-spin" />}
              {isDeploying ? 'Deploying...' : `Deploy ${selectedProducts.length} Product${selectedProducts.length > 1 ? 's' : ''}`}
            </button>
          </div>
        )}

        {/* Close button after success/error */}
        {(deploymentStatus === 'success' || deploymentStatus === 'error') && (
          <div className={`px-8 py-4 border-t flex items-center justify-center ${
            isDark ? 'border-gray-700 bg-gray-800/50' : 'border-gray-200 bg-gray-50'
          }`}>
            <button
              onClick={onClose}
              className="px-8 py-2.5 rounded-lg font-semibold bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-600 hover:to-blue-700 text-white transition-colors"
            >
              Close
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default MultiProductDeploymentDialog;
