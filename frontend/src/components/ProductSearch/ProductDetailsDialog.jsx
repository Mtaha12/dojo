import React from 'react';
import { useTheme } from '../../contexts/ThemeContext';
import { showSuccess } from '../../utils/toast';

const ProductDetailsDialog = ({ isOpen, onClose, product, aiData, onSelectProduct }) => {
  const { isDark } = useTheme();

  if (!isOpen || !product) return null;

  // Handle alternative/compatible product click
  const handleAlternativeClick = (alternativeName) => {
    if (onSelectProduct) {
      // Create a minimal product object with the name
      // Parent component should handle finding the full product data
      onSelectProduct({ name: alternativeName });
      showSuccess(`✅ ${alternativeName} added to selection!`);
    }
  };

  // Extract all product data from Neo4j dataset
  const {
    name,
    vendor,
    category,
    short_description,
    logo,
    cost_tier,
    cost_explanation,
    deployment_type,
    pricing_model,
    supported_platforms = [],
    compliance_support = [],
    key_features = [],
    strengths = [],
    weaknesses = [],
    use_cases = [],
    ideal_for = [],
    tags = [],
    alternatives = [],
    decision_rationale,
    example_outcome,
    official_website,
    documentation_url,
    eks_compatibility
  } = product;

  // Calculate match score
  const matchScore = product.matchScore || aiData?.display_information?.confidence_score?.match_percentage || '95';
  
  // Use Neo4j features data - prefer key_features, fallback to strengths
  const features = key_features && key_features.length > 0 ? key_features : strengths || [];
  
  // Use Neo4j compliance data
  const complianceBadges = compliance_support && compliance_support.length > 0 
    ? compliance_support 
    : [];

  return (
    <>
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4"
        onClick={onClose}
      >
        {/* Dialog */}
        <div 
          className={`relative w-full max-w-3xl max-h-[90vh] overflow-hidden rounded-2xl shadow-2xl ${
            isDark ? 'bg-gray-900' : 'bg-white'
          }`}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Close Button */}
          <button
            onClick={onClose}
            className={`absolute top-6 right-6 w-8 h-8 rounded-lg flex items-center justify-center transition-colors z-10 ${
              isDark ? 'bg-gray-800 hover:bg-gray-700 text-gray-400' : 'bg-gray-100 hover:bg-gray-200 text-gray-600'
            }`}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>

          {/* Scrollable Content */}
          <div 
            className="overflow-y-auto max-h-[90vh] custom-scrollbar"
            style={{
              scrollbarWidth: 'thin',
              scrollbarColor: isDark ? '#4B5563 #1F2937' : '#D1D5DB #F3F4F6'
            }}
          >
            <div className="p-8 pt-16">
              {/* Header */}
              <div className="flex items-start justify-between mb-6 mt-4">
                <div className="flex items-center gap-4">
                  {/* Product Logo from Neo4j */}
                  {logo ? (
                    <div className={`w-20 h-20 rounded-xl flex items-center justify-center p-2 ${
                      isDark ? 'bg-gray-800/50' : 'bg-gray-50'
                    }`}>
                      <img 
                        src={logo}
                        alt={name}
                        className="w-full h-full object-contain"
                        onError={(e) => {
                          e.target.style.display = 'none';
                          e.target.nextSibling.style.display = 'flex';
                        }}
                      />
                      <div className="hidden w-20 h-20 rounded-xl items-center justify-center bg-gradient-to-br from-cyan-500 to-blue-600 text-white font-bold text-2xl">
                        {name?.charAt(0)}
                      </div>
                    </div>
                  ) : (
                    <div className="w-20 h-20 rounded-xl flex items-center justify-center bg-gradient-to-br from-cyan-500 to-blue-600 text-white font-bold text-2xl shadow-lg">
                      {name?.charAt(0)}
                    </div>
                  )}
                
                {/* Product Info */}
                <div>
                  <h2 className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                    {name}
                  </h2>
                  <div className="flex items-center gap-2">
                    <p className={`text-sm font-medium ${isDark ? 'text-cyan-400' : 'text-cyan-600'}`}>
                      {vendor}
                    </p>
                    {category && (
                      <>
                        <span className={isDark ? 'text-gray-600' : 'text-gray-400'}>•</span>
                        <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                          {category}
                        </p>
                      </>
                    )}
                  </div>
                </div>
              </div>

              {/* Match Badge */}
              <div className={`flex items-center gap-2 px-4 py-2 rounded-full ${
                isDark ? 'bg-gray-800' : 'bg-gray-100'
              }`}>
                <svg className="w-5 h-5 text-yellow-500" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                </svg>
                <span className={`font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                  {matchScore} <span className={`font-normal ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>match</span>
                </span>
              </div>
            </div>

            {/* Main Content Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
              {/* Description Section */}
              <div className={`p-6 rounded-xl border ${
                isDark ? 'bg-gray-800/50 border-cyan-500/30' : 'bg-gray-50 border-gray-200'
              }`}>
                <div className="flex items-center gap-2 mb-3">
                  <svg className="w-5 h-5 text-cyan-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <h3 className={`text-base font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                    Description
                  </h3>
                </div>
                <p className={`text-sm leading-relaxed ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                  {short_description || 'Enterprise-grade security solution designed for modern organizations.'}
                </p>
                
                {/* Tags */}
                {tags && tags.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-4">
                    {tags.slice(0, 5).map((tag, idx) => (
                      <span key={idx} className={`px-2 py-1 rounded text-xs ${
                        isDark ? 'bg-gray-700 text-gray-300' : 'bg-gray-100 text-gray-700'
                      }`}>
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Quick Stats Section */}
              <div className="space-y-4">
                {/* Action Buttons */}
                <button 
                  onClick={() => {
                    if (onSelectProduct) {
                      onSelectProduct();
                    }
                    onClose();
                  }}
                  className="w-full bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-600 hover:to-blue-700 text-white font-semibold py-3 px-6 rounded-xl transition-all shadow-lg hover:shadow-xl flex items-center justify-center gap-2"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  Select This Product
                </button>

                {/* External Links */}
                <div className="flex gap-2">
                  {official_website && (
                    <a 
                      href={official_website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`flex-1 px-3 py-2 rounded-lg border font-medium text-sm transition-all flex items-center justify-center gap-1.5 ${
                        isDark ? 'border-gray-700 text-gray-300 hover:bg-gray-800' : 'border-gray-300 text-gray-700 hover:bg-gray-50'
                      }`}
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                      </svg>
                      Website
                    </a>
                  )}
                  {documentation_url && (
                    <a 
                      href={documentation_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`flex-1 px-3 py-2 rounded-lg border font-medium text-sm transition-all flex items-center justify-center gap-1.5 ${
                        isDark ? 'border-gray-700 text-gray-300 hover:bg-gray-800' : 'border-gray-300 text-gray-700 hover:bg-gray-50'
                      }`}
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                      </svg>
                      Docs
                    </a>
                  )}
                </div>

                {/* Quick Stats from Neo4j */}
                <div className={`p-4 rounded-xl border ${
                  isDark ? 'bg-gray-800/50 border-cyan-500/30' : 'bg-gray-50 border-gray-200'
                }`}>
                  <div className="flex items-center gap-2 mb-3">
                    <svg className="w-5 h-5 text-cyan-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                    </svg>
                    <h3 className={`text-sm font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                      Product Details
                    </h3>
                  </div>
                  
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>Match Score:</span>
                      <span className={`text-xs font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>{matchScore}%</span>
                    </div>
                    {category && (
                      <div className="flex justify-between">
                        <span className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>Category:</span>
                        <span className={`text-xs font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>{category}</span>
                      </div>
                    )}
                    {deployment_type && (
                      <div className="flex justify-between">
                        <span className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>Deployment:</span>
                        <span className={`text-xs font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>{deployment_type}</span>
                      </div>
                    )}
                    {cost_tier && (
                      <div className="flex justify-between">
                        <span className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>Cost Tier:</span>
                        <span className={`text-xs font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>{cost_tier}</span>
                      </div>
                    )}
                    {pricing_model && (
                      <div className="flex justify-between">
                        <span className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>Pricing:</span>
                        <span className={`text-xs font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>{pricing_model}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Key Features & Strengths from Neo4j */}
            {features && features.length > 0 && (
              <div className={`p-6 rounded-xl border mb-6 ${
                isDark ? 'bg-gray-800/50 border-cyan-500/30' : 'bg-gray-50 border-gray-200'
              }`}>
                <div className="flex items-center gap-2 mb-4">
                  <svg className="w-5 h-5 text-cyan-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  <h3 className={`text-base font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                    Key Features & Strengths
                  </h3>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {features.map((feature, idx) => (
                    <div key={idx} className="flex items-start gap-2">
                      <div className="w-5 h-5 rounded-full bg-cyan-500 flex items-center justify-center flex-shrink-0 mt-0.5">
                        <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                        </svg>
                      </div>
                      <span className={`text-sm ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                        {feature}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Use Cases from Neo4j */}
            {use_cases && use_cases.length > 0 && (
              <div className={`p-6 rounded-xl border mb-6 ${
                isDark ? 'bg-gray-800/50 border-cyan-500/30' : 'bg-gray-50 border-gray-200'
              }`}>
                <div className="flex items-center gap-2 mb-4">
                  <svg className="w-5 h-5 text-purple-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                  </svg>
                  <h3 className={`text-base font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                    Use Cases
                  </h3>
                </div>
                
                <div className="space-y-2">
                  {use_cases.map((useCase, idx) => (
                    <div key={idx} className="flex items-start gap-2">
                      <span className={`text-purple-500 mt-1`}>•</span>
                      <span className={`text-sm ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                        {useCase}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Ideal For from Neo4j */}
            {ideal_for && ideal_for.length > 0 && (
              <div className={`p-6 rounded-xl border mb-6 ${
                isDark ? 'bg-gray-800/50 border-blue-500/30' : 'bg-blue-50 border-blue-200'
              }`}>
                <div className="flex items-center gap-2 mb-4">
                  <svg className="w-5 h-5 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                  </svg>
                  <h3 className={`text-base font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                    Ideal For
                  </h3>
                </div>
                
                <div className="flex flex-wrap gap-2">
                  {ideal_for.map((item, idx) => (
                    <span key={idx} className={`px-3 py-1.5 rounded-lg text-sm font-medium ${
                      isDark ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30' : 'bg-blue-100 text-blue-700 border border-blue-200'
                    }`}>
                      {item}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Weaknesses from Neo4j */}
            {weaknesses && weaknesses.length > 0 && (
              <div className={`p-6 rounded-xl border mb-6 ${
                isDark ? 'bg-gray-800/50 border-yellow-500/30' : 'bg-yellow-50 border-yellow-200'
              }`}>
                <div className="flex items-center gap-2 mb-4">
                  <svg className="w-5 h-5 text-yellow-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                  </svg>
                  <h3 className={`text-base font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                    Considerations
                  </h3>
                </div>
                
                <div className="space-y-2">
                  {weaknesses.map((weakness, idx) => (
                    <div key={idx} className="flex items-start gap-2">
                      <span className="text-yellow-500 mt-1">⚠</span>
                      <span className={`text-sm ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                        {weakness}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Bottom Grid: Compliance & Platforms */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
              {/* Standards & Compliance from Neo4j */}
              {complianceBadges && complianceBadges.length > 0 && (
                <div className={`p-6 rounded-xl border ${
                  isDark ? 'bg-gray-800/50 border-green-500/30' : 'bg-green-50 border-green-200'
                }`}>
                  <div className="flex items-center gap-2 mb-4">
                    <svg className="w-5 h-5 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                    </svg>
                    <h3 className={`text-base font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                      Compliance & Standards
                    </h3>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {complianceBadges.map((badge, idx) => (
                      <span key={idx} className={`px-3 py-1.5 rounded-lg text-sm font-medium ${
                        isDark ? 'bg-green-500/20 text-green-300 border border-green-500/30' : 'bg-green-100 text-green-700 border border-green-200'
                      }`}>
                        {badge}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Supported Platforms from Neo4j */}
              {supported_platforms && supported_platforms.length > 0 && (
                <div className={`p-6 rounded-xl border ${
                  isDark ? 'bg-gray-800/50 border-cyan-500/30' : 'bg-gray-50 border-gray-200'
                }`}>
                  <div className="flex items-center gap-2 mb-4">
                    <svg className="w-5 h-5 text-cyan-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                    </svg>
                    <h3 className={`text-base font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                      Supported Platforms
                    </h3>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {supported_platforms.map((platform, idx) => (
                      <span key={idx} className={`px-3 py-1.5 rounded-lg text-sm font-medium ${
                        isDark ? 'bg-gray-700 text-gray-300' : 'bg-white text-gray-700 border border-gray-300'
                      }`}>
                        {platform}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Additional Info Sections */}
            {(cost_explanation || decision_rationale || example_outcome || (alternatives && alternatives.length > 0)) && (
              <div className="space-y-6 mb-6">
                {/* Cost Explanation */}
                {cost_explanation && (
                  <div className={`p-6 rounded-xl border ${
                    isDark ? 'bg-gray-800/50 border-cyan-500/30' : 'bg-gray-50 border-gray-200'
                  }`}>
                    <div className="flex items-center gap-2 mb-3">
                      <svg className="w-5 h-5 text-green-500" fill="currentColor" viewBox="0 0 20 20">
                        <path d="M8.433 7.418c.155-.103.346-.196.567-.267v1.698a2.305 2.305 0 01-.567-.267C8.07 8.34 8 8.114 8 8c0-.114.07-.34.433-.582zM11 12.849v-1.698c.22.071.412.164.567.267.364.243.433.468.433.582 0 .114-.07.34-.433.582a2.305 2.305 0 01-.567.267z" />
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-13a1 1 0 10-2 0v.092a4.535 4.535 0 00-1.676.662C6.602 6.234 6 7.009 6 8c0 .99.602 1.765 1.324 2.246.48.32 1.054.545 1.676.662v1.941c-.391-.127-.68-.317-.843-.504a1 1 0 10-1.51 1.31c.562.649 1.413 1.076 2.353 1.253V15a1 1 0 102 0v-.092a4.535 4.535 0 001.676-.662C13.398 13.766 14 12.991 14 12c0-.99-.602-1.765-1.324-2.246A4.535 4.535 0 0011 9.092V7.151c.391.127.68.317.843.504a1 1 0 101.511-1.31c-.563-.649-1.413-1.076-2.354-1.253V5z" clipRule="evenodd" />
                      </svg>
                      <h3 className={`text-base font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                        Pricing Information
                      </h3>
                    </div>
                    <p className={`text-sm ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                      {cost_explanation}
                    </p>
                  </div>
                )}

                {/* Decision Rationale */}
                {decision_rationale && (
                  <div className={`p-6 rounded-xl border ${
                    isDark ? 'bg-gray-800/50 border-purple-500/30' : 'bg-purple-50 border-purple-200'
                  }`}>
                    <div className="flex items-center gap-2 mb-3">
                      <svg className="w-5 h-5 text-purple-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                      </svg>
                      <h3 className={`text-base font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                        Why Choose This?
                      </h3>
                    </div>
                    <p className={`text-sm ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                      {decision_rationale}
                    </p>
                  </div>
                )}

                {/* Example Outcome */}
                {example_outcome && (
                  <div className={`p-6 rounded-xl border ${
                    isDark ? 'bg-gray-800/50 border-blue-500/30' : 'bg-blue-50 border-blue-200'
                  }`}>
                    <div className="flex items-center gap-2 mb-3">
                      <svg className="w-5 h-5 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                      </svg>
                      <h3 className={`text-base font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                        Expected Outcomes
                      </h3>
                    </div>
                    <p className={`text-sm ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                      {example_outcome}
                    </p>
                  </div>
                )}

                {/* Alternatives - Now Clickable! */}
                {alternatives && alternatives.length > 0 && (
                  <div className={`p-6 rounded-xl border ${
                    isDark ? 'bg-gray-800/50 border-cyan-500/30' : 'bg-gray-50 border-gray-200'
                  }`}>
                    <div className="flex items-center gap-2 mb-3">
                      <svg className="w-5 h-5 text-cyan-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
                      </svg>
                      <h3 className={`text-base font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                        Compatible Products
                      </h3>
                      <span className="text-xs text-cyan-500 font-medium ml-2">
                        (Click to add)
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {alternatives.map((alt, idx) => (
                        <button
                          key={idx}
                          onClick={() => handleAlternativeClick(alt)}
                          className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all duration-200 ${
                            isDark 
                              ? 'bg-gray-700 text-gray-300 hover:bg-cyan-600 hover:text-white hover:scale-105' 
                              : 'bg-white text-gray-700 border border-gray-300 hover:border-cyan-500 hover:bg-cyan-50 hover:text-cyan-700 hover:scale-105'
                          } cursor-pointer shadow-sm hover:shadow-md`}
                          title={`Click to add ${alt} to your selection`}
                        >
                          <span className="flex items-center gap-1">
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                            </svg>
                            {alt}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default ProductDetailsDialog;
