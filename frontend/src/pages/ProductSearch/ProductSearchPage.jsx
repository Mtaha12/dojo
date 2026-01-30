import React, { useState, useEffect } from 'react';
import { useTheme } from '../../contexts/ThemeContext';
import { useAuthStore } from '../../store/authStore';
import DashboardLayout from '../../components/Dashboard/DashboardLayout';
import ProductDiscoveryMap from '../../components/ProductSearch/ProductDiscoveryMap';
import ProductSearchAssistant from '../../components/ProductSearch/ProductSearchAssistant';
import SolutionOptimizer from '../../components/ProductSearch/SolutionOptimizer';
import SelectedProductsStack from '../../components/ProductSearch/SelectedProductsStack';
import ConfigureProductEnvironmentDialog from '../../components/ProductSearch/ConfigureProductEnvironmentDialog';
import { showSuccess } from '../../utils/toast';

const ProductSearchPage = () => {
  const { isDark } = useTheme();
  const { user, profile } = useAuthStore();
  const [activeMainTab, setActiveMainTab] = useState('discovery');
  const [activeSubTab, setActiveSubTab] = useState('conversations');
  const [aiResponse, setAiResponse] = useState(null);
  const [hasAiResponse, setHasAiResponse] = useState(false);
  const [optimizerAiResponse, setOptimizerAiResponse] = useState(null);
  const [hasOptimizerResponse, setHasOptimizerResponse] = useState(false);
  // Product Cart - Stored in localStorage for persistence across tabs and sessions
  const [selectedProducts, setSelectedProducts] = useState(() => {
    try {
      const stored = localStorage.getItem('samurai_product_cart');
      return stored ? JSON.parse(stored) : [];
    } catch (error) {
      console.error('Error loading cart from localStorage:', error);
      return [];
    }
  });

  // Sync selectedProducts to localStorage whenever it changes
  useEffect(() => {
    try {
      localStorage.setItem('samurai_product_cart', JSON.stringify(selectedProducts));
      console.log('🛒 Cart updated:', selectedProducts.length, 'products');
    } catch (error) {
      console.error('Error saving cart to localStorage:', error);
    }
  }, [selectedProducts]);
  const [isConfigureDialogOpen, setIsConfigureDialogOpen] = useState(false);

  // Get user profile data - Check all possible field names (SAME AS SETTINGS PAGE)
  // User.company (from backend User model)
  const companyName = user?.company?.name || profile?.companyName || null;
  const companyDomain = user?.company?.domain || user?.email?.split('@')[1] || null;
  const companySize = user?.company?.size || profile?.organizationSize || null;
  
  // Profile fields (from backend UserProfile model)
  // Priority: profile.jobTitle > user.professionalProfile.role > null
  const industry = profile?.industry || user?.company?.industry || user?.industryProfile?.industry || null;
  const region = profile?.region || user?.industryProfile?.region || null;
  const jobTitle = profile?.jobTitle || user?.professionalProfile?.role || null;
  
  // Arrays - check both possible field names
  const complianceReqs = profile?.selectedStandards || profile?.complianceRequirements || [];
  const focusAreas = profile?.selectedAreasOfFocus || [];
  
  // Debug logging
  console.log('🔍 ProductSearchPage - User Context:', {
    'user.professionalProfile.role': user?.professionalProfile?.role,
    'profile.jobTitle': profile?.jobTitle,
    'final jobTitle': jobTitle,
    'industry': industry,
    'region': region,
    'companyName': companyName
  });

  // Handle AI response from ProductSearchAssistant
  const handleAiResponse = (response) => {
    setAiResponse(response);
    setHasAiResponse(true);
  };

  // Handle AI response from SolutionOptimizer
  const handleOptimizerResponse = (response) => {
    setOptimizerAiResponse(response);
    if (response) {
      setHasOptimizerResponse(true);
      setActiveSubTab('recommendations');
    }
  };

  // Handle product selection - Multi-select cart (like shopping cart)
  const handleProductSelect = (product) => {
    // Normalize product data
    const normalizedProduct = {
      ...product,
      product_id: product.product_id || product.id,
      id: product.id || product.product_id
    };

    // Check if product already in cart
    const isAlreadySelected = selectedProducts.some(p => 
      (p.product_id && p.product_id === normalizedProduct.product_id) ||
      (p.id && p.id === normalizedProduct.id) ||
      p.name === normalizedProduct.name
    );

    if (isAlreadySelected) {
      showSuccess(`${normalizedProduct.name} is already in your cart`);
      return;
    }

    // Add to cart (multi-select)
    setSelectedProducts(prev => [...prev, normalizedProduct]);
    showSuccess(`${normalizedProduct.name} added to cart`);
  };

  // Handle product removal from cart
  const handleProductRemove = (product) => {
    setSelectedProducts(selectedProducts.filter(
      p => p.product_id !== product.product_id && p.name !== product.name
    ));
    showSuccess(`${product.name} removed from cart`);
  };

  // Handle reset cart
  const handleResetCart = () => {
    setSelectedProducts([]);
    showSuccess('Cart cleared');
  };

  // Handle submit for configuration
  const handleSubmitForDeployment = () => {
    if (selectedProducts.length === 0) {
      showSuccess('Please select at least one product first');
      return;
    }
    
    console.log('🚀 Opening configuration dialog:', selectedProducts.length, 'products');
    setIsConfigureDialogOpen(true);
  };

  // Handle configuration success
  const handleConfigurationSuccess = (configurationData) => {
    console.log('✅ Lab configuration completed successfully:', configurationData);
    
    // Clear everything after successful configuration
    setIsConfigureDialogOpen(false);
    setSelectedProducts([]);
    showSuccess(`${selectedProducts.length} product${selectedProducts.length > 1 ? 's' : ''} configured and deployed successfully!`);
  };

  return (
    <DashboardLayout>
      <div className="h-full overflow-auto">
      

        {/* Organization Context */}
        <div className={`${isDark ? 'bg-gray-800/50 border-gray-700' : 'bg-white border-gray-200'} px-8 py-6 border-b`}>
          <div className="flex items-center gap-8">
            {/* Organization Icon and Name */}
            <div className="flex items-center gap-4">
              <div className="w-20 h-20 bg-gradient-to-br from-cyan-400 to-cyan-600 rounded-2xl flex items-center justify-center flex-shrink-0">
                <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                </svg>
              </div>
              <div>
                <p className={`text-sm font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                  {companyName || 'Organization'}
                </p>
                <p className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                  {companyDomain || 'Context'}
                </p>
              </div>
            </div>

            {/* Divider */}
            <div className={`h-20 w-px ${isDark ? 'bg-gray-700' : 'bg-gray-200'} flex-shrink-0`}></div>

            {/* Professional Profile */}
            <div className="flex-1 min-w-[200px]">
              <h3 className={`text-sm font-bold mb-3 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>Professional Profile</h3>
              <div className="space-y-2">
                <div>
                  <span className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>Industry: </span>
                  <span className={`text-xs font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                    {industry || <span className={`${isDark ? 'text-gray-600' : 'text-gray-400'}`}>null</span>}
                  </span>
                </div>
                <div>
                  <span className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>Region: </span>
                  <span className={`text-xs font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                    {region || <span className={`${isDark ? 'text-gray-600' : 'text-gray-400'}`}>null</span>}
                  </span>
                </div>
                <div>
                  <span className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>Role: </span>
                  <span className={`text-xs font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                    {jobTitle || <span className={`${isDark ? 'text-gray-600' : 'text-gray-400'}`}>null</span>}
                  </span>
                </div>
              </div>
            </div>

            {/* Divider */}
            <div className={`h-20 w-px ${isDark ? 'bg-gray-700' : 'bg-gray-200'} flex-shrink-0`}></div>

            {/* Compliance Requirements */}
            <div className="flex-1 min-w-[250px]">
              <h3 className={`text-sm font-bold mb-3 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>Compliance Requirements</h3>
              <div className="flex flex-wrap gap-2">
                {complianceReqs.length > 0 ? (
                  complianceReqs.map((req) => (
                    <span key={req} className={`px-3 py-1 rounded-md text-xs font-medium ${isDark ? 'bg-gray-700 text-gray-300 border border-gray-600' : 'bg-gray-100 text-gray-700 border border-gray-300'}`}>
                      {req}
                    </span>
                  ))
                ) : (
                  <span className={`text-xs ${isDark ? 'text-gray-600' : 'text-gray-400'}`}>null</span>
                )}
              </div>
            </div>

            {/* Divider */}
            <div className={`h-20 w-px ${isDark ? 'bg-gray-700' : 'bg-gray-200'} flex-shrink-0`}></div>

            {/* Focus Area - Display all items with max 5 per column */}
            <div className="flex-1 min-w-[250px]">
              <h3 className={`text-sm font-bold mb-3 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>Focus Area</h3>
              {focusAreas.length > 0 ? (
                <div className="grid gap-x-6 gap-y-1.5" style={{ gridTemplateRows: 'repeat(5, minmax(0, 1fr))', gridAutoFlow: 'column', gridAutoColumns: 'max-content' }}>
                  {focusAreas.map((area, idx) => {
                    // Assign different colors based on index
                    const colors = ['red', 'blue', 'gray', 'green', 'purple', 'orange', 'cyan', 'pink', 'yellow', 'indigo', 'teal', 'lime'];
                    const color = colors[idx % colors.length];
                    return (
                      <div key={area} className="flex items-center gap-2">
                        <span className={`w-2 h-2 rounded-full bg-${color}-500 flex-shrink-0`}></span>
                        <span className={`text-xs ${isDark ? 'text-gray-300' : 'text-gray-700'} whitespace-nowrap`}>{area}</span>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <span className={`text-xs ${isDark ? 'text-gray-600' : 'text-gray-400'}`}>null</span>
              )}
            </div>
          </div>
        </div>

        {/* Main Tabs */}
        <div className={`${isDark ? 'bg-gray-800/50' : 'bg-white'} px-8 py-4`}>
          <div className="flex items-center">
            <button
              onClick={() => {
                setActiveMainTab('discovery');
                setActiveSubTab('map');
              }}
              className={`flex-1 flex items-center justify-center gap-2 text-sm font-medium pb-3 border-b-2 transition-colors focus:outline-none ${
                activeMainTab === 'discovery'
                  ? 'text-cyan-500 border-cyan-500'
                  : `${isDark ? 'text-gray-400 hover:text-gray-300' : 'text-gray-500 hover:text-gray-700'} border-transparent`
              }`}
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <circle cx="12" cy="12" r="10" strokeWidth="2" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 2v4m0 12v4M2 12h4m12 0h4" />
                <circle cx="12" cy="12" r="3" fill="currentColor" />
              </svg>
              Product Discovery
            </button>

            <button
              onClick={() => {
                setActiveMainTab('search');
                setActiveSubTab('conversations');
              }}
              className={`flex-1 flex items-center justify-center gap-2 text-sm font-medium pb-3 border-b-2 transition-colors focus:outline-none ${
                activeMainTab === 'search'
                  ? 'text-cyan-500 border-cyan-500'
                  : `${isDark ? 'text-gray-400 hover:text-gray-300' : 'text-gray-500 hover:text-gray-700'} border-transparent`
              }`}
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              Product Search
            </button>

            <button
              onClick={() => {
                setActiveMainTab('optimizer');
                setActiveSubTab('assessment');
              }}
              className={`flex-1 flex items-center justify-center gap-2 text-sm font-medium pb-3 border-b-2 transition-colors focus:outline-none ${
                activeMainTab === 'optimizer'
                  ? 'text-cyan-500 border-cyan-500'
                  : `${isDark ? 'text-gray-400 hover:text-gray-300' : 'text-gray-500 hover:text-gray-700'} border-transparent`
              }`}
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
              </svg>
              Solution Optimizer
            </button>
          </div>
        </div>

        {/* Sub Tabs */}
        {activeMainTab === 'discovery' && (
          <div className={`${isDark ? 'bg-gray-900/50' : 'bg-gray-50'} px-8 py-3`}>
            <div className="flex items-center gap-12">
              <button
                onClick={() => setActiveSubTab('map')}
                className={`flex items-center gap-2 text-xs font-medium pb-2 border-b-2 transition-colors focus:outline-none ${
                  activeSubTab === 'map'
                    ? 'text-gray-700 dark:text-gray-300 border-gray-700 dark:border-gray-300'
                    : `${isDark ? 'text-gray-500' : 'text-gray-400'} border-transparent`
                }`}
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <circle cx="12" cy="12" r="10" strokeWidth="2" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 2v4m0 12v4M2 12h4m12 0h4" />
                  <circle cx="12" cy="12" r="2" fill="currentColor" />
                </svg>
                Product Discovery Map
              </button>
            </div>
          </div>
        )}
        
        {activeMainTab === 'search' && (
          <div className={`${isDark ? 'bg-gray-900/50' : 'bg-gray-50'} px-8 py-4`}>
            <div className="flex items-center">
              <button
                onClick={() => setActiveSubTab('conversations')}
                className={`flex-1 flex items-center justify-center gap-2 text-sm font-medium pb-3 border-b-2 transition-colors focus:outline-none ${
                  activeSubTab === 'conversations'
                    ? 'text-cyan-500 border-cyan-500'
                    : `${isDark ? 'text-gray-400 hover:text-gray-300' : 'text-gray-500 hover:text-gray-700'} border-transparent`
                }`}
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                </svg>
                Conversations
              </button>

              <button
                onClick={() => hasAiResponse && setActiveSubTab('topSolutions')}
                disabled={!hasAiResponse}
                className={`flex-1 flex items-center justify-center gap-2 text-sm font-medium pb-3 border-b-2 transition-colors focus:outline-none ${
                  !hasAiResponse 
                    ? 'text-gray-300 dark:text-gray-600 border-transparent cursor-not-allowed opacity-50'
                    : activeSubTab === 'topSolutions'
                      ? 'text-cyan-500 border-cyan-500'
                      : `${isDark ? 'text-gray-400 hover:text-gray-300' : 'text-gray-500 hover:text-gray-700'} border-transparent cursor-pointer`
                }`}
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <circle cx="12" cy="12" r="10" strokeWidth="2" />
                  <circle cx="12" cy="12" r="6" strokeWidth="2" />
                  <circle cx="12" cy="12" r="2" fill="currentColor" />
                </svg>
                Top Solutions
              </button>

              <button
                onClick={() => hasAiResponse && setActiveSubTab('fullComparison')}
                disabled={!hasAiResponse}
                className={`flex-1 flex items-center justify-center gap-2 text-sm font-medium pb-3 border-b-2 transition-colors focus:outline-none ${
                  !hasAiResponse 
                    ? 'text-gray-300 dark:text-gray-600 border-transparent cursor-not-allowed opacity-50'
                    : activeSubTab === 'fullComparison'
                      ? 'text-cyan-500 border-cyan-500'
                      : `${isDark ? 'text-gray-400 hover:text-gray-300' : 'text-gray-500 hover:text-gray-700'} border-transparent cursor-pointer`
                }`}
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                </svg>
                Full Comparison
              </button>
            </div>
          </div>
        )}

        {activeMainTab === 'optimizer' && (
          <div className={`${isDark ? 'bg-gray-900/50' : 'bg-gray-50'} px-8 py-4`}>
            <div className="flex items-center">
              <button
                onClick={() => setActiveSubTab('assessment')}
                className={`flex-1 flex items-center justify-center gap-2 text-sm font-medium pb-3 border-b-2 transition-colors focus:outline-none ${
                  activeSubTab === 'assessment'
                    ? 'text-cyan-500 border-cyan-500'
                    : `${isDark ? 'text-gray-400 hover:text-gray-300' : 'text-gray-500 hover:text-gray-700'} border-transparent`
                }`}
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
                </svg>
                Assessment
              </button>

              <button
                onClick={() => hasOptimizerResponse && setActiveSubTab('recommendations')}
                disabled={!hasOptimizerResponse}
                className={`flex-1 flex items-center justify-center gap-2 text-sm font-medium pb-3 border-b-2 transition-colors focus:outline-none ${
                  !hasOptimizerResponse 
                    ? 'text-gray-300 dark:text-gray-600 border-transparent cursor-not-allowed opacity-50'
                    : activeSubTab === 'recommendations'
                      ? 'text-cyan-500 border-cyan-500'
                      : `${isDark ? 'text-gray-400 hover:text-gray-300' : 'text-gray-500 hover:text-gray-700'} border-transparent cursor-pointer`
                }`}
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
                </svg>
                Recommendations
              </button>
            </div>
          </div>
        )}

        {/* Content Area */}
        <div className="p-8">
          {activeMainTab === 'discovery' && (
            <ProductDiscoveryMap
              userProfile={{
                industry: industry || 'General',
                jobTitle: jobTitle || 'Professional',
                region: region || 'Global',
                complianceReqs: complianceReqs.length > 0 ? complianceReqs : ['General Compliance'],
                focusAreas: focusAreas.length > 0 ? focusAreas : ['Security']
              }}
              onProductSelect={handleProductSelect}
              selectedProducts={selectedProducts}
            />
          )}
          {activeMainTab === 'search' && (
            <ProductSearchAssistant 
              activeSubTab={activeSubTab}
              setActiveSubTab={setActiveSubTab}
              onAiResponse={handleAiResponse}
              aiResponseData={aiResponse}
              onProductSelect={handleProductSelect}
              selectedProducts={selectedProducts}
              userProfile={{
                // User info
                name: user?.name,
                email: user?.email,
                jobTitle: jobTitle || 'Professional',
                
                // Company info
                companyName: companyName || 'Organization',
                companyDomain: companyDomain,
                companySize: companySize || 'Medium',
                
                // Profile preferences
                industry: industry || 'General',
                region: region || 'Global',
                complianceReqs: complianceReqs.length > 0 ? complianceReqs : ['General Compliance'],
                focusAreas: focusAreas.length > 0 ? focusAreas : ['Security'],
                
                // Additional context
                organizationSize: companySize || 'Medium'
              }}
            />
          )}
          {activeMainTab === 'optimizer' && (
            <SolutionOptimizer
              activeSubTab={activeSubTab}
              onAiResponse={handleOptimizerResponse}
              aiResponseData={optimizerAiResponse}
              onProductSelect={handleProductSelect}
              selectedProducts={selectedProducts}
              userProfile={{
                industry: industry || 'General',
                jobTitle: jobTitle || 'Professional',
                region: region || 'Global',
                complianceReqs: complianceReqs.length > 0 ? complianceReqs : ['General Compliance'],
                focusAreas: focusAreas.length > 0 ? focusAreas : ['Security']
              }}
            />
          )}
        </div>

        {/* Selected Products Stack - Fixed Bottom */}
        <SelectedProductsStack
          selectedProducts={selectedProducts}
          onRemove={handleProductRemove}
          onSubmit={handleSubmitForDeployment}
          onReset={handleResetCart}
        />

        {/* Configure Product Environment Dialog */}
        <ConfigureProductEnvironmentDialog
          isOpen={isConfigureDialogOpen}
          onClose={() => setIsConfigureDialogOpen(false)}
          selectedProducts={selectedProducts}
          userProfile={{
            user: user,
            profile: profile,
            companyName: companyName,
            companyDomain: companyDomain,
            companySize: companySize
          }}
          onSuccess={handleConfigurationSuccess}
        />
      </div>
    </DashboardLayout>
  );
};

export default ProductSearchPage;
