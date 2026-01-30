import React, { useEffect, useState, useRef } from 'react';
import { useTheme } from '../../contexts/ThemeContext';
import { useAuthStore } from '../../store/authStore';
import { showSuccess, showError, showInfo } from '../../utils/toast';
import ProductDetailModal from './ProductDetailModal';
import { motion, AnimatePresence } from 'framer-motion';
import { showError, showSuccess } from '../../utils/toast';
import ProductBubbleChart from './ProductBubbleChart';
import ProductDetailModal from './ProductDetailModal';
import api from '../../utils/api';

const ProductDiscoveryMap = ({ userProfile, onProductSelect, selectedProducts = [] }) => {
  const { isDark } = useTheme();
  const [recommendations, setRecommendations] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [error, setError] = useState(null);

  // Fetch AI recommendations
  const fetchRecommendations = async () => {
    if (!userProfile) {
      setError('Please complete your profile to get recommendations');
      return;
    }
    
    setIsLoading(true);
    setError(null);
    
    try {
      const response = await api.post('/ai-recommendations/discover', {
        userProfile
      });

      if (response.data.success) {
        setRecommendations(response.data.data.recommendations);
        console.log('✅ AI Recommendations loaded:', response.data.data.recommendations.length);
        
        if (response.data.data.recommendations.length === 0) {
          setError('No products found matching your profile. Try updating your profile settings.');
          showError('No products found');
        } else if (response.data.data.fallback) {
          showSuccess('Showing recommended products based on your profile');
        } else {
          showSuccess(`Found ${response.data.data.recommendations.length} AI-powered recommendations!`);
        }
      }
    } catch (error) {
      console.error('❌ Error fetching recommendations:', error);
      
      const errorMessage = error.response?.data?.message || error.message || 'Unknown error';
      const statusCode = error.response?.status;
      
      if (statusCode === 404) {
        setError('AI recommendations feature is not available yet. Please contact support.');
        showError('Feature not available - Backend needs to be updated');
      } else if (statusCode === 401 || statusCode === 403) {
        setError('Please log in to access personalized recommendations');
        showError('Authentication required');
      } else if (statusCode === 500) {
        setError('Server error. Our team has been notified. Please try again later.');
        showError('Server error occurred');
      } else {
        setError(`Failed to load recommendations: ${errorMessage}`);
        showError('Failed to load recommendations');
      }
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchRecommendations();
  }, [userProfile]);

  // Handle bubble click - show details
  const handleBubbleClick = (product) => {
    console.log('🎯 handleBubbleClick called for:', product.name);
    setSelectedProduct(product);
    setIsModalOpen(true);
  };

  // Handle product selection - Add to parent's stack
  const handleProductSelect = (product) => {
    if (onProductSelect) {
      onProductSelect(product);
    }
    setIsModalOpen(false);
  };

  // Check if product is selected
  const isProductSelected = (productId) => {
    return selectedProducts.some(p => p.id === productId || p.name === productId);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center justify-between"
      >
        <div className="flex items-center">
          <div className="w-12 h-12 bg-gradient-to-br from-cyan-500 to-blue-600 rounded-xl flex items-center justify-center mr-4 shadow-lg">
            <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <circle cx="12" cy="12" r="10" strokeWidth="2" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 2v4m0 12v4M2 12h4m12 0h4" />
              <circle cx="12" cy="12" r="3" fill="currentColor" />
            </svg>
          </div>
          <div>
            <h3 className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>
              AI-Powered Product Discovery
            </h3>
            <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'} mt-1`}>
              Personalized recommendations based on your profile, industry, and compliance needs
            </p>
          </div>
        </div>

        {!isLoading && recommendations.length > 0 && (
          <div className="flex items-center gap-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              className={`
                px-4 py-2 rounded-lg
                ${isDark ? 'bg-cyan-900/30 border border-cyan-500/30' : 'bg-cyan-50 border border-cyan-200'}
                flex items-center gap-2
              `}
            >
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
              <span className={`text-sm font-medium ${isDark ? 'text-cyan-300' : 'text-cyan-700'}`}>
                {recommendations.length} products found
              </span>
            </motion.div>
            
            <motion.div
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.3 }}
              className={`
                px-3 py-1.5 rounded-lg
                ${isDark ? 'bg-blue-900/30 border border-blue-500/30' : 'bg-blue-50 border border-blue-200'}
                flex items-center gap-2
              `}
            >
              <svg className="w-4 h-4 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 11.5V14m0-2.5v-6a1.5 1.5 0 113 0m-3 6a1.5 1.5 0 00-3 0v2a7.5 7.5 0 0015 0v-5a1.5 1.5 0 00-3 0m-6-3V11m0-5.5v-1a1.5 1.5 0 013 0v1m0 0V11m0-5.5a1.5 1.5 0 013 0v3m0 0V11" />
              </svg>
              <span className={`text-xs font-medium ${isDark ? 'text-blue-300' : 'text-blue-700'}`}>
                Drag to rearrange • Click for details
              </span>
            </motion.div>
          </div>
        )}
      </motion.div>

      {/* Bubble Chart Container */}
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.2 }}
        className={`
          ${isDark ? 'bg-gray-800' : 'bg-white'}
          rounded-2xl shadow-2xl overflow-hidden
          min-h-[600px] relative
        `}
      >
        {/* Loading State */}
        {isLoading && (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="text-center">
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                className="w-16 h-16 border-4 border-cyan-500 border-t-transparent rounded-full mx-auto mb-4"
              />
              <p className={`text-lg font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                Analyzing your profile...
              </p>
              <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'} mt-2`}>
                AI is finding the best products for you
              </p>
            </div>
          </div>
        )}

        {/* Error State */}
        {!isLoading && error && (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="text-center max-w-md px-6">
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                className="w-20 h-20 bg-gradient-to-br from-red-500/20 to-orange-500/20 rounded-full flex items-center justify-center mx-auto mb-4"
              >
                <svg className="w-10 h-10 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
              </motion.div>
              <h4 className={`text-xl font-semibold mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                Unable to Load Recommendations
              </h4>
              <p className={`${isDark ? 'text-gray-400' : 'text-gray-600'} mb-6`}>
                {error}
              </p>
              <button
                onClick={fetchRecommendations}
                className="px-6 py-3 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-600 hover:to-blue-700 text-white rounded-lg font-semibold shadow-lg hover:shadow-xl transition-all duration-200 transform hover:scale-105"
              >
                <div className="flex items-center gap-2">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                  </svg>
                  Try Again
                </div>
              </button>
            </div>
          </div>
        )}

        {/* Empty State - No Profile */}
        {!isLoading && !error && recommendations.length === 0 && (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="text-center max-w-md px-6">
              <div className="w-20 h-20 bg-gradient-to-br from-cyan-500/20 to-blue-600/20 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-10 h-10 text-cyan-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                </svg>
              </div>
              <h4 className={`text-xl font-semibold mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                Complete Your Profile
              </h4>
              <p className={`${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                We need your profile information to generate personalized product recommendations.
              </p>
            </div>
          </div>
        )}

        {/* Bubble Chart */}
        {!isLoading && recommendations.length > 0 && (
          <div className="relative w-full h-[800px] overflow-hidden">
            {/* Simple Animated Background */}
            <div className="absolute inset-0 overflow-hidden pointer-events-none">
              {/* Subtle gradient base */}
              <div className="absolute inset-0 bg-gradient-to-br from-cyan-500/5 via-transparent to-blue-500/5" />
              
              {/* Gentle floating orbs */}
              <motion.div
                animate={{
                  y: [0, -30, 0],
                  opacity: [0.1, 0.2, 0.1]
                }}
                transition={{
                  duration: 8,
                  repeat: Infinity,
                  ease: "easeInOut"
                }}
                className="absolute top-1/4 left-1/4 w-96 h-96 bg-cyan-400/10 rounded-full blur-3xl"
              />
              
              <motion.div
                animate={{
                  y: [0, 40, 0],
                  opacity: [0.1, 0.25, 0.1]
                }}
                transition={{
                  duration: 10,
                  repeat: Infinity,
                  ease: "easeInOut",
                  delay: 1
                }}
                className="absolute bottom-1/4 right-1/4 w-[500px] h-[500px] bg-blue-400/10 rounded-full blur-3xl"
              />
              
              <motion.div
                animate={{
                  y: [0, -20, 0],
                  x: [0, 20, 0],
                  opacity: [0.08, 0.18, 0.08]
                }}
                transition={{
                  duration: 12,
                  repeat: Infinity,
                  ease: "easeInOut",
                  delay: 2
                }}
                className="absolute top-1/2 right-1/3 w-80 h-80 bg-purple-400/10 rounded-full blur-3xl"
              />
            </div>

            {/* Bubbles */}
            <div className="relative w-full h-full flex items-center justify-center">
              {recommendations.map((product, index) => (
                <ProductBubbleChart
                  key={product.id || index}
                  product={product}
                  index={index}
                  onClick={() => handleBubbleClick(product)}
                  isSelected={isProductSelected(product.id || product.name)}
                />
              ))}
            </div>

            {/* Legend */}
            <div className="absolute bottom-4 left-4 right-4">
              <div className={`
                ${isDark ? 'bg-gray-900/80 backdrop-blur-md' : 'bg-white/80 backdrop-blur-md'}
                rounded-lg p-4 shadow-lg
              `}>
                <p className={`text-sm font-medium mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                  Legend:
                </p>
                <div className="flex flex-wrap gap-4 text-xs">
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-full bg-green-500" />
                    <span className={isDark ? 'text-gray-300' : 'text-gray-700'}>90-100% Match</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-5 h-5 rounded-full bg-blue-500" />
                    <span className={isDark ? 'text-gray-300' : 'text-gray-700'}>80-89% Match</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 rounded-full bg-cyan-500" />
                    <span className={isDark ? 'text-gray-300' : 'text-gray-700'}>70-79% Match</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <svg className="w-5 h-5 text-cyan-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                    </svg>
                    <span className={isDark ? 'text-gray-300' : 'text-gray-700'}>Click bubble for details</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </motion.div>

      {/* Product Detail Modal */}
      <ProductDetailModal
        product={selectedProduct}
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSelect={handleProductSelect}
        isSelected={isProductSelected(selectedProduct?.id || selectedProduct?.name)}
      />

    </div>
  );
};

export default ProductDiscoveryMap;
