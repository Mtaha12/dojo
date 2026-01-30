import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import profilingService from '../../services/profilingService'
import { showError, showSuccess } from '../../utils/toast'
import { useAuthStore } from '../../store/authStore'

const ProfilingWizard = () => {
  const navigate = useNavigate()
  const { user, setAuth } = useAuthStore()
  const [currentStep, setCurrentStep] = useState(1)
  const [isLoading, setIsLoading] = useState(false)
  const [aiSuggestions, setAiSuggestions] = useState({})
  
  // Step 1: Professional Identity
  const [step1Data, setStep1Data] = useState({
    role: '',
    customRole: '',
    companyName: '',
    organizationSize: '',
    department: '',
    seniority: '',
    experience: 0,
    responsibilities: [],
    skills: []
  })

  // Step 2: Industry & Location
  const [step2Data, setStep2Data] = useState({
    industry: '',
    region: '',
    country: '',
    complianceRequirements: [],
    regulatoryFrameworks: []
  })

  // Step 3: Security Context
  const [step3Data, setStep3Data] = useState({
    maturityLevel: '',
    primarySecurityFocus: '',
    biggestSecurityChallenge: '',
    currentSecurityTools: [],
    securityBudget: '',
    riskTolerance: ''
  })

  const formOptions = profilingService.getFormOptions()

  // Load profiling status and AI suggestions on mount
  useEffect(() => {
    loadProfilingStatus()
  }, [])

  const loadProfilingStatus = async () => {
    try {
      const response = await profilingService.getProfilingStatus()
      const { profilingStatus } = response.data
      
      setCurrentStep(profilingStatus.currentStep || 1)
      setAiSuggestions(profilingStatus.aiSuggestions || {})
      
      // If already completed, update auth store and redirect
      if (profilingStatus.isComplete) {
        const token = localStorage.getItem('token') || localStorage.getItem('samurai_auth_token')
        const updatedUser = response.data?.user || user
        
        setAuth({
          user: updatedUser,
          profile: response.data?.profile || null,
          token: token,
          isAuthenticated: true
        })
        
        showSuccess('Profile already completed! Redirecting to dashboard...')
        setTimeout(() => navigate('/dashboard'), 2000)
      }
    } catch (error) {
      console.error('Failed to load profiling status:', error)
    }
  }

  const handleStep1Submit = async (e) => {
    e.preventDefault()
    
    const validation = profilingService.validateStep1(step1Data)
    if (!validation.isValid) {
      showError(Object.values(validation.errors)[0])
      return
    }

    setIsLoading(true)
    try {
      await profilingService.updateProfessionalIdentity(step1Data)
      setCurrentStep(2)
    } catch (error) {
      console.error('Step 1 failed:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleStep2Submit = async (e) => {
    e.preventDefault()
    
    const validation = profilingService.validateStep2(step2Data)
    if (!validation.isValid) {
      showError(Object.values(validation.errors)[0])
      return
    }

    setIsLoading(true)
    try {
      await profilingService.updateIndustryLocation(step2Data)
      setCurrentStep(3)
    } catch (error) {
      console.error('Step 2 failed:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleStep3Submit = async (e) => {
    e.preventDefault()
    
    const validation = profilingService.validateStep3(step3Data)
    if (!validation.isValid) {
      showError(Object.values(validation.errors)[0])
      return
    }

    setIsLoading(true)
    try {
      const response = await profilingService.updateSecurityContext(step3Data)
      
      // Update auth store with completed profile
      const token = localStorage.getItem('token') || localStorage.getItem('samurai_auth_token')
      const updatedUser = response.data?.user || user
      
      setAuth({
        user: updatedUser,
        profile: response.data?.profile || null,
        token: token,
        isAuthenticated: true
      })
      
      showSuccess('Profile completed successfully! Redirecting to dashboard...')
      setTimeout(() => navigate('/dashboard'), 2000)
    } catch (error) {
      console.error('Step 3 failed:', error)
      showError(error.message || 'Failed to complete profile')
    } finally {
      setIsLoading(false)
    }
  }

  const handleInputChange = (step, field, value) => {
    if (step === 1) {
      setStep1Data(prev => ({ ...prev, [field]: value }))
    } else if (step === 2) {
      setStep2Data(prev => ({ ...prev, [field]: value }))
    } else if (step === 3) {
      setStep3Data(prev => ({ ...prev, [field]: value }))
    }
  }

  const handleArrayInputChange = (step, field, value) => {
    const valuesArray = value.split(',').map(v => v.trim()).filter(v => v)
    handleInputChange(step, field, valuesArray)
  }

  // Step 1: Professional Identity Form
  const Step1Form = () => (
    <form onSubmit={handleStep1Submit} className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Role *</label>
          <select
            value={step1Data.role}
            onChange={(e) => handleInputChange(1, 'role', e.target.value)}
            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#00D4D4] focus:border-[#00D4D4]"
            required
          >
            <option value="">Select your role</option>
            {formOptions.roles.map(role => (
              <option key={role} value={role}>{role}</option>
            ))}
          </select>
          {step1Data.role === 'Other' && (
            <input
              type="text"
              placeholder="Specify your role"
              value={step1Data.customRole}
              onChange={(e) => handleInputChange(1, 'customRole', e.target.value)}
              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#00D4D4] focus:border-[#00D4D4] mt-2"
            />
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Seniority Level *</label>
          <select
            value={step1Data.seniority}
            onChange={(e) => handleInputChange(1, 'seniority', e.target.value)}
            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#00D4D4] focus:border-[#00D4D4]"
            required
          >
            <option value="">Select seniority</option>
            {formOptions.seniorities.map(level => (
              <option key={level} value={level}>{level}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Company Name</label>
          <input
            type="text"
            value={step1Data.companyName}
            onChange={(e) => handleInputChange(1, 'companyName', e.target.value)}
            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#00D4D4] focus:border-[#00D4D4]"
            placeholder="Your company name"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Years of Experience *</label>
          <input
            type="number"
            min="0"
            max="50"
            value={step1Data.experience}
            onChange={(e) => handleInputChange(1, 'experience', parseInt(e.target.value) || 0)}
            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#00D4D4] focus:border-[#00D4D4]"
            required
          />
        </div>
      </div>

      <div className="flex justify-between">
        <div></div>
        <button
          type="submit"
          disabled={isLoading}
          className="px-6 py-3 bg-[#00D4D4] text-white rounded-lg hover:bg-[#00B8B8] focus:outline-none focus:ring-2 focus:ring-[#00D4D4] disabled:opacity-50"
        >
          {isLoading ? 'Saving...' : 'Next Step →'}
        </button>
      </div>
    </form>
  )

  // Step 2: Industry & Location Form
  const Step2Form = () => (
    <form onSubmit={handleStep2Submit} className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Industry *</label>
          <select
            value={step2Data.industry}
            onChange={(e) => handleInputChange(2, 'industry', e.target.value)}
            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#00D4D4] focus:border-[#00D4D4]"
            required
          >
            <option value="">Select industry</option>
            {formOptions.industries.map(industry => (
              <option key={industry} value={industry}>{industry}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Country *</label>
          <select
            value={step2Data.country}
            onChange={(e) => handleInputChange(2, 'country', e.target.value)}
            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#00D4D4] focus:border-[#00D4D4]"
            required
          >
            <option value="">Select country</option>
            {formOptions.countries.map(country => (
              <option key={country} value={country}>{country}</option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">Region</label>
        <input
          type="text"
          value={step2Data.region}
          onChange={(e) => handleInputChange(2, 'region', e.target.value)}
          className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#00D4D4] focus:border-[#00D4D4]"
          placeholder="e.g., North America, Europe, Asia-Pacific"
        />
      </div>

      <div className="flex justify-between">
        <button
          type="button"
          onClick={() => setCurrentStep(1)}
          className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
        >
          ← Previous
        </button>
        <button
          type="submit"
          disabled={isLoading}
          className="px-6 py-3 bg-[#00D4D4] text-white rounded-lg hover:bg-[#00B8B8] focus:outline-none focus:ring-2 focus:ring-[#00D4D4] disabled:opacity-50"
        >
          {isLoading ? 'Saving...' : 'Next Step →'}
        </button>
      </div>
    </form>
  )

  // Step 3: Security Context Form
  const Step3Form = () => (
    <form onSubmit={handleStep3Submit} className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Security Maturity Level *</label>
          <select
            value={step3Data.maturityLevel}
            onChange={(e) => handleInputChange(3, 'maturityLevel', e.target.value)}
            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#00D4D4] focus:border-[#00D4D4]"
            required
          >
            <option value="">Select maturity level</option>
            {formOptions.maturityLevels.map(level => (
              <option key={level} value={level}>{level}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Risk Tolerance *</label>
          <select
            value={step3Data.riskTolerance}
            onChange={(e) => handleInputChange(3, 'riskTolerance', e.target.value)}
            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#00D4D4] focus:border-[#00D4D4]"
            required
          >
            <option value="">Select risk tolerance</option>
            {formOptions.riskTolerances.map(tolerance => (
              <option key={tolerance} value={tolerance}>{tolerance}</option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">Primary Security Focus *</label>
        <input
          type="text"
          value={step3Data.primarySecurityFocus}
          onChange={(e) => handleInputChange(3, 'primarySecurityFocus', e.target.value)}
          className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#00D4D4] focus:border-[#00D4D4]"
          placeholder="e.g., Cloud Security, Compliance, Incident Response"
          required
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">Biggest Security Challenge</label>
        <textarea
          value={step3Data.biggestSecurityChallenge}
          onChange={(e) => handleInputChange(3, 'biggestSecurityChallenge', e.target.value)}
          className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#00D4D4] focus:border-[#00D4D4]"
          rows="3"
          placeholder="Describe your organization's biggest security challenge"
        />
      </div>

      <div className="flex justify-between">
        <button
          type="button"
          onClick={() => setCurrentStep(2)}
          className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
        >
          ← Previous
        </button>
        <button
          type="submit"
          disabled={isLoading}
          className="px-6 py-3 bg-[#00D4D4] text-white rounded-lg hover:bg-[#00B8B8] focus:outline-none focus:ring-2 focus:ring-[#00D4D4] disabled:opacity-50"
        >
          {isLoading ? 'Completing Profile...' : 'Complete Profile'}
        </button>
      </div>
    </form>
  )

  const stepTitles = {
    1: { title: 'Professional Identity', subtitle: 'Tell us about your role and experience' },
    2: { title: 'Industry & Location', subtitle: 'Help us understand your business context' },
    3: { title: 'Security Context', subtitle: 'Share your security priorities and challenges' }
  }

  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Progress Indicator */}
        <div className="mb-8">
          <div className="flex items-center justify-center mb-4">
            {[1, 2, 3].map(step => (
              <React.Fragment key={step}>
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                  step <= currentStep ? 'bg-[#00D4D4] text-white' : 'bg-gray-200 text-gray-500'
                }`}>
                  {step}
                </div>
                {step < 3 && (
                  <div className={`w-16 h-1 mx-2 ${
                    step < currentStep ? 'bg-[#00D4D4]' : 'bg-gray-200'
                  }`}></div>
                )}
              </React.Fragment>
            ))}
          </div>
          <div className="text-center">
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              {stepTitles[currentStep].title}
            </h1>
            <p className="text-gray-600">
              {stepTitles[currentStep].subtitle}
            </p>
          </div>
        </div>

        {/* Form Content */}
        <div className="bg-white rounded-lg shadow-sm p-8">
          {currentStep === 1 && <Step1Form />}
          {currentStep === 2 && <Step2Form />}
          {currentStep === 3 && <Step3Form />}
        </div>
      </div>
    </div>
  )
}

export default ProfilingWizard
