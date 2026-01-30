import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '../../store/authStore'
import { apiService } from '../../services/apiService'
import { motion } from 'framer-motion'

const ProfessionalIdentityPage = () => {
  const navigate = useNavigate();
  const { user, isAuthenticated, token } = useAuthStore();

  // Additional authentication check at component level
  useEffect(() => {
    if (!isAuthenticated) {
      console.log('User not authenticated, redirecting to signin');
      navigate('/signin', { replace: true });
      return;
    }
  }, [isAuthenticated, navigate]);
  const [formData, setFormData] = useState({
    jobTitle: '',
    companyName: '',
    region: '',
    industry: '',
    country: '',
    organizationSize: ''
  });
  const [jobSuggestions, setJobSuggestions] = useState([]);
  const [comprehensiveSuggestions, setComprehensiveSuggestions] = useState(null);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);
  const [showJobSuggestions, setShowJobSuggestions] = useState(false);
  const [jobTitleFocused, setJobTitleFocused] = useState(false);

  useEffect(() => {
    if (user?.email) {
      fetchComprehensiveSuggestions();
    }
    
    // Load saved data if user navigates back to this step
    const savedData = localStorage.getItem('profiling_step1_data');
    if (savedData) {
      try {
        const parsedData = JSON.parse(savedData);
        setFormData(prev => ({
          ...prev,
          ...parsedData
        }));
        console.log('Restored Professional Identity data:', parsedData);
      } catch (error) {
        console.error('Error loading saved data:', error);
      }
    }
  }, [user?.email, isAuthenticated]);

  const fetchComprehensiveSuggestions = async () => {
    if (!user?.email) return;
    
    try {
      setLoadingSuggestions(true);
      
      // Debug token
      const storedToken = localStorage.getItem('token');
      console.log('Stored token:', storedToken ? 'exists' : 'missing');
      console.log('Auth state:', { isAuthenticated, token: token ? 'exists' : 'missing' });
      
      const domain = user.email.split('@')[1];
      const data = await apiService.getJobSuggestions(domain);
      
      if (data.status === 'success') {
        const suggestions = data.data;
        
        // Auto-populate form fields with AI suggestions
        setFormData(prev => ({
          ...prev,
          companyName: suggestions.companyName || prev.companyName,
          industry: suggestions.industry || prev.industry,
          country: suggestions.country || prev.country,
          region: suggestions.region || prev.region,
          organizationSize: suggestions.organizationSize || prev.organizationSize
        }));
        
        // Set job title suggestions
        setJobSuggestions(suggestions.jobTitles || []);
        
        // Store comprehensive data for reference
        setComprehensiveSuggestions(suggestions);
      }
    } catch (error) {
      console.error('Error fetching comprehensive suggestions:', error);
      // Fallback suggestions
      const domain = user.email.split('@')[1];
      const fallbackCompanyName = domain.split('.')[0].charAt(0).toUpperCase() + domain.split('.')[0].slice(1);
      
      setFormData(prev => ({
        ...prev,
        companyName: prev.companyName || fallbackCompanyName,
        industry: prev.industry || 'Technology',
        country: prev.country || 'United States'
      }));
      
      setJobSuggestions([
        'Chief Information Security Officer (CISO)',
        'Security Analyst',
        'IT Manager',
        'Network Administrator'
      ]);
    } finally {
      setLoadingSuggestions(false);
    }
  };

  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleJobTitleChange = (value) => {
    setFormData(prev => ({
      ...prev,
      jobTitle: value
    }));
  };

  const selectJobSuggestion = (suggestion) => {
    setFormData(prev => ({
      ...prev,
      jobTitle: suggestion
    }));
    setShowJobSuggestions(false);
  };

  const validateForm = () => {
    const requiredFields = ['companyName', 'region', 'industry', 'country', 'organizationSize'];
    const errors = {};
    
    requiredFields.forEach(field => {
      if (!formData[field] || formData[field].trim() === '') {
        errors[field] = 'This field is required';
      }
    });
    
    return errors;
  };

  const handleNext = () => {
    const validationErrors = validateForm();
    
    if (Object.keys(validationErrors).length > 0) {
      // Show error message for missing fields
      const missingFields = Object.keys(validationErrors).join(', ');
      alert(`Please fill in all required fields: ${missingFields}`);
      return;
    }
    
    // Store data in localStorage for persistence between steps
    const professionalIdentityData = {
      ...formData,
      timestamp: new Date().toISOString()
    };
    
    localStorage.setItem('profiling_step1_data', JSON.stringify(professionalIdentityData));
    console.log('Professional Identity Data saved:', professionalIdentityData);
    
    navigate('/profiling/industry-location');
  };

  // Full page loader while fetching AI suggestions
  if (loadingSuggestions) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-100 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 flex items-center justify-center p-4 relative overflow-hidden">
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5 }}
          className="text-center"
        >
          <div className="mb-6">
            <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-[#00D4D4] mx-auto mb-4"></div>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Personalizing Your Experience</h2>
            <p className="text-gray-600">Our AI is analyzing your profile to provide personalized suggestions...</p>
          </div>
          <div className="bg-white rounded-xl p-6 shadow-lg max-w-md mx-auto">
            <div className="flex items-center justify-center space-x-2 mb-3">
              <div className="w-2 h-2 bg-[#00D4D4] rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
              <div className="w-2 h-2 bg-[#00D4D4] rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
              <div className="w-2 h-2 bg-[#00D4D4] rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
            </div>
            <p className="text-sm text-gray-500">Generating AI-powered suggestions for your role, industry, and organization...</p>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-white dark:from-gray-900 dark:to-gray-800 relative overflow-hidden">
      {/* Animated Background */}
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
          
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Professional Integrity Platform</h1>
          <p className="text-gray-600 dark:text-gray-300 mb-6">Complete your profile to get personalized recommendations</p>
          
          {/* User Email Display */}
          <div className="flex items-center justify-center mb-6">
            <div className="flex items-center space-x-2 bg-white dark:bg-gray-800 rounded-lg px-4 py-2 shadow-sm border border-gray-200 dark:border-gray-600">
              <svg className="w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 12a4 4 0 10-8 0 4 4 0 008 0zm0 0v1.5a2.5 2.5 0 005 0V12a9 9 0 10-9 9m4.5-1.206a8.959 8.959 0 01-4.5 1.207" />
              </svg>
              <span className="text-sm text-gray-600 dark:text-gray-300">Signed in as:</span>
              <span className="text-sm font-medium text-[#00D4D4]">{user?.email}</span>
            </div>
          </div>

          {/* Progress Indicator */}
          <div className="flex items-center justify-center mb-8">
            <div className="flex items-center space-x-4">
              <div className="flex items-center">
                <div className="w-8 h-8 bg-[#00D4D4] text-white rounded-full flex items-center justify-center text-sm font-bold">1</div>
                <span className="ml-2 text-sm font-medium text-gray-900 dark:text-white">Professional Identity</span>
              </div>
              <div className="w-8 h-px bg-gray-300"></div>
              <div className="flex items-center">
                <div className="w-8 h-8 bg-gray-200 text-gray-500 rounded-full flex items-center justify-center text-sm font-bold">2</div>
                <span className="ml-2 text-sm text-gray-500">Industry & Compliance</span>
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
        <div className="flex-1 flex items-center justify-center px-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-8 w-full max-w-2xl border border-gray-100 dark:border-gray-700">
            <div className="text-center mb-8">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Professional Identity</h2>
              <p className="text-gray-600 dark:text-gray-300">Your role and organization</p>
            </div>

            <div className="space-y-6">
              {/* Company Name */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Company Name <span className="text-[#00D4D4]">*</span>
                </label>
                <div className="relative">
                  <div className="absolute left-3 top-1/2 transform -translate-y-1/2">
                    <svg className="w-5 h-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                    </svg>
                  </div>
                  <input
                    type="text"
                    value={formData.companyName}
                    onChange={(e) => handleInputChange('companyName', e.target.value)}
                    className="w-full pl-10 pr-4 py-3 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded-lg focus:ring-2 focus:ring-[#00D4D4] focus:border-[#00D4D4] outline-none transition-all placeholder-gray-500 dark:placeholder-gray-400"
                    placeholder="Enter your company name"
                  />
                </div>
              </div>

              {/* Job Title */}
              <div className="relative">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Job Title
                  {jobSuggestions.length > 0 && (
                    <span className="ml-2 text-xs text-[#00D4D4] font-normal">✨ AI suggestions available</span>
                  )}
                </label>
                <div className="relative">
                  <div className="absolute left-3 top-1/2 transform -translate-y-1/2">
                    <svg className="w-5 h-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                    </svg>
                  </div>
                  <input
                    type="text"
                    value={formData.jobTitle}
                    onChange={(e) => handleJobTitleChange(e.target.value)}
                    onFocus={() => {
                      setJobTitleFocused(true);
                      setShowJobSuggestions(jobSuggestions.length > 0);
                    }}
                    onBlur={() => {
                      setJobTitleFocused(false);
                      // Delay hiding suggestions to allow clicking
                      setTimeout(() => setShowJobSuggestions(false), 200);
                    }}
                    className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#00D4D4] focus:border-[#00D4D4] outline-none transition-all"
                    placeholder="Enter your job title or select from AI suggestions"
                  />
                  {jobSuggestions.length > 0 && !jobTitleFocused && !formData.jobTitle && (
                    <button
                      type="button"
                      onClick={() => {
                        setShowJobSuggestions(true);
                        document.querySelector('input[placeholder*="job title"]').focus();
                      }}
                      className="absolute right-3 top-1/2 transform -translate-y-1/2 text-[#00D4D4] hover:text-[#00B8B8] transition-colors"
                    >
                      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    </button>
                  )}
                </div>
                
                {/* AI Job Title Suggestions */}
                {showJobSuggestions && jobSuggestions.length > 0 && (
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.2 }}
                    className="absolute z-10 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg max-h-60 overflow-y-auto"
                  >
                    <div className="p-2">
                      <div className="text-xs text-gray-500 mb-2 px-2 font-medium flex items-center">
                        <svg className="w-3 h-3 mr-1" fill="currentColor" viewBox="0 0 20 20">
                          <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                        </svg>
                        AI-Powered Suggestions
                      </div>
                      {jobSuggestions.map((suggestion, index) => (
                        <button
                          key={index}
                          type="button"
                          onClick={() => selectJobSuggestion(suggestion)}
                          className="w-full text-left px-3 py-2 text-sm text-gray-700 hover:bg-[#00D4D4] hover:bg-opacity-10 hover:text-[#00D4D4] rounded-md transition-colors group flex items-center justify-between"
                        >
                          <span className="flex-1">{suggestion}</span>
                          <div className="flex items-center space-x-1">
                            {index === 0 && (
                              <span className="text-xs bg-[#00D4D4] text-white px-2 py-0.5 rounded-full font-medium">
                                Recommended
                              </span>
                            )}
                            {index > 0 && (
                              <span className="text-xs text-[#00D4D4] font-medium opacity-0 group-hover:opacity-100 transition-opacity">
                                AI-suggested
                              </span>
                            )}
                          </div>
                        </button>
                      ))}
                    </div>
                  </motion.div>
                )}
              </div>

              {/* Region/Area and Industry Row */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Region */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Region/Area <span className="text-[#00D4D4]">*</span>
                  </label>
                  <div className="relative">
                    <div className="absolute left-3 top-1/2 transform -translate-y-1/2">
                      <svg className="w-5 h-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    </div>
                    <select
                      value={formData.region}
                      onChange={(e) => handleInputChange('region', e.target.value)}
                      className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#00D4D4] focus:border-[#00D4D4] outline-none transition-all appearance-none bg-white"
                    >
                      <option value="Asia">Asia</option>
                      <option value="Europe">Europe</option>
                      <option value="North America">North America</option>
                      <option value="South America">South America</option>
                      <option value="Africa">Africa</option>
                      <option value="Oceania">Oceania</option>
                    </select>
                  </div>
                </div>

                {/* Industry */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Industry <span className="text-[#00D4D4]">*</span>
                  </label>
                  <div className="relative">
                    <div className="absolute left-3 top-1/2 transform -translate-y-1/2">
                      <svg className="w-5 h-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                      </svg>
                    </div>
                    <select
                      value={formData.industry}
                      onChange={(e) => handleInputChange('industry', e.target.value)}
                      className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#00D4D4] focus:border-[#00D4D4] outline-none transition-all appearance-none bg-white"
                    >
                      <option value="">Select an industry</option>
                      {/* AI-detected industry gets priority if it exists and isn't in predefined list */}
                      {formData.industry && !['Healthcare', 'Finance', 'Technology', 'Education', 'Government', 'Manufacturing', 'Retail', 'Energy'].includes(formData.industry) && (
                        <option value={formData.industry} className="font-medium text-[#00D4D4]">
                          {formData.industry} (AI-detected)
                        </option>
                      )}
                      {/* Predefined industry options */}
                      <option value="Healthcare">Healthcare</option>
                      <option value="Finance">Finance</option>
                      <option value="Technology">Technology</option>
                      <option value="Education">Education</option>
                      <option value="Government">Government</option>
                      <option value="Manufacturing">Manufacturing</option>
                      <option value="Retail">Retail</option>
                      <option value="Energy">Energy</option>
                    </select>
                  </div>
                  {/* Show AI detection indicator if industry was auto-populated */}
                  {formData.industry && comprehensiveSuggestions?.industry && (
                    <div className="mt-1 flex items-center text-xs text-[#00D4D4]">
                      <svg className="w-3 h-3 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                      </svg>
                      AI-detected from your email domain
                    </div>
                  )}
                </div>
              </div>

              {/* Country and Organization Size Row */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Country */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Country <span className="text-[#00D4D4]">*</span>
                  </label>
                  <div className="relative">
                    <div className="absolute left-3 top-1/2 transform -translate-y-1/2">
                      <svg className="w-5 h-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    </div>
                    <input
                      type="text"
                      value={formData.country}
                      onChange={(e) => handleInputChange('country', e.target.value)}
                      className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#00D4D4] focus:border-[#00D4D4] outline-none transition-all"
                      placeholder="Enter your country"
                    />
                  </div>
                </div>

                {/* Organization Size */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Organization Size <span className="text-[#00D4D4]">*</span>
                  </label>
                  <div className="relative">
                    <div className="absolute left-3 top-1/2 transform -translate-y-1/2">
                      <svg className="w-5 h-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                      </svg>
                    </div>
                    <select
                      value={formData.organizationSize}
                      onChange={(e) => handleInputChange('organizationSize', e.target.value)}
                      className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#00D4D4] focus:border-[#00D4D4] outline-none transition-all appearance-none bg-white"
                    >
                      <option value="">Select organization size</option>
                      <option value="1-10">1-10 employees</option>
                      <option value="11-50">11-50 employees</option>
                      <option value="51-200">51-200 employees</option>
                      <option value="201-1000">201-1000 employees</option>
                      <option value="1000+">1000+ employees</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* AI Suggestions Summary */}
              {comprehensiveSuggestions && (
                <div className="bg-gradient-to-r from-[#00D4D4] bg-opacity-5 to-blue-50 rounded-lg p-4 border border-[#00D4D4] border-opacity-20">
                  <div className="flex items-center mb-2">
                    <svg className="w-5 h-5 text-[#00D4D4] mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                    </svg>
                    <span className="text-sm font-medium text-[#00D4D4]">AI Insights for {user?.email?.split('@')[1]}</span>
                    <span className="ml-2 text-xs bg-[#00D4D4] text-white px-2 py-1 rounded-full">
                      {comprehensiveSuggestions.confidence} confidence
                    </span>
                  </div>
                  <p className="text-sm text-gray-600">
                    Based on your domain, we've detected this is likely a <strong>{comprehensiveSuggestions.industry}</strong> organization 
                    in <strong>{comprehensiveSuggestions.country}</strong>. The form has been pre-populated with our AI suggestions.
                  </p>
                </div>
              )}

              {/* Navigation */}
              <div className="flex justify-end pt-6">
                <button
                  onClick={handleNext}
                  className="px-8 py-3 bg-[#00D4D4] text-white rounded-lg hover:bg-[#00B8B8] transition-all font-medium shadow-md hover:shadow-lg transform hover:scale-105"
                >
                  Next →
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Custom Animations */}
      <style>{`
        @keyframes float {
          0%, 100% { transform: translateY(0px) rotate(0deg); }
          50% { transform: translateY(-20px) rotate(2deg); }
        }
        
        @keyframes bubble {
          0% { transform: translateY(0px) scale(1); opacity: 0.1; }
          50% { transform: translateY(-100px) scale(1.1); opacity: 0.2; }
          100% { transform: translateY(-200px) scale(0.8); opacity: 0; }
        }
        
        @keyframes wave {
          0% { transform: translateX(0px); }
          100% { transform: translateX(-100px); }
        }
        
        @keyframes wave-reverse {
          0% { transform: translateX(-100px); }
          100% { transform: translateX(0px); }
        }
        
        .animate-float {
          animation: float 6s ease-in-out infinite;
        }
        
        .animate-bubble {
          animation: bubble 12s linear infinite;
        }
        
        .animate-wave {
          animation: wave 8s linear infinite;
        }
        
        .animate-wave-reverse {
          animation: wave-reverse 10s linear infinite;
        }
      `}</style>
    </div>
  );
};

export default ProfessionalIdentityPage;
