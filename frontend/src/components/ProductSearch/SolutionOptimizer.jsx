import React, { useState, useEffect } from 'react';
import { useTheme } from '../../contexts/ThemeContext';
import { showSuccess, showError } from '../../utils/toast';
import ProductDetailsDialog from './ProductDetailsDialog';

const SolutionOptimizer = ({ activeSubTab = 'assessment', onAiResponse, aiResponseData, userProfile, onProductSelect, selectedProducts: globalSelectedProducts = [] }) => {
  const { isDark } = useTheme();
  const [selectedUseCase, setSelectedUseCase] = useState('');
  const [customUseCase, setCustomUseCase] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedProducts, setSelectedProducts] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [useCases, setUseCases] = useState([
    { id: 'endpoint-protection', title: 'Endpoint Detection & Response', subtitle: 'Advanced threat detection and automated response for endpoints' },
    { id: 'cloud-security', title: 'Cloud Security & CSPM', subtitle: 'Secure cloud infrastructure and workloads' },
    { id: 'network-security', title: 'Network Security & Firewall', subtitle: 'Protect network perimeter and internal traffic' },
    { id: 'identity-access', title: 'Identity & Access Management', subtitle: 'Control user access and authentication' },
    { id: 'data-protection', title: 'Data Loss Prevention', subtitle: 'Prevent sensitive data exfiltration' },
    { id: 'siem-analytics', title: 'SIEM & Security Analytics', subtitle: 'Centralized logging, monitoring, and threat detection' },
    { id: 'vulnerability-mgmt', title: 'Vulnerability Management', subtitle: 'Identify and remediate security vulnerabilities' },
    { id: 'incident-response', title: 'Incident Response & SOAR', subtitle: 'Automate incident handling and orchestration' },
    { id: 'compliance', title: 'Compliance & Risk Management', subtitle: 'Meet regulatory requirements and manage risk' },
    { id: 'email-security', title: 'Email & Phishing Protection', subtitle: 'Defend against email-based threats' },
    { id: 'web-security', title: 'Web Application Security', subtitle: 'Protect web applications from attacks' },
    { id: 'threat-intelligence', title: 'Threat Intelligence Platform', subtitle: 'Aggregate and analyze threat data' },
  ]);
  const [isLoadingUseCases, setIsLoadingUseCases] = useState(false);
  const [availableProducts, setAvailableProducts] = useState([]);
  const [isLoadingProducts, setIsLoadingProducts] = useState(true);
  const [recommendedProducts, setRecommendedProducts] = useState([]);
  const [displayedProductsCount, setDisplayedProductsCount] = useState(3);

  // Reset displayed count when search query changes
  useEffect(() => {
    setDisplayedProductsCount(3);
  }, [searchQuery]);

  // Fetch personalized use cases from backend
  useEffect(() => {
    const fetchUseCases = async () => {
      if (!userProfile) return;

      setIsLoadingUseCases(true);
      try {
        const apiUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';
        const token = localStorage.getItem('token') || localStorage.getItem('samurai_auth_token');

        const response = await fetch(`${apiUrl}/use-cases/generate`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({
            industry: userProfile.industry,
            jobTitle: userProfile.jobTitle,
            complianceRequirements: userProfile.complianceReqs,
            focusAreas: userProfile.focusAreas
          })
        });

        const data = await response.json();

        if (data.success && data.useCases && data.useCases.length > 0) {
          setUseCases(data.useCases);
          console.log('✅ Personalized use cases loaded:', data.useCases);
        }
      } catch (error) {
        console.error('Error fetching use cases:', error);
        // Keep default use cases on error
      } finally {
        setIsLoadingUseCases(false);
      }
    };

    fetchUseCases();
  }, [userProfile]);

  // Fetch all products from Neo4j
  useEffect(() => {
    const fetchProducts = async () => {
      setIsLoadingProducts(true);
      try {
        const apiUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';
        
        const response = await fetch(`${apiUrl}/products/search`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            query: '', // Empty query returns all products
            limit: 100
          })
        });

        const data = await response.json();

        if (data.status === 'success' && data.data.products) {
          setAvailableProducts(data.data.products);
          console.log('✅ Loaded products from Neo4j:', data.data.products.length);
        } else {
          console.error('Failed to load products:', data.message);
          showError('Failed to load products from database');
        }
      } catch (error) {
        console.error('Error fetching products:', error);
        showError('Error loading products');
      } finally {
        setIsLoadingProducts(false);
      }
    };

    fetchProducts();
  }, []);

  // Handle View Details - Updated for Neo4j products
  const handleViewDetails = (product) => {
    setSelectedProduct(product);
    setIsDialogOpen(true);
  };

  // Handle Select Product - Add directly to global cart
  const handleSelectProduct = (product) => {
    if (onProductSelect) {
      onProductSelect(product);
    }
  };
  
  // Check if product is already selected globally
  const isProductSelected = (product) => {
    return globalSelectedProducts.some(p => 
      (p.product_id && p.product_id === product.product_id) || 
      (p.id && p.id === product.id) ||
      p.name === product.name
    );
  };

  const handleUseCaseSelect = (useCaseId) => {
    setSelectedUseCase(useCaseId);
    setCustomUseCase('');
  };

  const handleProductToggle = (productId) => {
    setSelectedProducts(prev =>
      prev.includes(productId)
        ? prev.filter(id => id !== productId)
        : [...prev, productId]
    );
  };

  const handleGenerateRecommendations = async () => {
    if (!selectedUseCase && !customUseCase) {
      showError('Please select a use case or enter a custom requirement');
      return;
    }

    if (selectedProducts.length === 0) {
      showError('Please select at least one product for analysis');
      return;
    }

    setIsLoading(true);
    try {
      const apiUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';
      const token = localStorage.getItem('token') || localStorage.getItem('samurai_auth_token');
      
      // Get the selected use case text
      const selectedUseCaseText = customUseCase || useCases.find(uc => uc.id === selectedUseCase)?.title || '';

      const response = await fetch(`${apiUrl}/solution-optimizer/analyze`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          useCase: selectedUseCaseText,
          selectedProductIds: selectedProducts,
          userProfile: userProfile || {},
          customRequirements: customUseCase || ''
        })
      });

      const data = await response.json();
      console.log('✅ Solution Optimizer Response:', data);
      
      if (data.status === 'success') {
        // Store the recommended products for display
        const products = data.data.product_search_output?.display_information?.product_object?.products || [];
        setRecommendedProducts(products);
        
        // Store analysis insights
        const displayInfo = data.data.product_search_output?.display_information;
        if (displayInfo) {
          console.log('📊 Analysis Summary:', displayInfo.analysis_summary);
          console.log('💡 Best Combination:', displayInfo.best_combination);
          console.log('🏢 Industry Insights:', displayInfo.industry_insights);
        }
        
        if (onAiResponse) {
          onAiResponse(data.data.product_search_output);
        }
        
        const successMsg = data.data.fallback 
          ? 'Basic recommendations generated (AI temporarily unavailable)'
          : `✨ ${products.length} optimized recommendations generated!`;
        showSuccess(successMsg);
      } else if (data.status === 'failed' || data.status === 'error') {
        // Handle API errors
        const errorMsg = data.error?.message || data.message || 'AI service encountered an error';
        console.error('❌ Solution Optimizer Error:', errorMsg);
        
        if (errorMsg.includes('temporarily unavailable')) {
          showError('AI service temporarily unavailable. Please try again in a moment.');
        } else if (errorMsg.includes('OpenAI API') || errorMsg.includes('API key')) {
          showError('AI service configuration issue. Please contact support.');
        } else if (errorMsg.includes('Authentication') || response.status === 401) {
          showError('Authentication required. Please log in again.');
        } else {
          showError(`Analysis failed: ${errorMsg}`);
        }
        
        if (onAiResponse) {
          onAiResponse(null);
        }
      } else {
        throw new Error(data.message || 'Failed to get AI response');
      }
    } catch (error) {
      console.error('Solution Optimizer Error:', error);
      
      // More detailed error messages
      if (error.message.includes('Failed to fetch') || error.message.includes('NetworkError')) {
        showError('Cannot connect to server. Please check your internet connection.');
      } else if (error.message.includes('timeout')) {
        showError('Request timed out. Please try again.');
      } else if (error.message.includes('Authentication') || error.message.includes('401')) {
        showError('Please log in to use this feature.');
      } else {
        showError(`Error: ${error.message || 'Failed to generate recommendations. Please try again.'}`);
      }
    } finally {
      setIsLoading(false);
    }
  };

  // Render Assessment Tab
  const renderAssessmentTab = () => {
    const filteredProducts = availableProducts.filter(product =>
      product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (product.category && product.category.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (product.vendor && product.vendor.toLowerCase().includes(searchQuery.toLowerCase()))
    );

    const displayedProducts = filteredProducts.slice(0, displayedProductsCount);
    const hasMoreProducts = displayedProductsCount < filteredProducts.length;

    const handleLoadMore = () => {
      setDisplayedProductsCount(prev => prev + 3);
    };

    const handleShowLess = () => {
      setDisplayedProductsCount(3);
    };

    return (
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center gap-3 mb-6">
          <svg className="w-6 h-6 text-cyan-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
          </svg>
          <div>
            <h3 className={`text-lg font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>
              Solution Assessment & Analysis
            </h3>
            <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
              Select your use case and products to analyze for tailored recommendations
            </p>
          </div>
        </div>

        {/* Select Use Case */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h4 className={`text-sm font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
              Select Use Case
            </h4>
            {isLoadingUseCases && (
              <div className="flex items-center gap-2 text-xs text-cyan-500">
                <div className="animate-spin rounded-full h-3 w-3 border-2 border-cyan-500 border-t-transparent"></div>
                <span>Loading personalized use cases...</span>
              </div>
            )}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {isLoadingUseCases ? (
              // Skeleton loaders while loading
              <>
                {[1, 2, 3, 4, 5, 6].map((idx) => (
                  <div
                    key={`skeleton-${idx}`}
                    className={`p-4 rounded-lg border-2 animate-pulse ${
                      isDark
                        ? 'border-gray-700 bg-gray-800/50'
                        : 'border-gray-200 bg-white'
                    }`}
                  >
                    <div className={`h-4 rounded mb-2 ${isDark ? 'bg-gray-700' : 'bg-gray-200'}`} style={{ width: '75%' }}></div>
                    <div className={`h-3 rounded ${isDark ? 'bg-gray-700' : 'bg-gray-200'}`} style={{ width: '90%' }}></div>
                  </div>
                ))}
              </>
            ) : (
              // Actual use cases
              useCases.map((useCase) => (
                <button
                  key={useCase.id}
                  onClick={() => handleUseCaseSelect(useCase.id)}
                  className={`p-4 rounded-lg border-2 text-left transition-all hover:shadow-md ${
                    selectedUseCase === useCase.id
                      ? 'border-cyan-500 bg-cyan-50 dark:bg-cyan-900/20 shadow-lg'
                      : isDark
                      ? 'border-gray-700 bg-gray-800/50 hover:border-cyan-500/50'
                      : 'border-gray-200 bg-white hover:border-cyan-300'
                  }`}
                >
                  <div className="flex items-start gap-2 mb-2">
                    {selectedUseCase === useCase.id && (
                      <svg className="w-5 h-5 text-cyan-500 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                      </svg>
                    )}
                    <p className={`text-sm font-semibold ${isDark ? 'text-white' : 'text-gray-900'} ${selectedUseCase === useCase.id ? 'text-cyan-600 dark:text-cyan-400' : ''}`}>
                      {useCase.title}
                    </p>
                  </div>
                  <p className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-600'} ${selectedUseCase === useCase.id ? 'ml-7' : ''}`}>
                    {useCase.subtitle}
                  </p>
                </button>
              ))
            )}
          </div>
        </div>

        {/* Custom Use Case */}
        <div>
          <h4 className={`text-sm font-semibold mb-3 ${isDark ? 'text-white' : 'text-gray-900'}`}>
            Or Add Custom Use Case
          </h4>
          <textarea
            value={customUseCase}
            onChange={(e) => {
              setCustomUseCase(e.target.value);
              if (e.target.value) setSelectedUseCase('');
            }}
            placeholder="Describe your specific use case or requirements......"
            rows={3}
            className={`w-full px-4 py-3 rounded-lg text-sm resize-none ${
              isDark
                ? 'bg-gray-800 border-gray-700 text-white placeholder-gray-500'
                : 'bg-white border-gray-300 text-gray-900 placeholder-gray-400'
            } border focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-500`}
          />
        </div>

        {/* Product Selection */}
        <div className={`${isDark ? 'bg-gray-800/50 border-gray-700' : 'bg-gray-50 border-gray-200'} rounded-xl border p-6`}>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <svg className="w-5 h-5 text-cyan-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
              </svg>
              <h4 className={`text-sm font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                Select Products for Analysis
              </h4>
            </div>
            {selectedProducts.length > 0 && (
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-cyan-500 text-white">
                {selectedProducts.length} Selected
              </span>
            )}
          </div>

          {/* Search Bar */}
          <div className="relative mb-4">
            <svg className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search products by name or category..."
              className={`w-full pl-10 pr-4 py-2.5 rounded-lg text-sm ${
                isDark
                  ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400'
                  : 'bg-white border-gray-300 text-gray-900 placeholder-gray-500'
              } border focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-500`}
            />
          </div>

          {/* Product List */}
          <div className="space-y-3">
            {isLoadingProducts ? (
              // Loading skeleton
              <>
                {[1, 2, 3, 4, 5].map((idx) => (
                  <div
                    key={`skeleton-${idx}`}
                    className={`flex items-center gap-4 p-3 rounded-lg animate-pulse ${
                      isDark ? 'bg-gray-700/50' : 'bg-gray-100'
                    }`}
                  >
                    <div className={`w-4 h-4 rounded ${isDark ? 'bg-gray-600' : 'bg-gray-300'}`}></div>
                    <div className={`w-12 h-12 rounded-lg ${isDark ? 'bg-gray-600' : 'bg-gray-300'}`}></div>
                    <div className="flex-1 space-y-2">
                      <div className={`h-4 rounded ${isDark ? 'bg-gray-600' : 'bg-gray-300'}`} style={{ width: '70%' }}></div>
                      <div className={`h-3 rounded ${isDark ? 'bg-gray-600' : 'bg-gray-300'}`} style={{ width: '50%' }}></div>
                    </div>
                  </div>
                ))}
              </>
            ) : filteredProducts.length === 0 ? (
              <div className="text-center py-8">
                <svg className="w-12 h-12 mx-auto mb-3 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
                </svg>
                <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                  {searchQuery ? 'No products found matching your search' : 'No products available'}
                </p>
              </div>
            ) : (
              displayedProducts.map((product) => {
                const productId = product.product_id || product.id;
                return (
                  <div
                    key={productId}
                    className={`flex items-center gap-4 p-3 rounded-lg cursor-pointer transition-colors ${
                      selectedProducts.includes(productId)
                        ? 'bg-cyan-50 dark:bg-cyan-900/20 border-2 border-cyan-500'
                        : isDark
                        ? 'bg-gray-700/50 border-2 border-transparent hover:bg-gray-700'
                        : 'bg-white border-2 border-transparent hover:bg-gray-50'
                    }`}
                    onClick={() => handleProductToggle(productId)}
                  >
                    <input
                      type="checkbox"
                      checked={selectedProducts.includes(productId)}
                      onChange={() => handleProductToggle(productId)}
                      className="w-4 h-4 text-cyan-500 border-gray-300 rounded focus:ring-cyan-500"
                      onClick={(e) => e.stopPropagation()}
                    />
                    {/* Product Logo with Fallback Icon */}
                    <div className="w-12 h-12 rounded-lg flex items-center justify-center flex-shrink-0 relative">
                      {product.logo ? (
                        <>
                          <img 
                            src={product.logo} 
                            alt={product.name}
                            className="w-full h-full object-contain"
                            onError={(e) => {
                              e.target.style.display = 'none';
                              e.target.nextSibling.style.display = 'flex';
                            }}
                          />
                          <div className={`w-full h-full rounded-lg hidden items-center justify-center ${isDark ? 'bg-gray-600' : 'bg-gray-200'}`}>
                            <svg className="w-6 h-6 text-cyan-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                            </svg>
                          </div>
                        </>
                      ) : (
                        <div className={`w-full h-full rounded-lg flex items-center justify-center ${isDark ? 'bg-gray-600' : 'bg-gray-200'}`}>
                          <svg className="w-6 h-6 text-cyan-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                          </svg>
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className={`text-sm font-semibold truncate ${isDark ? 'text-white' : 'text-gray-900'}`}>
                        {product.name}
                      </p>
                      <p className={`text-xs truncate ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                        {product.vendor || product.category || 'Security Solution'}
                      </p>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Load More / Show Less Buttons */}
          {!isLoadingProducts && filteredProducts.length > 0 && (
            <div className={`flex items-center justify-between mt-4 pt-4 border-t ${isDark ? 'border-gray-700' : 'border-gray-200'}`}>
              <p className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                Showing {displayedProducts.length} of {filteredProducts.length} products
                {selectedProducts.length > 0 && ` • ${selectedProducts.length} selected`}
              </p>
              <div className="flex gap-2">
                {displayedProductsCount > 3 && (
                  <button
                    onClick={handleShowLess}
                    className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
                      isDark
                        ? 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                        : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                    }`}
                  >
                    Show Less
                  </button>
                )}
                {hasMoreProducts && (
                  <button
                    onClick={handleLoadMore}
                    className="px-4 py-2 bg-cyan-500 hover:bg-cyan-600 text-white text-sm font-medium rounded-lg transition-colors flex items-center gap-2"
                  >
                    Load More
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Generate Button */}
        <button
          onClick={handleGenerateRecommendations}
          disabled={isLoading || (!selectedUseCase && !customUseCase) || selectedProducts.length === 0}
          className="w-full bg-cyan-500 hover:bg-cyan-600 disabled:bg-gray-400 disabled:cursor-not-allowed text-white font-semibold py-3.5 px-6 rounded-lg transition-colors flex items-center justify-center gap-2"
        >
          {isLoading ? (
            <>
              <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent"></div>
              Generating...
            </>
          ) : (
            <>
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
              Generate Recommendations
            </>
          )}
        </button>
      </div>
    );
  };

  // Render Recommendations Tab
  const renderRecommendationsTab = () => {
    // Use recommendedProducts if available, otherwise fall back to aiResponseData
    const products = recommendedProducts.length > 0 
      ? recommendedProducts 
      : aiResponseData?.display_information?.product_object?.products || [];

    if (products.length === 0 && !aiResponseData) {
      return (
        <div className="text-center py-16 px-6">
          <svg className="w-16 h-16 mx-auto mb-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
          </svg>
          <h3 className={`text-lg font-bold mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
            No Recommendations Yet
          </h3>
          <p className={`text-sm mb-6 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
            Complete the assessment and generate recommendations to see results here
          </p>

          {/* Getting Started Guide */}
          <div className={`max-w-2xl mx-auto mt-8 p-6 rounded-xl border text-left ${isDark ? 'bg-gray-800/50 border-gray-700' : 'bg-blue-50 border-blue-200'}`}>
            <div className="flex items-start gap-3">
              <svg className="w-6 h-6 text-blue-500 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
              </svg>
              <div>
                <h4 className={`text-sm font-semibold mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                  How to use Solution Optimizer:
                </h4>
                <ol className={`text-xs space-y-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                  <li className="flex items-start gap-2">
                    <span className="text-blue-500 font-bold">1.</span>
                    <span>Select a use case that matches your security needs</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-blue-500 font-bold">2.</span>
                    <span>Search and select 2-5 products you want to analyze</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-blue-500 font-bold">3.</span>
                    <span>Click "Generate Recommendations" to get AI-powered insights</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-blue-500 font-bold">4.</span>
                    <span>Review detailed analysis, match scores, and implementation tips</span>
                  </li>
                </ol>
              </div>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center gap-3 mb-6">
          <svg className="w-6 h-6 text-cyan-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
          </svg>
          <div>
            <h3 className={`text-lg font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>
              Recommended Solutions
            </h3>
            <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
              Based on your use case analysis and assessment criteria
            </p>
          </div>
        </div>

        {/* Recommendation Cards - Neo4j Products */}
        <div className="space-y-4">
          {products.slice(0, 5).map((product, idx) => (
            <div key={product.product_id || idx} className={`${isDark ? 'bg-gray-800/50 border-gray-700' : 'bg-white border-gray-200'} rounded-xl border p-6`}>
              <div className="flex items-start justify-between mb-4">
                {/* Logo and Info */}
                <div className="flex items-center gap-4 flex-1">
                  {/* Product Logo with Fallback */}
                  <div className="w-16 h-16 rounded-xl flex items-center justify-center flex-shrink-0 relative">
                    {product.logo ? (
                      <>
                        <img 
                          src={product.logo} 
                          alt={product.name}
                          className="w-full h-full object-contain"
                          onError={(e) => {
                            e.target.style.display = 'none';
                            e.target.nextSibling.style.display = 'flex';
                          }}
                        />
                        <div className={`w-full h-full rounded-xl hidden items-center justify-center ${isDark ? 'bg-gray-700' : 'bg-gray-200'}`}>
                          <svg className="w-8 h-8 text-cyan-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                          </svg>
                        </div>
                      </>
                    ) : (
                      <div className={`w-full h-full rounded-xl flex items-center justify-center ${isDark ? 'bg-gray-700' : 'bg-gray-200'}`}>
                        <svg className="w-8 h-8 text-cyan-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                        </svg>
                      </div>
                    )}
                  </div>
                  <div className="flex-1">
                    <h4 className={`text-lg font-bold mb-1 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                      {product.name}
                    </h4>
                    <p className={`text-sm mb-2 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                      {product.vendor || product.category || 'Security Solution'}
                    </p>
                    <span className="text-2xl font-bold text-cyan-500">
                      {product.matchScore || `${95 - idx}%`} Match
                    </span>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-3">
                  <button 
                    onClick={() => handleViewDetails(product)}
                    className={`px-4 py-2 rounded-lg text-sm font-medium border-2 transition-colors ${
                      isDark
                        ? 'border-gray-600 text-gray-300 hover:bg-gray-700'
                        : 'border-gray-300 text-gray-700 hover:bg-gray-50'
                    }`}
                  >
                    Details
                  </button>
                  <button 
                    onClick={() => handleSelectProduct(product)}
                    disabled={isProductSelected(product)}
                    className={`px-4 py-2 text-sm font-semibold rounded-lg transition-colors ${
                      isProductSelected(product)
                        ? 'bg-green-500 text-white cursor-not-allowed'
                        : 'bg-cyan-500 hover:bg-cyan-600 text-white'
                    }`}
                  >
                    {isProductSelected(product) ? '✓ In Cart' : 'Select Product'}
                  </button>
                </div>
              </div>

              {/* Short Description */}
              {product.short_description && (
                <div className="mb-4">
                  <p className={`text-sm ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                    {product.short_description}
                  </p>
                </div>
              )}

              {/* Why Recommended from decision_rationale */}
              {product.decision_rationale && (
                <div className={`mb-4 p-3 rounded-lg border ${isDark ? 'bg-cyan-900/20 border-cyan-500/30' : 'bg-cyan-50 border-cyan-200'}`}>
                  <p className={`text-sm ${isDark ? 'text-cyan-300' : 'text-cyan-700'} font-medium`}>
                    <span className="font-semibold">Why recommended:</span> {product.decision_rationale}
                  </p>
                </div>
              )}

              {/* Grid: Compliance, Platforms, Use Cases, Key Features */}
              <div className="grid grid-cols-2 gap-4">
                {/* Compliance */}
                {product.compliance_support && product.compliance_support.length > 0 && (
                  <div>
                    <p className={`text-xs font-semibold mb-2 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                      Compliance:
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {product.compliance_support.slice(0, 3).map((badge, i) => (
                        <span key={i} className={`px-2.5 py-1 rounded-md text-xs font-medium ${isDark ? 'bg-gray-700 text-gray-300 border border-gray-600' : 'bg-gray-100 text-gray-700 border border-gray-300'}`}>
                          {badge}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Supported Platforms */}
                {product.supported_platforms && product.supported_platforms.length > 0 && (
                  <div>
                    <p className={`text-xs font-semibold mb-2 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                      Platforms:
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {product.supported_platforms.slice(0, 3).map((platform, i) => (
                        <span key={i} className={`px-2.5 py-1 rounded-md text-xs font-medium ${isDark ? 'bg-gray-700 text-gray-300 border border-gray-600' : 'bg-gray-100 text-gray-700 border border-gray-300'}`}>
                          {platform}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Use Cases */}
                {product.use_cases && product.use_cases.length > 0 && (
                  <div>
                    <p className={`text-xs font-semibold mb-2 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                      Use Cases:
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {product.use_cases.slice(0, 2).map((useCase, i) => (
                        <span key={i} className={`px-2.5 py-1 rounded-md text-xs font-medium ${isDark ? 'bg-gray-700 text-gray-300 border border-gray-600' : 'bg-gray-100 text-gray-700 border border-gray-300'}`}>
                          {useCase}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Key Features */}
                {product.key_features && product.key_features.length > 0 && (
                  <div>
                    <p className={`text-xs font-semibold mb-2 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                      Key Features:
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {product.key_features.slice(0, 2).map((feature, i) => (
                        <span key={i} className={`px-2.5 py-1 rounded-md text-xs font-medium ${isDark ? 'bg-gray-700 text-gray-300 border border-gray-600' : 'bg-gray-100 text-gray-700 border border-gray-300'}`}>
                          {feature}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div className="relative pb-24">
      {activeSubTab === 'assessment' && renderAssessmentTab()}
      {activeSubTab === 'recommendations' && renderRecommendationsTab()}


      {/* Product Details Dialog */}
      <ProductDetailsDialog
        isOpen={isDialogOpen}
        onClose={() => setIsDialogOpen(false)}
        product={selectedProduct}
        aiResponseData={aiResponseData}
        onSelectProduct={() => {
          if (selectedProduct) {
            handleSelectProduct(selectedProduct);
          }
        }}
      />

    </div>
  );
};

export default SolutionOptimizer;
