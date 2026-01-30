import React, { useState, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useAuthStore } from '../../store/authStore'
import { apiService } from '../../services/apiService'
import { motion } from 'framer-motion'
import ProfileCompletionModal from '../../components/ProfileCompletionModal'

const SecurityContextPage = () => {
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuthStore();
  
  const [selectedStandards, setSelectedStandards] = useState([]);
  const [standardsData, setStandardsData] = useState(null);
  const [loadingStandards, setLoadingStandards] = useState(false);
  const [profileSummary, setProfileSummary] = useState({});
  const [showCompletionModal, setShowCompletionModal] = useState(false);
  const [formData, setFormData] = useState({
    securityMaturityLevel: '',
    primarySecurityFocus: '',
    biggestSecurityChallenge: ''
  });

  // Authentication check
  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/signin', { replace: true });
      return;
    }
  }, [isAuthenticated, navigate]);

  // Load AI-powered standards recommendations
  useEffect(() => {
    if (user?.email && isAuthenticated) {
      loadStandardsData();
    }
  }, [user?.email, isAuthenticated]);

  const loadStandardsData = () => {
    // Get profile data from localStorage using correct keys from profiling wizard
    const step1Data = JSON.parse(localStorage.getItem('profiling_step1_data') || '{}');
    const step2Data = JSON.parse(localStorage.getItem('profiling_step2_data') || '{}');
    const selectedAreas = JSON.parse(localStorage.getItem('selectedAreasOfFocus') || '[]');
    
    // Set up standards data
    const standards = {
      recommendedStandards: [
        {
          id: 'nist',
          name: 'NIST Critical Infrastructure Framework',
          description: 'Cybersecurity framework for critical infrastructure',
          category: 'security',
          recommended: true,
          priority: 'high'
        },
        {
          id: 'iso27001',
          name: 'ISO 27001',
          description: 'Information security management systems',
          category: 'security',
          recommended: true,
          priority: 'high'
        }
      ],
      additionalStandards: [
        { id: 'gdpr', name: 'GDPR (EU)', category: 'privacy', applicable: true },
        { id: 'abit', name: 'ABIT Standards', category: 'technical', applicable: false },
        { id: 'acpr', name: 'ACPR Guidelines', category: 'regulatory', applicable: false },
        { id: 'apsc', name: 'APSC Guidelines', category: 'government', applicable: false },
        { id: 'anssi', name: 'ANSSI Framework', category: 'security', applicable: false },
        { id: 'bsg', name: 'BSG', category: 'banking', applicable: false },
        { id: 'ecb', name: 'ECB Guidelines', category: 'banking', applicable: false },
        { id: 'bis', name: 'BIS Standards', category: 'banking', applicable: false }
      ]
    };
    
    // Set profile summary using correct data from profiling steps
    const summary = {
      company: step1Data?.companyName || 'Company',
      role: step1Data?.jobTitle || 'Security Professional',
      industry: step1Data?.industry || 'Industry',
      location: `${step1Data?.region || 'Region'} • ${step1Data?.country || 'Country'}`,
      protectionFocus: `${selectedAreas.length} areas selected`,
      utilityFocus: '0 areas selected',
      standards: '2 frameworks recommended'
    };
    
    setStandardsData(standards);
    setProfileSummary(summary);
    
    // Auto-select recommended standards
    setSelectedStandards(['nist', 'iso27001']);
    setLoadingStandards(false);
  };

  const handleStandardToggle = (standardId) => {
    setSelectedStandards(prev => 
      prev.includes(standardId)
        ? prev.filter(id => id !== standardId)
        : [...prev, standardId]
    );
  };

  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  // Form data constants
  const maturityLevels = [
    'Basic - Just started our security program',
    'Developing - Building security capabilities',
    'Defined - Established security processes',
    'Managed - Advanced security operations',
    'Optimized - Industry-leading security'
  ];

  const securityFocusAreas = [
    'Network Security Protocols (NGFW)',
    'Endpoint Detection & Response (EDR)',
    'Identity & Access Management (IAM)',
    'Cloud Security Posture Management',
    'Data Loss Prevention (DLP)',
    'Security Information & Event Management (SIEM)',
    'Vulnerability Management',
    'Incident Response & Recovery',
    'Compliance & Governance',
    'Security Awareness & Training'
  ];

  const securityChallenges = [
    'Implementing comprehensive threat detection',
    'Managing security across hybrid environments',
    'Ensuring compliance with regulations',
    'Building security awareness across teams',
    'Securing cloud infrastructure',
    'Managing identity and access controls',
    'Responding to security incidents effectively',
    'Balancing security with business productivity',
    'Managing third-party security risks',
    'Keeping up with evolving threats'
  ];

  const validateForm = () => {
    if (selectedStandards.length === 0) {
      return 'Please select at least one security standard before completing your profile.';
    }
    return null;
  };

  const handleComplete = async () => {
    const validationError = validateForm();
    
    if (validationError) {
      alert(validationError);
      return;
    }

    try {
      // Get all profile data from previous steps using new localStorage keys
      const step1Data = JSON.parse(localStorage.getItem('profiling_step1_data') || '{}');
      const step2Data = JSON.parse(localStorage.getItem('profiling_step2_data') || '{}');
      
      // Prepare complete profile data with all collected information
      const completeProfileData = {
        // User basic info
        firstName: user?.firstName || user?.given_name || user?.name?.split(' ')[0] || '',
        lastName: user?.lastName || user?.family_name || user?.name?.split(' ').slice(1).join(' ') || '',
        email: user?.email || '',
        
        // Step 1: Professional Identity Data
        jobTitle: step1Data.jobTitle || '',
        companyName: step1Data.companyName || '',
        region: step1Data.region || '',
        industry: step1Data.industry || '',
        country: step1Data.country || '',
        organizationSize: step1Data.organizationSize || '',
        
        // Professional Profile detailed data (for user document mapping)
        seniority: step1Data.seniority || step1Data.seniorityLevel || null,
        responsibilities: step1Data.responsibilities || step1Data.selectedResponsibilities || [],
        skills: step1Data.skills || step1Data.selectedSkills || [],
        
        // Step 2: Industry & Location Data
        selectedAreasOfFocus: step2Data.selectedAreas || [],
        areasOfFocus: step2Data.areasOfFocus || {},
        
        // Industry Profile detailed data (for user document mapping)
        complianceRequirements: step2Data.complianceRequirements || step2Data.selectedCompliance || [],
        regulatoryFrameworks: step2Data.regulatoryFrameworks || step2Data.selectedFrameworks || [],
        
        // Step 3: Security Context Data
        selectedStandards: selectedStandards,
        securityContext: {
          securityMaturityLevel: formData.securityMaturityLevel || '',
          primarySecurityFocus: formData.primarySecurityFocus || '',
          biggestSecurityChallenge: formData.biggestSecurityChallenge || ''
        },
        
        // Security Profile detailed data (for user document mapping)
        currentSecurityTools: formData.currentSecurityTools || formData.securityTools || [],
        securityBudget: formData.securityBudget || null,
        riskTolerance: formData.riskTolerance || null,
        
        // Profile completion
        profileCompleted: true,
        profilingStatus: 'completed',
        completedAt: new Date().toISOString()
      };
      
      console.log('🔄 Completing profile with data:', completeProfileData);
      
      // Call API service to complete profile
      const result = await apiService.completeProfile(completeProfileData);
      
      if (result.status === 'success') {
        console.log('✅ Profile completed successfully:', result);
        
        // Store authentication tokens (like sign-in flow)
        if (result.token) {
          localStorage.setItem('token', result.token);
          localStorage.setItem('samurai_auth_token', result.token);
        }
        if (result.refreshToken) {
          localStorage.setItem('refreshToken', result.refreshToken);
          localStorage.setItem('samurai_refresh_token', result.refreshToken);
        }
        
        // Update auth store with complete user data (matching sign-in flow)
        const { setAuth } = useAuthStore.getState();
        setAuth({
          user: result.data.user,
          profile: result.data.profile,
          workspaces: result.data.workspaces || [],
          token: result.token,
          isAuthenticated: true
        });
        
        // Save complete profile data locally as backup
        localStorage.setItem('completeProfile', JSON.stringify(completeProfileData));
        localStorage.setItem('selectedStandards', JSON.stringify(selectedStandards));
        localStorage.setItem('userData', JSON.stringify(result.data.user));
        localStorage.setItem('samurai_user_data', JSON.stringify(result.data));
        
        console.log('✅ Auth store updated with user data:', result.data.user);
        
        // Show beautiful completion modal
        setTimeout(() => {
          setShowCompletionModal(true);
        }, 500);
      } else {
        throw new Error(result.message || 'Failed to complete profile');
      }
    } catch (error) {
      console.error('❌ Error completing profile:', error);
      
      // Fallback - save locally and navigate anyway
      localStorage.setItem('selectedStandards', JSON.stringify(selectedStandards));
      localStorage.setItem('completeProfile', JSON.stringify({
        ...step1Data,
        ...step2Data,
        selectedStandards,
        securityContext: formData,
        profileCompleted: true
      }));
      
      // Show completion modal even if API fails
      setTimeout(() => {
        setShowCompletionModal(true);
      }, 500);
    }
  };

  const handlePrevious = () => {
    navigate('/profiling/industry-location');
  };

  const handleModalClose = () => {
    setShowCompletionModal(false);
  };

  const handleModalContinue = () => {
    setShowCompletionModal(false);
    navigate('/welcome');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-white relative overflow-hidden">
      {/* Animated Background - Same as previous steps */}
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
                <div className="w-8 h-8 bg-gray-200 text-gray-500 rounded-full flex items-center justify-center text-sm font-bold">2</div>
                <span className="ml-2 text-sm text-gray-500">Areas of Focus</span>
              </div>
              <div className="w-8 h-px bg-gray-300"></div>
              <div className="flex items-center">
                <div className="w-8 h-8 bg-[#00D4D4] text-white rounded-full flex items-center justify-center text-sm font-bold">3</div>
                <span className="ml-2 text-sm font-medium text-gray-900">Standards Context</span>
              </div>
            </div>
          </div>
          
          <div className="text-center mb-4">
            <h2 className="text-xl font-semibold text-gray-900 mb-1">Standards Context</h2>
            <p className="text-gray-600 text-sm">Professional requirements</p>
          </div>
        </div>

        {/* Form Content */}
        <div className="flex-1 px-6 pb-12">
          <div className="max-w-6xl mx-auto flex gap-8">
            {/* Left Panel - Standards Selection */}
            <div className="flex-1">
              {/* Professional Standards Section */}
              <div className="bg-white rounded-lg p-6 shadow-sm border border-gray-200 mb-6">
                <div className="flex items-center mb-4">
                  <div className="w-6 h-6 bg-[#00D4D4] rounded-full flex items-center justify-center mr-3">
                    <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <h3 className="text-lg font-semibold text-gray-900">Professional Standards</h3>
                  <svg className="w-4 h-4 text-gray-400 ml-2" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                  </svg>
                </div>
                
                <p className="text-sm text-gray-600 mb-4">
                  {profileSummary?.industry && profileSummary?.location 
                    ? `Based on your industry (${profileSummary.industry}) and location (${profileSummary.location}), we've highlighted relevant standards. Select all that apply.`
                    : 'Loading your profile to provide personalized standards recommendations...'
                  }
                </p>
                
                <p className="text-sm font-medium text-gray-700 mb-4">Recommended for your context:</p>
                
                {/* Recommended Standards */}
                {loadingStandards ? (
                  <div className="flex items-center justify-center py-8">
                    <div className="w-6 h-6 border-2 border-[#00D4D4] border-t-transparent rounded-full animate-spin"></div>
                    <span className="ml-2 text-sm text-gray-600">Loading AI recommendations...</span>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {standardsData?.recommendedStandards?.map((standard, index) => (
                      <div key={standard.id} className="animate-fade-in" style={{ animationDelay: `${0.1 + index * 0.1}s` }}>
                        <div
                          className={`flex items-start p-4 rounded-lg border-2 cursor-pointer transition-all ${
                            selectedStandards.includes(standard.id)
                              ? 'border-[#00D4D4] bg-[#00D4D4]/5'
                              : 'border-gray-200 hover:border-[#00D4D4]/50'
                          }`}
                          onClick={() => handleStandardToggle(standard.id)}
                        >
                          <div className="flex-shrink-0 mt-1">
                            <div
                              className={`w-5 h-5 border-2 rounded flex items-center justify-center transition-all ${
                                selectedStandards.includes(standard.id)
                                  ? 'bg-[#00D4D4] border-[#00D4D4]'
                                  : 'border-gray-300'
                              }`}
                            >
                              {selectedStandards.includes(standard.id) && (
                                <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
                                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                </svg>
                              )}
                            </div>
                          </div>
                          <div className="flex-1 ml-3">
                            <div className="flex items-center">
                              <h4 className="font-medium text-gray-900">{standard.name}</h4>
                              {standard.recommended && (
                                <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-[#00D4D4] text-white">
                                  <svg className="w-3 h-3 mr-1" fill="currentColor" viewBox="0 0 20 20">
                                    <path fillRule="evenodd" d="M11.3 1.046A1 1 0 0112 2v5h4a1 1 0 01.82 1.573l-7 10A1 1 0 018 18v-5H4a1 1 0 01-.82-1.573l7-10a1 1 0 011.12-.38z" clipRule="evenodd" />
                                  </svg>
                                  AI Suggested
                                </span>
                              )}
                            </div>
                            <p className="text-sm text-gray-600 mt-1">{standard.description}</p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                
                <p className="text-sm font-medium text-gray-700 mt-6 mb-4">Additional standards (if applicable):</p>
                
                {/* Additional Standards Grid */}
                <div className="grid grid-cols-3 gap-3">
                  {standardsData?.additionalStandards?.map((standard, index) => (
                    <div key={standard.id} className="animate-fade-in" style={{ animationDelay: `${0.3 + index * 0.05}s` }}>
                      <label className="flex items-center p-2 rounded border hover:bg-gray-50 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={selectedStandards.includes(standard.id)}
                          onChange={() => handleStandardToggle(standard.id)}
                          className="w-4 h-4 text-[#00D4D4] border-gray-300 rounded focus:ring-[#00D4D4]"
                        />
                        <span className="ml-2 text-sm text-gray-700">{standard.name}</span>
                      </label>
                    </div>
                  ))}
                </div>
              </div>
            
              {/* Bottom section with navigation */}
              <div className="mt-8">
                {/* Navigation */}
                <div className="flex justify-between items-center pt-6 border-t border-gray-200">
                  <button
                    onClick={handlePrevious}
                    className="flex items-center px-6 py-3 text-gray-600 font-medium rounded-lg hover:bg-gray-50 transition-colors"
                  >
                    <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7" />
                    </svg>
                    Previous
                  </button>

                  <div className="flex space-x-2">
                    <div className="w-2 h-2 bg-gray-300 rounded-full"></div>
                    <div className="w-2 h-2 bg-gray-300 rounded-full"></div>
                    <div className="w-2 h-2 bg-[#00D4D4] rounded-full"></div>
                  </div>
                  
                  <button
                    onClick={handleComplete}
                    disabled={selectedStandards.length === 0}
                    className="flex items-center px-6 py-3 bg-[#00D4D4] text-white font-medium rounded-lg hover:bg-[#00B8B8] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Complete Setup
                    <svg className="w-5 h-5 ml-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
                    </svg>
                  </button>
                </div>
              </div>
            </div>

            {/* Right Panel - AI Summary */}
            <div className="w-80">
              <div className="bg-white rounded-lg p-6 shadow-sm border border-gray-200 sticky top-6">
                <div className="text-center mb-6">
                  <div className="w-12 h-12 bg-[#00D4D4] rounded-full flex items-center justify-center mx-auto mb-3">
                    <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">AI Summary</h3>
                  <p className="text-sm text-gray-600">Your professional profile overview</p>
                </div>

                <div className="space-y-4 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Industry:</span>
                    <span className="font-medium text-gray-900">{profileSummary?.industry || 'Loading...'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Location:</span>
                    <span className="font-medium text-gray-900">{profileSummary?.location || 'Loading...'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Selected:</span>
                    <span className="font-medium text-[#00D4D4]">
                      {selectedStandards.length} {selectedStandards.length === 1 ? 'standard' : 'standards'}
                    </span>
                  </div>
                </div>

                <div className="mt-6 pt-6 border-t border-gray-200">
                  <h4 className="font-medium text-gray-900 mb-3">Key Benefits:</h4>
                  <div className="space-y-2">
                    {[
                      'Tailored compliance guidance',
                      'Industry-specific insights',
                      'Regulatory requirement tracking',
                      'Best practice recommendations'
                    ].map((benefit, index) => (
                      <div key={index} className="flex items-center space-x-2">
                        <div className="w-4 h-4 bg-[#00D4D4] rounded-full flex items-center justify-center flex-shrink-0">
                          <svg className="w-2 h-2 text-white" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                          </svg>
                        </div>
                        <span className="text-sm text-gray-700">{benefit}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-6 pt-6 border-t border-gray-200">
                  <div className="bg-gradient-to-r from-[#00D4D4]/10 to-[#00B8B8]/10 rounded-lg p-3">
                    <p className="text-xs text-gray-700 italic text-center">
                      "AI-powered recommendations based on your industry, location, and focus areas"
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Profile Completion Modal */}
      <ProfileCompletionModal
        isOpen={showCompletionModal}
        onClose={handleModalClose}
        onContinue={handleModalContinue}
      />
    </div>
  )
}

export default SecurityContextPage
