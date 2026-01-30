import React, { useState } from 'react';
import { useTheme } from '../../contexts/ThemeContext';
import { motion, AnimatePresence } from 'framer-motion';

const ProductDetailModal = ({ product, isOpen, onClose, onSelect, isSelected }) => {
  const { isDark } = useTheme();
  const [logoError, setLogoError] = useState(false);

  console.log('📋 ProductDetailModal render:', { 
    productName: product?.name, 
    isOpen, 
    hasProduct: !!product 
  });

  if (!product) return null;

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[9999]"
          />

          {/* Modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            transition={{ type: "spring", duration: 0.5 }}
            className="fixed inset-0 z-[10000] flex items-center justify-center p-4"
            onClick={onClose}
          >
            <motion.div
              onClick={(e) => e.stopPropagation()}
              className={`
                ${isDark ? 'bg-gray-800' : 'bg-white'}
                rounded-2xl shadow-2xl
                max-w-4xl w-full max-h-[90vh] overflow-y-auto
                relative
              `}
            >
              {/* Close button */}
              <button
                onClick={onClose}
                className={`
                  absolute top-4 right-4 z-10
                  w-10 h-10 rounded-full
                  ${isDark ? 'bg-gray-700 hover:bg-gray-600' : 'bg-gray-100 hover:bg-gray-200'}
                  flex items-center justify-center
                  transition-colors duration-200
                  group
                `}
              >
                <svg 
                  className={`w-6 h-6 ${isDark ? 'text-gray-300' : 'text-gray-600'} group-hover:scale-110 transition-transform`} 
                  fill="none" 
                  stroke="currentColor" 
                  viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>

              {/* Header with logo and title */}
              <div className={`
                ${isDark ? 'bg-gradient-to-r from-cyan-900/50 to-blue-900/50' : 'bg-gradient-to-r from-cyan-50 to-blue-50'}
                p-8 rounded-t-2xl
              `}>
                <div className="flex items-start gap-6">
                  {/* Product logo with error handling */}
                  <motion.div
                    initial={{ scale: 0, rotate: -180 }}
                    animate={{ scale: 1, rotate: 0 }}
                    transition={{ type: "spring", duration: 0.6 }}
                    className={`
                      w-28 h-28 rounded-2xl
                      ${isDark ? 'bg-gray-700/50 backdrop-blur-sm' : 'bg-white'}
                      flex items-center justify-center
                      shadow-2xl border-2 ${isDark ? 'border-gray-600' : 'border-gray-200'}
                      flex-shrink-0
                      overflow-hidden
                    `}
                  >
                    {product.logo && !logoError ? (
                      <img
                        src={product.logo}
                        alt={product.name}
                        onError={() => setLogoError(true)}
                        className="w-24 h-24 object-contain p-2"
                      />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center">
                        <svg className="w-14 h-14 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
                        </svg>
                      </div>
                    )}
                  </motion.div>

                  {/* Product info */}
                  <div className="flex-1">
                    <motion.h2
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.1 }}
                      className={`text-3xl font-bold mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}
                    >
                      {product.name}
                    </motion.h2>
                    
                    {product.vendor && (
                      <motion.div
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.2 }}
                        className={`flex items-center gap-2 text-lg ${isDark ? 'text-gray-300' : 'text-gray-600'} mb-4`}
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                        </svg>
                        <span className="font-medium">{product.vendor}</span>
                      </motion.div>
                    )}

                    {/* Enhanced Badges */}
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.3 }}
                      className="flex flex-wrap gap-2"
                    >
                      {product.category && (
                        <span className="px-3 py-1.5 bg-cyan-500/20 text-cyan-400 rounded-lg text-sm font-medium flex items-center gap-1.5 border border-cyan-500/30">
                          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                            <path d="M2 6a2 2 0 012-2h12a2 2 0 012 2v2a2 2 0 100 4v2a2 2 0 01-2 2H4a2 2 0 01-2-2v-2a2 2 0 100-4V6z" />
                          </svg>
                          {product.category}
                        </span>
                      )}
                      {product.relevanceScore && (
                        <span className={`
                          px-3 py-1.5 rounded-lg text-sm font-bold flex items-center gap-1.5
                          ${product.relevanceScore >= 90 ? 'bg-green-500/20 text-green-400 border border-green-500/30' :
                            product.relevanceScore >= 80 ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30' : 
                            'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30'}
                        `}>
                          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                            <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                          </svg>
                          {product.relevanceScore}% Match
                        </span>
                      )}
                    </motion.div>
                  </div>
                </div>
              </div>

              {/* Content */}
              <div className="p-8 space-y-6">
                {/* AI Reasoning */}
                {product.reasoning && (
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.4 }}
                    className={`
                      ${isDark ? 'bg-blue-900/20 border-blue-500/30' : 'bg-blue-50 border-blue-200'}
                      border rounded-xl p-4
                    `}
                  >
                    <div className="flex items-start gap-3">
                      <div className="w-8 h-8 bg-gradient-to-br from-cyan-500 to-blue-600 rounded-lg flex items-center justify-center flex-shrink-0">
                        <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                        </svg>
                      </div>
                      <div>
                        <h4 className={`font-semibold mb-1 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                          Why This Product?
                        </h4>
                        <p className={isDark ? 'text-gray-300' : 'text-gray-700'}>
                          {product.reasoning}
                        </p>
                      </div>
                    </div>
                  </motion.div>
                )}

                {/* Description */}
                {product.description && (
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.5 }}
                  >
                    <div className="flex items-center gap-2 mb-3">
                      <svg className="w-6 h-6 text-cyan-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      <h3 className={`text-xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                        Product Overview
                      </h3>
                    </div>
                    <p className={`${isDark ? 'text-gray-300' : 'text-gray-700'} leading-relaxed text-base`}>
                      {product.description}
                    </p>
                  </motion.div>
                )}

                {/* Key Benefits */}
                {product.keyBenefits && product.keyBenefits.length > 0 && (
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.6 }}
                  >
                    <div className="flex items-center gap-2 mb-4">
                      <svg className="w-6 h-6 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      <h3 className={`text-xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                        Key Benefits
                      </h3>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {product.keyBenefits.map((benefit, idx) => (
                        <motion.div
                          key={idx}
                          initial={{ opacity: 0, x: -20 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: 0.7 + idx * 0.1 }}
                          className={`
                            ${isDark ? 'bg-gray-700' : 'bg-gray-50'}
                            rounded-lg p-4 flex items-start gap-3
                          `}
                        >
                          <div className="w-6 h-6 bg-green-500 rounded-full flex items-center justify-center flex-shrink-0">
                            <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                            </svg>
                          </div>
                          <span className={isDark ? 'text-gray-200' : 'text-gray-700'}>
                            {benefit}
                          </span>
                        </motion.div>
                      ))}
                    </div>
                  </motion.div>
                )}

                {/* Product Specifications Grid */}
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.8 }}
                >
                  <div className="flex items-center gap-2 mb-4">
                    <svg className="w-6 h-6 text-purple-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
                    </svg>
                    <h3 className={`text-xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                      Technical Specifications
                    </h3>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {product.deployment_type && (
                      <div className={`${isDark ? 'bg-gradient-to-br from-gray-700 to-gray-800' : 'bg-gradient-to-br from-gray-50 to-gray-100'} rounded-xl p-4 border ${isDark ? 'border-gray-600' : 'border-gray-200'}`}>
                        <div className="flex items-center gap-2 mb-2">
                          <svg className="w-5 h-5 text-cyan-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 15a4 4 0 004 4h9a5 5 0 10-.1-9.999 5.002 5.002 0 10-9.78 2.096A4.001 4.001 0 003 15z" />
                          </svg>
                          <p className={`text-sm font-medium ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>Deployment</p>
                        </div>
                        <p className={`font-bold text-lg ${isDark ? 'text-white' : 'text-gray-900'}`}>{product.deployment_type}</p>
                      </div>
                    )}
                    {product.cost_tier && (
                      <div className={`${isDark ? 'bg-gradient-to-br from-gray-700 to-gray-800' : 'bg-gradient-to-br from-gray-50 to-gray-100'} rounded-xl p-4 border ${isDark ? 'border-gray-600' : 'border-gray-200'}`}>
                        <div className="flex items-center gap-2 mb-2">
                          <svg className="w-5 h-5 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                          </svg>
                          <p className={`text-sm font-medium ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>Cost Tier</p>
                        </div>
                        <p className={`font-bold text-lg ${isDark ? 'text-white' : 'text-gray-900'}`}>{product.cost_tier}</p>
                      </div>
                    )}
                    {product.integration_complexity && (
                      <div className={`${isDark ? 'bg-gradient-to-br from-gray-700 to-gray-800' : 'bg-gradient-to-br from-gray-50 to-gray-100'} rounded-xl p-4 border ${isDark ? 'border-gray-600' : 'border-gray-200'}`}>
                        <div className="flex items-center gap-2 mb-2">
                          <svg className="w-5 h-5 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 4a2 2 0 114 0v1a1 1 0 001 1h3a1 1 0 011 1v3a1 1 0 01-1 1h-1a2 2 0 100 4h1a1 1 0 011 1v3a1 1 0 01-1 1h-3a1 1 0 01-1-1v-1a2 2 0 10-4 0v1a1 1 0 01-1 1H7a1 1 0 01-1-1v-3a1 1 0 00-1-1H4a2 2 0 110-4h1a1 1 0 001-1V7a1 1 0 011-1h3a1 1 0 001-1V4z" />
                          </svg>
                          <p className={`text-sm font-medium ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>Integration</p>
                        </div>
                        <p className={`font-bold text-lg ${isDark ? 'text-white' : 'text-gray-900'}`}>{product.integration_complexity}</p>
                      </div>
                    )}
                    {product.scalability && (
                      <div className={`${isDark ? 'bg-gradient-to-br from-gray-700 to-gray-800' : 'bg-gradient-to-br from-gray-50 to-gray-100'} rounded-xl p-4 border ${isDark ? 'border-gray-600' : 'border-gray-200'}`}>
                        <div className="flex items-center gap-2 mb-2">
                          <svg className="w-5 h-5 text-purple-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                          </svg>
                          <p className={`text-sm font-medium ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>Scalability</p>
                        </div>
                        <p className={`font-bold text-lg ${isDark ? 'text-white' : 'text-gray-900'}`}>{product.scalability}</p>
                      </div>
                    )}
                    {product.support_level && (
                      <div className={`${isDark ? 'bg-gradient-to-br from-gray-700 to-gray-800' : 'bg-gradient-to-br from-gray-50 to-gray-100'} rounded-xl p-4 border ${isDark ? 'border-gray-600' : 'border-gray-200'}`}>
                        <div className="flex items-center gap-2 mb-2">
                          <svg className="w-5 h-5 text-orange-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 5.636l-3.536 3.536m0 5.656l3.536 3.536M9.172 9.172L5.636 5.636m3.536 9.192l-3.536 3.536M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-5 0a4 4 0 11-8 0 4 4 0 018 0z" />
                          </svg>
                          <p className={`text-sm font-medium ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>Support</p>
                        </div>
                        <p className={`font-bold text-lg ${isDark ? 'text-white' : 'text-gray-900'}`}>{product.support_level}</p>
                      </div>
                    )}
                    {product.pricing_model && (
                      <div className={`${isDark ? 'bg-gradient-to-br from-gray-700 to-gray-800' : 'bg-gradient-to-br from-gray-50 to-gray-100'} rounded-xl p-4 border ${isDark ? 'border-gray-600' : 'border-gray-200'}`}>
                        <div className="flex items-center gap-2 mb-2">
                          <svg className="w-5 h-5 text-yellow-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
                          </svg>
                          <p className={`text-sm font-medium ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>Pricing Model</p>
                        </div>
                        <p className={`font-bold text-lg ${isDark ? 'text-white' : 'text-gray-900'}`}>{product.pricing_model}</p>
                      </div>
                    )}
                  </div>
                </motion.div>

                {/* Use Cases */}
                {product.use_cases && product.use_cases.length > 0 && (
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.9 }}
                  >
                    <h3 className={`text-xl font-semibold mb-3 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                      Common Use Cases
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {product.use_cases.map((useCase, idx) => (
                        <span
                          key={idx}
                          className={`
                            px-4 py-2 rounded-lg text-sm font-medium
                            ${isDark ? 'bg-indigo-900/30 text-indigo-300 border border-indigo-500/30' : 'bg-indigo-50 text-indigo-700 border border-indigo-200'}
                          `}
                        >
                          {useCase}
                        </span>
                      ))}
                    </div>
                  </motion.div>
                )}

                {/* Compliance & Standards */}
                {product.compliance && product.compliance.length > 0 && (
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 1.0 }}
                  >
                    <h3 className={`text-xl font-semibold mb-3 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                      Compliance & Standards
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {product.compliance.map((comp, idx) => (
                        <span
                          key={idx}
                          className={`
                            px-4 py-2 rounded-lg text-sm font-bold
                            ${isDark ? 'bg-green-900/30 text-green-300 border border-green-500/30' : 'bg-green-50 text-green-700 border border-green-200'}
                            flex items-center gap-2
                          `}
                        >
                          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M2.166 4.999A11.954 11.954 0 0010 1.944 11.954 11.954 0 0017.834 5c.11.65.166 1.32.166 2.001 0 5.225-3.34 9.67-8 11.317C5.34 16.67 2 12.225 2 7c0-.682.057-1.35.166-2.001zm11.541 3.708a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                          </svg>
                          {comp}
                        </span>
                      ))}
                    </div>
                  </motion.div>
                )}

                {/* Target Industries */}
                {product.target_industries && product.target_industries.length > 0 && (
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 1.1 }}
                  >
                    <h3 className={`text-xl font-semibold mb-3 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                      Target Industries
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {product.target_industries.map((industry, idx) => (
                        <span
                          key={idx}
                          className={`
                            px-3 py-1.5 rounded-full text-sm
                            ${isDark ? 'bg-cyan-900/30 text-cyan-300' : 'bg-cyan-50 text-cyan-700'}
                          `}
                        >
                          {industry}
                        </span>
                      ))}
                    </div>
                  </motion.div>
                )}
              </div>

              {/* Footer with action button */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.9 }}
                className={`
                  ${isDark ? 'bg-gray-700/50' : 'bg-gray-50'}
                  p-6 rounded-b-2xl flex justify-between items-center
                `}
              >
                <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                  {isSelected ? 'Product selected for your solution' : 'Add this product to your solution'}
                </p>
                
                <button
                  onClick={() => onSelect(product)}
                  className={`
                    px-6 py-3 rounded-lg font-semibold
                    transition-all duration-200
                    flex items-center gap-2
                    ${isSelected 
                      ? 'bg-green-500 hover:bg-green-600 text-white' 
                      : 'bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-600 hover:to-blue-700 text-white'}
                    shadow-lg hover:shadow-xl
                    transform hover:scale-105
                  `}
                >
                  {isSelected ? (
                    <>
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                      Selected
                    </>
                  ) : (
                    <>
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                      </svg>
                      Select Product
                    </>
                  )}
                </button>
              </motion.div>
            </motion.div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

export default ProductDetailModal;
