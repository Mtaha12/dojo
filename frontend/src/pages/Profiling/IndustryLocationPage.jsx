import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';

const IndustryLocationPage = () => {
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuthStore();
  
  const [selectedAreas, setSelectedAreas] = useState([]);
  const [areasOfFocus, setAreasOfFocus] = useState(null);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);

  // Authentication check
  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/signin', { replace: true });
      return;
    }
  }, [isAuthenticated, navigate]);

  // Load AI-powered areas of focus and restore saved data
  useEffect(() => {
    if (user?.email && isAuthenticated) {
      fetchAreasOfFocus();
    }
    
    // Load saved data if user navigates back to this step
    const savedData = localStorage.getItem('profiling_step2_data');
    if (savedData) {
      try {
        const parsedData = JSON.parse(savedData);
        setSelectedAreas(parsedData.selectedAreas || []);
        if (parsedData.areasOfFocus) {
          setAreasOfFocus(parsedData.areasOfFocus);
        }
        console.log('Restored Industry Location data:', parsedData);
      } catch (error) {
        console.error('Error loading saved step 2 data:', error);
      }
    }
  }, [user?.email, isAuthenticated]);

  const fetchAreasOfFocus = async () => {
    try {
      setLoadingSuggestions(true);
      
      // Get user profile from localStorage or auth store
      const userProfile = JSON.parse(localStorage.getItem('userProfile') || '{}');
      const companyData = JSON.parse(localStorage.getItem('companyData') || '{}');
      
      const response = await fetch('/api/profiling/areas-of-focus', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({
          userProfile: {
            ...userProfile,
            email: user.email,
            jobTitle: userProfile.jobTitle || 'Security Professional'
          },
          companyData
        })
      });
      
      const data = await response.json();
      
      if (data.status === 'success' && data.data) {
        setAreasOfFocus(data.data);
        
        // Auto-select recommended items with null checks
        const recommended = [];
        if (data.data?.healthcareSecurityPath?.items) {
          data.data.healthcareSecurityPath.items.forEach(item => {
            if (item.recommended) recommended.push(item.id);
          });
        }
        if (data.data?.businessUtilityFocus?.items) {
          data.data.businessUtilityFocus.items.forEach(item => {
            if (item.recommended) recommended.push(item.id);
          });
        }
        setSelectedAreas(recommended);
      }
    } catch (error) {
      console.error('Error fetching areas of focus:', error);
      // Show error message instead of fallback data
      alert('Failed to load AI recommendations. Please try refreshing the page.');
    } finally {
      setLoadingSuggestions(false);
    }
  };

  const handleAreaToggle = (areaId) => {
    setSelectedAreas(prev => 
      prev.includes(areaId)
        ? prev.filter(id => id !== areaId)
        : [...prev, areaId]
    );
  };

  const validateForm = () => {
    if (selectedAreas.length === 0) {
      return 'Please select at least one area of focus before continuing.';
    }
    return null;
  };

  const handleNext = () => {
    const validationError = validateForm();
    
    if (validationError) {
      alert(validationError);
      return;
    }
    
    // Store data in localStorage for persistence between steps
    const industryLocationData = {
      selectedAreas,
      areasOfFocus,
      timestamp: new Date().toISOString()
    };
    
    localStorage.setItem('profiling_step2_data', JSON.stringify(industryLocationData));
    console.log('Industry Location Data saved:', industryLocationData);
    
    navigate('/profiling/security-context');
  };

  const handlePrevious = () => {
    navigate('/profiling/professional-identity');
  };

  const renderFocusArea = (item, isRecommended = false) => {
    const isSelected = selectedAreas.includes(item.id);
    
    return (
      <div
        key={item.id}
        onClick={() => handleAreaToggle(item.id)}
        className={`relative p-4 rounded-lg border-2 cursor-pointer transition-all duration-200 ${
          isSelected
            ? 'border-[#00D4D4] bg-[#00D4D4]/5'
            : 'border-gray-200 hover:border-[#00D4D4]/50'
        } ${isRecommended ? 'ring-2 ring-[#00D4D4]/20' : ''}`}
      >
        <div className="flex items-start space-x-3">
          <div className="flex-shrink-0 mt-1">
            <div
              className={`w-5 h-5 rounded border-2 flex items-center justify-center transition-all ${
                isSelected
                  ? 'bg-[#00D4D4] border-[#00D4D4]'
                  : 'border-gray-300'
              }`}
            >
              {isSelected && (
                <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                </svg>
              )}
            </div>
          </div>
          <div className="flex-1">
            <h3 className="font-medium text-gray-900 mb-1">{item.name}</h3>
            <p className="text-sm text-gray-600">{item.description}</p>
          </div>
          {isRecommended && (
            <div className="flex-shrink-0">
              <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-[#00D4D4] text-white">
                AI Suggested
              </span>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-white relative overflow-hidden">
      {/* Animated Background - Same as first step */}
      <div className="absolute inset-0 overflow-hidden">
        {/* Geometric Background Pattern */}
        <div className="absolute inset-0 opacity-[0.03]">
          <svg className="absolute inset-0 w-full h-full" viewBox="0 0 1200 800" preserveAspectRatio="xMidYMid slice">
            <defs>
              <pattern id="geometric-pattern" x="0" y="0" width="100" height="100" patternUnits="userSpaceOnUse">
                <path d="M0,50 L50,0 L100,50 L50,100 Z" fill="none" stroke="#00D4D4" strokeWidth="1" opacity="0.3">
                  <animateTransform
                    attributeName="transform"
                    type="rotate"
                    values="0 50 50;360 50 50"
                    dur="20s"
                    repeatCount="indefinite"
                  />
                </path>
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#geometric-pattern)" />
          </svg>
        </div>

        {/* Animated Dropping Lines with Circles */}
        <div className="absolute inset-0">
          {[...Array(15)].map((_, i) => (
            <div
              key={i}
              className="absolute animate-float"
              style={{
                left: `${Math.random() * 100}%`,
                animationDelay: `${Math.random() * 5}s`,
                animationDuration: `${3 + Math.random() * 4}s`
              }}
            >
              <div className="w-px bg-gradient-to-b from-[#00D4D4] to-transparent opacity-30" style={{ height: `${100 + Math.random() * 200}px` }}>
                <div className="w-2 h-2 bg-[#00D4D4] rounded-full -ml-0.5 opacity-60 animate-pulse" />
              </div>
            </div>
          ))}
        </div>

        {/* Floating Bubbles */}
        <div className="absolute inset-0">
          {[...Array(10)].map((_, i) => (
            <div
              key={i}
              className="absolute rounded-full bg-[#00D4D4] opacity-10 animate-bubble"
              style={{
                width: `${10 + Math.random() * 20}px`,
                height: `${10 + Math.random() * 20}px`,
                left: `${Math.random() * 100}%`,
                top: `${Math.random() * 100}%`,
                animationDelay: `${Math.random() * 10}s`,
                animationDuration: `${8 + Math.random() * 6}s`
              }}
            />
          ))}
        </div>

        {/* Wavy Pattern at Bottom */}
        <div className="absolute bottom-0 left-0 right-0">
          <svg viewBox="0 0 1200 200" className="w-full h-32">
            <defs>
              <linearGradient id="wave-gradient" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#00D4D4" stopOpacity="0.1"/>
                <stop offset="100%" stopColor="#00D4D4" stopOpacity="0.05"/>
              </linearGradient>
            </defs>
            <path
              d="M0,100 C300,150 600,50 900,100 C1050,125 1150,75 1200,100 L1200,200 L0,200 Z"
              fill="url(#wave-gradient)"
              className="animate-wave"
            />
            <path
              d="M0,120 C300,170 600,70 900,120 C1050,145 1150,95 1200,120 L1200,200 L0,200 Z"
              fill="url(#wave-gradient)"
              className="animate-wave-reverse"
            />
          </svg>
        </div>
      </div>

      {/* Main Content */}
      <div className="relative z-10 min-h-screen flex flex-col">
        {/* Header */}
        <div className="text-center py-8 px-4">
          <div className="flex items-center justify-center mb-6">
            <div className="flex items-center space-x-2">
              <img className="h-10" src="/lighlogo.png" alt="SamurAI Logo" />
            </div>
          </div>
          
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Professional Integrity Platform</h1>
          <p className="text-gray-600 mb-6">Complete your profile to get personalized recommendations</p>
          
          {/* User Email Display */}
          <div className="flex items-center justify-center mb-6">
            <div className="flex items-center space-x-2 bg-white rounded-lg px-4 py-2 shadow-sm border">
              <svg className="w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 12a4 4 0 10-8 0 4 4 0 008 0zm0 0v1.5a2.5 2.5 0 005 0V12a9 9 0 10-9 9m4.5-1.206a8.959 8.959 0 01-4.5 1.207" />
              </svg>
              <span className="text-sm text-gray-600">Signed in as:</span>
              <span className="text-sm font-medium text-[#00D4D4]">{user?.email}</span>
            </div>
          </div>

          {/* Progress Indicator */}
          <div className="flex items-center justify-center mb-8">
            <div className="flex items-center space-x-4">
              <div className="flex items-center">
                <div className="w-8 h-8 bg-gray-200 text-gray-500 rounded-full flex items-center justify-center text-sm font-bold">1</div>
                <span className="ml-2 text-sm text-gray-500">Professional Identity</span>
              </div>
              <div className="w-8 h-px bg-gray-300"></div>
              <div className="flex items-center">
                <div className="w-8 h-8 bg-[#00D4D4] text-white rounded-full flex items-center justify-center text-sm font-bold">2</div>
                <span className="ml-2 text-sm font-medium text-gray-900">Areas of Focus</span>
              </div>
              <div className="w-8 h-px bg-gray-300"></div>
              <div className="flex items-center">
                <div className="w-8 h-8 bg-gray-200 text-gray-500 rounded-full flex items-center justify-center text-sm font-bold">3</div>
                <span className="ml-2 text-sm text-gray-500">Security Context</span>
              </div>
            </div>
          </div>
        </div>

        {/* Form Content */}
        <div className="flex-1 px-6 pb-12">
          <div className="max-w-4xl mx-auto">
            {/* Page Title */}
            <div className="text-center mb-8">
              <h2 className="text-3xl font-bold text-gray-900 mb-4">Areas of Focus</h2>
              <p className="text-lg text-gray-600 mb-2">Select the areas that are most relevant to your organization</p>
            </div>

            {/* Loading State */}
            {loadingSuggestions && (
              <div className="flex flex-col items-center justify-center py-16">
                <div className="w-16 h-16 border-4 border-[#00D4D4] border-t-transparent rounded-full animate-spin mb-4"></div>
                <h3 className="text-xl font-semibold text-gray-900 mb-2">AI is analyzing your organization...</h3>
                <p className="text-gray-600 text-center max-w-md">
                  Our AI is generating personalized security focus recommendations based on your company profile and industry.
                </p>
              </div>
            )}

            {/* AI Recommended Areas */}
            {!loadingSuggestions && areasOfFocus?.healthcareSecurityPath?.items && (
              <div className="mb-8">
                <div className="flex items-center mb-4">
                  <div className="w-6 h-6 bg-[#00D4D4] rounded-full flex items-center justify-center mr-3">
                    <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M11.3 1.046A1 1 0 0112 2v5h4a1 1 0 01.82 1.573l-7 10A1 1 0 018 18v-5H4a1 1 0 01-.82-1.573l7-10a1 1 0 011.12-.38z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <h3 className="text-lg font-semibold text-gray-900">AI Recommended for You</h3>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {areasOfFocus.healthcareSecurityPath.items.filter(item => item.recommended).map((item, index) => (
                    <div key={item.id} className="animate-fade-in" style={{ animationDelay: `${0.1 + index * 0.1}s` }}>
                      {renderFocusArea(item, true)}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Business Utility Areas */}
            {!loadingSuggestions && areasOfFocus?.businessUtilityFocus?.items && (
              <div className="mb-8">
                <div className="flex items-center mb-4">
                  <div className="w-6 h-6 bg-gray-500 rounded-full flex items-center justify-center mr-3">
                    <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M6 6V5a3 3 0 013-3h2a3 3 0 013 3v1h2a2 2 0 012 2v3.57A22.952 22.952 0 0110 13a22.95 22.95 0 01-8-1.43V8a2 2 0 012-2h2zm2-1a1 1 0 011-1h2a1 1 0 011 1v1H8V5zm1 5a1 1 0 011-1h.01a1 1 0 110 2H10a1 1 0 01-1-1z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <h3 className="text-lg font-semibold text-gray-900">Business & Operational Tools</h3>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {areasOfFocus.businessUtilityFocus.items.filter(item => item.recommended).map((item, index) => (
                    <div key={item.id} className="animate-fade-in" style={{ animationDelay: `${0.3 + index * 0.1}s` }}>
                      {renderFocusArea(item, true)}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Additional Areas */}
            {!loadingSuggestions && areasOfFocus && (
              <div className="mb-8">
                <div className="flex items-center mb-4">
                  <div className="w-6 h-6 bg-gray-400 rounded-full flex items-center justify-center mr-3">
                    <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <h3 className="text-lg font-semibold text-gray-900">Additional Areas</h3>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Show non-recommended security focus areas */}
                  {areasOfFocus?.healthcareSecurityPath?.items && areasOfFocus.healthcareSecurityPath.items.filter(item => !item.recommended).map((item, index) => (
                    <div key={item.id} className="animate-fade-in" style={{ animationDelay: `${0.5 + index * 0.1}s` }}>
                      {renderFocusArea(item, false)}
                    </div>
                  ))}
                  {/* Show non-recommended business utility areas */}
                  {areasOfFocus?.businessUtilityFocus?.items && areasOfFocus.businessUtilityFocus.items.filter(item => !item.recommended).map((item, index) => (
                    <div key={item.id} className="animate-fade-in" style={{ animationDelay: `${0.7 + index * 0.1}s` }}>
                      {renderFocusArea(item, false)}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Navigation */}
            <div className="flex justify-between items-center mt-12 pt-8 border-t border-gray-200">
              <button
                onClick={handlePrevious}
                className="flex items-center px-6 py-3 text-gray-600 font-medium rounded-lg hover:bg-gray-100 transition-colors"
              >
                <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7" />
                </svg>
                Previous
              </button>

              {/* Selection Summary */}
              <div className="text-center">
                <div className="text-sm text-gray-600 mb-1">
                  {selectedAreas.length > 0 ? (
                    <span>{selectedAreas.length} area{selectedAreas.length !== 1 ? 's' : ''} selected</span>
                  ) : (
                    <span>Select at least one area to continue</span>
                  )}
                </div>
                <div className="flex space-x-2 justify-center">
                  <div className="w-2 h-2 bg-gray-300 rounded-full"></div>
                  <div className="w-2 h-2 bg-[#00D4D4] rounded-full"></div>
                  <div className="w-2 h-2 bg-gray-300 rounded-full"></div>
                </div>
              </div>
              
              <button
                onClick={handleNext}
                disabled={selectedAreas.length === 0}
                className="flex items-center px-6 py-3 bg-[#00D4D4] text-white font-medium rounded-lg hover:bg-[#00B8B8] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Next
                <svg className="w-5 h-5 ml-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* CSS Animations */}
      <style>{`
        @keyframes fade-in {
          0% { opacity: 0; transform: translateY(20px); }
          100% { opacity: 1; transform: translateY(0); }
        }
        @keyframes slide-up {
          0% { opacity: 0; transform: translateY(40px); }
          100% { opacity: 1; transform: translateY(0); }
        }
        @keyframes float {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-10px); }
        }
        @keyframes bubble {
          0%, 100% { transform: scale(1) translateY(0px); opacity: 0.1; }
          50% { transform: scale(1.1) translateY(-20px); opacity: 0.2; }
        }
        @keyframes wave {
          0%, 100% { transform: translateX(0%); }
          50% { transform: translateX(-25%); }
        }
        @keyframes wave-reverse {
          0%, 100% { transform: translateX(0%); }
          50% { transform: translateX(25%); }
        }
        .animate-fade-in {
          animation: fade-in 0.6s ease-out forwards;
          opacity: 0;
        }
        .animate-slide-up {
          animation: slide-up 0.8s ease-out forwards;
          opacity: 0;
        }
        .animate-float {
          animation: float 3s ease-in-out infinite;
        }
        .animate-bubble {
          animation: bubble 8s ease-in-out infinite;
        }
        .animate-wave {
          animation: wave 15s ease-in-out infinite;
        }
        .animate-wave-reverse {
          animation: wave-reverse 20s ease-in-out infinite;
        }
      `}</style>
    </div>
  );
};

export default IndustryLocationPage;
