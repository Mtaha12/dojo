import React, { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import authService from '../../services/authService'
import { showError, showWarning, showSuccess } from '../../utils/toast'
import AuthCarouselSidebar from '../../components/AuthCarouselSidebar'
import OktaSSOSignup from '../../components/Auth/OktaSSOSignup'

const SignUpPage = () => {
  const navigate = useNavigate()
  const [showCredentialSignup, setShowCredentialSignup] = useState(false)
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    confirmPassword: '',
    phoneNumber: '',
    countryCode: '+1',
    country: 'US',
    agreeToTerms: false
  })

  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [emailValidation, setEmailValidation] = useState({
    isValidating: false,
    isValid: null,
    message: '',
    companyDetected: null
  })
  const [step, setStep] = useState('register') 
  const [registeredEmail, setRegisteredEmail] = useState('')
  const [verificationCode, setVerificationCode] = useState('')
  const [isVerifying, setIsVerifying] = useState(false)
  const [resendCooldown, setResendCooldown] = useState(0)
  const [passwordStrength, setPasswordStrength] = useState({
    score: 0,
    label: '',
    checks: []
  })
  const [showCountryDropdown, setShowCountryDropdown] = useState(false)
  const [countrySearch, setCountrySearch] = useState('')
  const [showThankYouModal, setShowThankYouModal] = useState(false)

  // Comprehensive country codes data
  const countries = [
    // North America
    { code: 'US', name: 'United States', flag: '🇺🇸', dialCode: '+1' },
    { code: 'CA', name: 'Canada', flag: '🇨🇦', dialCode: '+1' },
    { code: 'MX', name: 'Mexico', flag: '🇲🇽', dialCode: '+52' },

    // Europe
    { code: 'GB', name: 'United Kingdom', flag: '🇬🇧', dialCode: '+44' },
    { code: 'DE', name: 'Germany', flag: '🇩🇪', dialCode: '+49' },
    { code: 'FR', name: 'France', flag: '🇫🇷', dialCode: '+33' },
    { code: 'IT', name: 'Italy', flag: '🇮🇹', dialCode: '+39' },
    { code: 'ES', name: 'Spain', flag: '🇪🇸', dialCode: '+34' },
    { code: 'NL', name: 'Netherlands', flag: '🇳🇱', dialCode: '+31' },
    { code: 'BE', name: 'Belgium', flag: '🇧🇪', dialCode: '+32' },
    { code: 'CH', name: 'Switzerland', flag: '🇨🇭', dialCode: '+41' },
    { code: 'AT', name: 'Austria', flag: '🇦🇹', dialCode: '+43' },
    { code: 'SE', name: 'Sweden', flag: '🇸🇪', dialCode: '+46' },
    { code: 'NO', name: 'Norway', flag: '🇳🇴', dialCode: '+47' },
    { code: 'DK', name: 'Denmark', flag: '🇩🇰', dialCode: '+45' },
    { code: 'FI', name: 'Finland', flag: '🇫🇮', dialCode: '+358' },
    { code: 'PL', name: 'Poland', flag: '🇵🇱', dialCode: '+48' },
    { code: 'CZ', name: 'Czech Republic', flag: '🇨🇿', dialCode: '+420' },
    { code: 'HU', name: 'Hungary', flag: '🇭🇺', dialCode: '+36' },
    { code: 'RO', name: 'Romania', flag: '🇷🇴', dialCode: '+40' },
    { code: 'BG', name: 'Bulgaria', flag: '🇧🇬', dialCode: '+359' },
    { code: 'GR', name: 'Greece', flag: '🇬🇷', dialCode: '+30' },
    { code: 'PT', name: 'Portugal', flag: '🇵🇹', dialCode: '+351' },
    { code: 'IE', name: 'Ireland', flag: '🇮🇪', dialCode: '+353' },
    { code: 'LU', name: 'Luxembourg', flag: '🇱🇺', dialCode: '+352' },
    { code: 'IS', name: 'Iceland', flag: '🇮🇸', dialCode: '+354' },
    { code: 'MT', name: 'Malta', flag: '🇲🇹', dialCode: '+356' },
    { code: 'CY', name: 'Cyprus', flag: '🇨🇾', dialCode: '+357' },
    { code: 'EE', name: 'Estonia', flag: '🇪🇪', dialCode: '+372' },
    { code: 'LV', name: 'Latvia', flag: '🇱🇻', dialCode: '+371' },
    { code: 'LT', name: 'Lithuania', flag: '🇱🇹', dialCode: '+370' },
    { code: 'SK', name: 'Slovakia', flag: '🇸🇰', dialCode: '+421' },
    { code: 'SI', name: 'Slovenia', flag: '🇸🇮', dialCode: '+386' },
    { code: 'HR', name: 'Croatia', flag: '🇭🇷', dialCode: '+385' },
    { code: 'RS', name: 'Serbia', flag: '🇷🇸', dialCode: '+381' },
    { code: 'BA', name: 'Bosnia and Herzegovina', flag: '🇧🇦', dialCode: '+387' },
    { code: 'ME', name: 'Montenegro', flag: '🇲🇪', dialCode: '+382' },
    { code: 'MK', name: 'North Macedonia', flag: '🇲🇰', dialCode: '+389' },
    { code: 'AL', name: 'Albania', flag: '🇦🇱', dialCode: '+355' },
    { code: 'XK', name: 'Kosovo', flag: '🇽🇰', dialCode: '+383' },
    { code: 'MD', name: 'Moldova', flag: '🇲🇩', dialCode: '+373' },
    { code: 'UA', name: 'Ukraine', flag: '🇺🇦', dialCode: '+380' },
    { code: 'BY', name: 'Belarus', flag: '🇧🇾', dialCode: '+375' },
    { code: 'RU', name: 'Russia', flag: '🇷🇺', dialCode: '+7' },
    { code: 'TR', name: 'Turkey', flag: '🇹🇷', dialCode: '+90' },

    // Asia
    { code: 'CN', name: 'China', flag: '🇨🇳', dialCode: '+86' },
    { code: 'JP', name: 'Japan', flag: '🇯🇵', dialCode: '+81' },
    { code: 'KR', name: 'South Korea', flag: '🇰🇷', dialCode: '+82' },
    { code: 'IN', name: 'India', flag: '🇮🇳', dialCode: '+91' },
    { code: 'ID', name: 'Indonesia', flag: '🇮🇩', dialCode: '+62' },
    { code: 'TH', name: 'Thailand', flag: '🇹🇭', dialCode: '+66' },
    { code: 'VN', name: 'Vietnam', flag: '🇻🇳', dialCode: '+84' },
    { code: 'MY', name: 'Malaysia', flag: '🇲🇾', dialCode: '+60' },
    { code: 'SG', name: 'Singapore', flag: '🇸🇬', dialCode: '+65' },
    { code: 'PH', name: 'Philippines', flag: '🇵🇭', dialCode: '+63' },
    { code: 'BD', name: 'Bangladesh', flag: '🇧🇩', dialCode: '+880' },
    { code: 'PK', name: 'Pakistan', flag: '🇵🇰', dialCode: '+92' },
    { code: 'LK', name: 'Sri Lanka', flag: '🇱🇰', dialCode: '+94' },
    { code: 'MM', name: 'Myanmar', flag: '🇲🇲', dialCode: '+95' },
    { code: 'KH', name: 'Cambodia', flag: '🇰🇭', dialCode: '+855' },
    { code: 'LA', name: 'Laos', flag: '🇱🇦', dialCode: '+856' },
    { code: 'NP', name: 'Nepal', flag: '🇳🇵', dialCode: '+977' },
    { code: 'BT', name: 'Bhutan', flag: '🇧🇹', dialCode: '+975' },
    { code: 'MV', name: 'Maldives', flag: '🇲🇻', dialCode: '+960' },
    { code: 'AF', name: 'Afghanistan', flag: '🇦🇫', dialCode: '+93' },
    { code: 'UZ', name: 'Uzbekistan', flag: '🇺🇿', dialCode: '+998' },
    { code: 'KZ', name: 'Kazakhstan', flag: '🇰🇿', dialCode: '+7' },
    { code: 'KG', name: 'Kyrgyzstan', flag: '🇰🇬', dialCode: '+996' },
    { code: 'TJ', name: 'Tajikistan', flag: '🇹🇯', dialCode: '+992' },
    { code: 'TM', name: 'Turkmenistan', flag: '🇹🇲', dialCode: '+993' },
    { code: 'MN', name: 'Mongolia', flag: '🇲🇳', dialCode: '+976' },

    // Middle East
    { code: 'AE', name: 'United Arab Emirates', flag: '🇦🇪', dialCode: '+971' },
    { code: 'SA', name: 'Saudi Arabia', flag: '🇸🇦', dialCode: '+966' },
    { code: 'IL', name: 'Israel', flag: '🇮🇱', dialCode: '+972' },
    { code: 'PS', name: 'Palestine', flag: '🇵🇸', dialCode: '+970' },
    { code: 'JO', name: 'Jordan', flag: '🇯🇴', dialCode: '+962' },
    { code: 'LB', name: 'Lebanon', flag: '🇱🇧', dialCode: '+961' },
    { code: 'SY', name: 'Syria', flag: '🇸🇾', dialCode: '+963' },
    { code: 'IQ', name: 'Iraq', flag: '🇮🇶', dialCode: '+964' },
    { code: 'IR', name: 'Iran', flag: '🇮🇷', dialCode: '+98' },
    { code: 'KW', name: 'Kuwait', flag: '🇰🇼', dialCode: '+965' },
    { code: 'QA', name: 'Qatar', flag: '🇶🇦', dialCode: '+974' },
    { code: 'BH', name: 'Bahrain', flag: '🇧🇭', dialCode: '+973' },
    { code: 'OM', name: 'Oman', flag: '🇴🇲', dialCode: '+968' },
    { code: 'YE', name: 'Yemen', flag: '🇾🇪', dialCode: '+967' },

    // Africa
    { code: 'EG', name: 'Egypt', flag: '🇪🇬', dialCode: '+20' },
    { code: 'ZA', name: 'South Africa', flag: '🇿🇦', dialCode: '+27' },
    { code: 'NG', name: 'Nigeria', flag: '🇳🇬', dialCode: '+234' },
    { code: 'KE', name: 'Kenya', flag: '🇰🇪', dialCode: '+254' },
    { code: 'ET', name: 'Ethiopia', flag: '🇪🇹', dialCode: '+251' },
    { code: 'GH', name: 'Ghana', flag: '🇬🇭', dialCode: '+233' },
    { code: 'UG', name: 'Uganda', flag: '🇺🇬', dialCode: '+256' },
    { code: 'TZ', name: 'Tanzania', flag: '🇹🇿', dialCode: '+255' },
    { code: 'RW', name: 'Rwanda', flag: '🇷🇼', dialCode: '+250' },
    { code: 'MA', name: 'Morocco', flag: '🇲🇦', dialCode: '+212' },
    { code: 'DZ', name: 'Algeria', flag: '🇩🇿', dialCode: '+213' },
    { code: 'TN', name: 'Tunisia', flag: '🇹🇳', dialCode: '+216' },
    { code: 'LY', name: 'Libya', flag: '🇱🇾', dialCode: '+218' },
    { code: 'SD', name: 'Sudan', flag: '🇸🇩', dialCode: '+249' },
    { code: 'ZW', name: 'Zimbabwe', flag: '🇿🇼', dialCode: '+263' },
    { code: 'BW', name: 'Botswana', flag: '🇧🇼', dialCode: '+267' },
    { code: 'NA', name: 'Namibia', flag: '🇳🇦', dialCode: '+264' },
    { code: 'ZM', name: 'Zambia', flag: '🇿🇲', dialCode: '+260' },
    { code: 'MW', name: 'Malawi', flag: '🇲🇼', dialCode: '+265' },
    { code: 'MZ', name: 'Mozambique', flag: '🇲🇿', dialCode: '+258' },
    { code: 'AO', name: 'Angola', flag: '🇦🇴', dialCode: '+244' },
    { code: 'SN', name: 'Senegal', flag: '🇸🇳', dialCode: '+221' },
    { code: 'CI', name: 'Côte d\'Ivoire', flag: '🇨🇮', dialCode: '+225' },
    { code: 'ML', name: 'Mali', flag: '🇲🇱', dialCode: '+223' },
    { code: 'BF', name: 'Burkina Faso', flag: '🇧🇫', dialCode: '+226' },
    { code: 'NE', name: 'Niger', flag: '🇳🇪', dialCode: '+227' },
    { code: 'TD', name: 'Chad', flag: '🇹🇩', dialCode: '+235' },
    { code: 'CM', name: 'Cameroon', flag: '🇨🇲', dialCode: '+237' },
    { code: 'CF', name: 'Central African Republic', flag: '🇨🇫', dialCode: '+236' },
    { code: 'CG', name: 'Republic of the Congo', flag: '🇨🇬', dialCode: '+242' },
    { code: 'CD', name: 'Democratic Republic of the Congo', flag: '🇨🇩', dialCode: '+243' },
    { code: 'GA', name: 'Gabon', flag: '🇬🇦', dialCode: '+241' },
    { code: 'GQ', name: 'Equatorial Guinea', flag: '🇬🇶', dialCode: '+240' },
    { code: 'ST', name: 'São Tomé and Príncipe', flag: '🇸🇹', dialCode: '+239' },

    // Oceania
    { code: 'AU', name: 'Australia', flag: '🇦🇺', dialCode: '+61' },
    { code: 'NZ', name: 'New Zealand', flag: '🇳🇿', dialCode: '+64' },
    { code: 'FJ', name: 'Fiji', flag: '🇫🇯', dialCode: '+679' },
    { code: 'PG', name: 'Papua New Guinea', flag: '🇵🇬', dialCode: '+675' },
    { code: 'SB', name: 'Solomon Islands', flag: '🇸🇧', dialCode: '+677' },
    { code: 'VU', name: 'Vanuatu', flag: '🇻🇺', dialCode: '+678' },
    { code: 'NC', name: 'New Caledonia', flag: '🇳🇨', dialCode: '+687' },
    { code: 'PF', name: 'French Polynesia', flag: '🇵🇫', dialCode: '+689' },

    // South America
    { code: 'BR', name: 'Brazil', flag: '🇧🇷', dialCode: '+55' },
    { code: 'AR', name: 'Argentina', flag: '🇦🇷', dialCode: '+54' },
    { code: 'CL', name: 'Chile', flag: '🇨🇱', dialCode: '+56' },
    { code: 'CO', name: 'Colombia', flag: '🇨🇴', dialCode: '+57' },
    { code: 'PE', name: 'Peru', flag: '🇵🇪', dialCode: '+51' },
    { code: 'VE', name: 'Venezuela', flag: '🇻🇪', dialCode: '+58' },
    { code: 'EC', name: 'Ecuador', flag: '🇪🇨', dialCode: '+593' },
    { code: 'UY', name: 'Uruguay', flag: '🇺🇾', dialCode: '+598' },
    { code: 'PY', name: 'Paraguay', flag: '🇵🇾', dialCode: '+595' },
    { code: 'BO', name: 'Bolivia', flag: '🇧🇴', dialCode: '+591' },
    { code: 'GY', name: 'Guyana', flag: '🇬🇾', dialCode: '+592' },
    { code: 'SR', name: 'Suriname', flag: '🇸🇷', dialCode: '+597' },
    { code: 'GF', name: 'French Guiana', flag: '🇬🇫', dialCode: '+594' },

    // Central America & Caribbean
    { code: 'GT', name: 'Guatemala', flag: '🇬🇹', dialCode: '+502' },
    { code: 'BZ', name: 'Belize', flag: '🇧🇿', dialCode: '+501' },
    { code: 'SV', name: 'El Salvador', flag: '🇸🇻', dialCode: '+503' },
    { code: 'HN', name: 'Honduras', flag: '🇭🇳', dialCode: '+504' },
    { code: 'NI', name: 'Nicaragua', flag: '🇳🇮', dialCode: '+505' },
    { code: 'CR', name: 'Costa Rica', flag: '🇨🇷', dialCode: '+506' },
    { code: 'PA', name: 'Panama', flag: '🇵🇦', dialCode: '+507' },
    { code: 'CU', name: 'Cuba', flag: '🇨🇺', dialCode: '+53' },
    { code: 'JM', name: 'Jamaica', flag: '🇯🇲', dialCode: '+1876' },
    { code: 'HT', name: 'Haiti', flag: '🇭🇹', dialCode: '+509' },
    { code: 'DO', name: 'Dominican Republic', flag: '🇩🇴', dialCode: '+1809' },
    { code: 'PR', name: 'Puerto Rico', flag: '🇵🇷', dialCode: '+1787' },
    { code: 'TT', name: 'Trinidad and Tobago', flag: '🇹🇹', dialCode: '+1868' },
    { code: 'BB', name: 'Barbados', flag: '🇧🇧', dialCode: '+1246' },
    { code: 'BS', name: 'Bahamas', flag: '🇧🇸', dialCode: '+1242' },

    // Special Administrative Regions
    { code: 'HK', name: 'Hong Kong', flag: '🇭🇰', dialCode: '+852' },
    { code: 'MO', name: 'Macau', flag: '🇲🇴', dialCode: '+853' },
    { code: 'TW', name: 'Taiwan', flag: '🇹🇼', dialCode: '+886' }
  ]

  // Filter countries based on search
  const filteredCountries = countries.filter(country => 
    country.name.toLowerCase().includes(countrySearch.toLowerCase()) ||
    country.dialCode.includes(countrySearch) ||
    country.code.toLowerCase().includes(countrySearch.toLowerCase())
  )

  // Password strength validation
  const validatePasswordStrength = (password) => {
    const checks = [
      { text: 'At least 8 characters', passed: password.length >= 8 },
      { text: 'Contains uppercase letter', passed: /[A-Z]/.test(password) },
      { text: 'Contains lowercase letter', passed: /[a-z]/.test(password) },
      { text: 'Contains number', passed: /\d/.test(password) },
      { text: 'Contains special character', passed: /[!@#$%^&*(),.?":{}|<>]/.test(password) },
      { text: 'At least 12 characters', passed: password.length >= 12 }
    ]

    const passedCount = checks.filter(check => check.passed).length
    let score = 0
    let label = ''

    if (password.length === 0) {
      score = 0
      label = ''
    } else if (passedCount <= 2) {
      score = 1
      label = 'Very Weak'
    } else if (passedCount === 3) {
      score = 2
      label = 'Weak'
    } else if (passedCount === 4) {
      score = 3
      label = 'Fair'
    } else if (passedCount === 5) {
      score = 4
      label = 'Strong'
    } else if (passedCount === 6) {
      score = 5
      label = 'Very Strong'
    }

    return { score, label, checks }
  }

  // Validate email on blur or change
  const handleEmailValidation = async (email) => {
    if (!email || !email.includes('@')) {
      setEmailValidation({ isValidating: false, isValid: null, message: '', companyDetected: null })
      return
    }

    // Quick local validation first
    if (!authService.validateCorporateEmail(email)) {
      setEmailValidation({ 
        isValidating: false, 
        isValid: false, 
        message: 'Please use a corporate or institutional email address. Personal emails are not allowed.',
        companyDetected: null 
      })
      return
    }

    setEmailValidation(prev => ({ ...prev, isValidating: true }))

    try {
      const response = await authService.validateEmail(email)
      setEmailValidation({
        isValidating: false,
        isValid: true,
        message: 'Corporate email verified ',
        companyDetected: response.data.companyDetection
      })
    } catch (error) {
      setEmailValidation({
        isValidating: false,
        isValid: false,
        message: typeof error === 'string' ? error : 'Email validation failed',
        companyDetected: null
      })
    }
  }

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }))

    // Validate email on change
    if (name === 'email' && value !== formData.email) {
      const timeoutId = setTimeout(() => handleEmailValidation(value), 500)
      return () => clearTimeout(timeoutId)
    }

    // Validate password strength on change
    if (name === 'password') {
      const strength = validatePasswordStrength(value)
      setPasswordStrength(strength)
    }

    // Format phone number on change
    if (name === 'phoneNumber') {
      // Remove all non-digits
      const digits = value.replace(/\D/g, '')
      // Format based on country
      if (formData.country === 'US' || formData.country === 'CA') {
        // Format as (XXX) XXX-XXXX
        const formatted = digits.replace(/(\d{3})(\d{3})(\d{4})/, '($1) $2-$3')
        setFormData(prev => ({
          ...prev,
          phoneNumber: formatted
        }))
        return
      } else {
        // For other countries, just limit digits
        setFormData(prev => ({
          ...prev,
          phoneNumber: digits.slice(0, 15)
        }))
        return
      }
    }
  }

  const handleCountrySelect = (country) => {
    setFormData(prev => ({
      ...prev,
      country: country.code,
      countryCode: country.dialCode,
      phoneNumber: ''
    }))
    setShowCountryDropdown(false)
    setCountrySearch('')
  }

  const validateForm = () => {
    const errors = []

    if (!formData.firstName.trim()) errors.push('First name is required')
    if (!formData.lastName.trim()) errors.push('Last name is required')
    if (!formData.email.trim()) errors.push('Email is required')
    if (!formData.password) errors.push('Password is required')
    if (!formData.confirmPassword) errors.push('Please confirm your password')
    if (!formData.phoneNumber.trim()) errors.push('Phone number is required')
    if (!formData.agreeToTerms) errors.push('Please agree to the terms and conditions')

    if (emailValidation.isValid === false) {
      errors.push('Please use a valid corporate email address')
    }

    if (formData.password !== formData.confirmPassword) {
      errors.push('Passwords do not match')
    }

    if (passwordStrength.score < 3) {
      errors.push('Password strength must be at least "Fair" to continue')
    }

    // Phone number validation removed - accepts any number format

    return errors
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    
    const validationErrors = validateForm()
    if (validationErrors.length > 0) {
      showError(validationErrors[0])
      return
    }

    setIsLoading(true)

    try {
      const userData = {
        firstName: formData.firstName.trim(),
        lastName: formData.lastName.trim(),
        email: formData.email.trim(),
        password: formData.password,
        phoneNumber: `${formData.countryCode}${formData.phoneNumber.replace(/\D/g, '')}`
      }

      const result = await authService.register(userData)
      
      // Handle successful registration or timeout recovery
      if (result.success || result.redirectTo === 'verify-email') {
        setRegisteredEmail(formData.email.trim())
        setStep('verify')
        return
      }
      
      setRegisteredEmail(formData.email.trim())
      setStep('verify')
    } catch (error) {
      console.error('Registration failed:', error)
      
      // Handle timeout with successful user creation
      if (error.isTimeout && error.message) {
        showError(error.message)
        // Still redirect to verification if we suspect the user was created
        setRegisteredEmail(formData.email.trim())
        setStep('verify')
        return
      }
      
      // Handle validation errors from backend  
      if (error.response?.data?.errors && Array.isArray(error.response.data.errors)) {
        const validationErrors = error.response.data.errors;
        
        // Check for specific field errors
        const emailError = validationErrors.find(err => (err.path === 'email' || err.field === 'email'));
        const phoneError = validationErrors.find(err => (err.path === 'phoneNumber' || err.field === 'phoneNumber'));
        const passwordError = validationErrors.find(err => (err.path === 'password' || err.field === 'password'));
        
        if (emailError) {
          const msg = emailError.msg || emailError.message;
          if (msg.toLowerCase().includes('already exists')) {
            showError('📧 This email address is already registered. Please try logging in or use a different email.')
          } else if (msg.toLowerCase().includes('personal emails')) {
            showError('🏢 Please use a corporate or institutional email address. Personal emails (gmail, yahoo, etc.) are not allowed.')
          } else {
            showError(`📧 Email Error: ${msg}`)
          }
        } else if (phoneError) {
          const msg = phoneError.msg || phoneError.message;
          showError(`📱 ${msg}`)
        } else if (passwordError) {
          const msg = passwordError.msg || passwordError.message;
          showError(`🔒 Password Error: ${msg}`)
        } else {
          // Show first validation error
          const firstError = validationErrors[0];
          const errorMsg = firstError.msg || firstError.message || 'Validation failed';
          showError(`⚠️ ${errorMsg}`)
        }
      } else if (error.message) {
        const errorMsg = error.message.toLowerCase();
        
        if (errorMsg.includes('email already exists')) {
          showError('📧 This email address is already registered. Please try logging in or use a different email.')
        } else if (errorMsg.includes('phone number is already registered')) {
          showError('📱 This phone number is already registered with another account. Please use a different phone number.')
        } else if (errorMsg.includes('personal emails are not allowed')) {
          showError('🏢 Please use a corporate or institutional email address. Personal emails (gmail, yahoo, etc.) are not allowed.')
        } else if (errorMsg.includes('validation failed')) {
          showError('⚠️ Please check all fields and try again. Make sure your password meets the requirements.')
        } else if (errorMsg.includes('timeout') || errorMsg.includes('network')) {
          showError('⏰ Registration is taking longer than expected. Please try again in a moment.')
        } else {
          showError(`❌ ${error.message}`)
        }
      } else {
        showError('❌ Registration failed. Please check your information and try again.')
      }
    } finally {
      setIsLoading(false)
    }
  }

  const handleVerifyEmail = async () => {
    if (!verificationCode || verificationCode.length !== 6) {
      showError('Please enter a valid 6-digit verification code')
      return
    }

    setIsVerifying(true)

    try {
      const result = await authService.verifyEmail(registeredEmail, verificationCode)
      
      // Clear any pending user data since email is verified
      localStorage.removeItem('pendingUser')
      
      // Store authentication data if provided
      if (result.token) {
        localStorage.setItem('token', result.token)
        localStorage.setItem('samurai_auth_token', result.token)
        if (result.refreshToken) {
          localStorage.setItem('refreshToken', result.refreshToken)
          localStorage.setItem('samurai_refresh_token', result.refreshToken)
        }
      }
      
      // Store user data for smart redirection
      if (result.data?.user) {
        localStorage.setItem('userData', JSON.stringify(result.data.user))
        localStorage.setItem('samurai_user_data', JSON.stringify(result.data))
      }
      
      // Show beautiful success modal with thank you message
      setShowThankYouModal(true)
    } catch (error) {
      console.error('Email verification failed:', error)
      showError(error.message || 'Email verification failed')
    } finally {
      setIsVerifying(false)
    }
  }

  const handleResendCode = async () => {
    if (resendCooldown > 0) return

    try {
      await authService.resendVerificationCode(registeredEmail)
      setResendCooldown(60) // 60 second cooldown
      
      // Countdown timer
      const timer = setInterval(() => {
        setResendCooldown(prev => {
          if (prev <= 1) {
            clearInterval(timer)
            return 0
          }
          return prev - 1
        })
      }, 1000)
    } catch (error) {
      console.error('Resend failed:', error)
    }
  }

  // Handle verification code input (only numbers, max 6 digits)
  const handleCodeChange = (e) => {
    const value = e.target.value.replace(/\D/g, '').slice(0, 6)
    setVerificationCode(value)
  }

  // Email verification component
  const EmailVerificationForm = () => (
    <div className="w-full max-w-lg space-y-6 animate-fade-in-form">
      <div className="text-center" style={{ marginBottom: '32px' }}>
        <h2 className="text-3xl font-bold text-gray-900 dark:text-white">Verify Your Email</h2>
        <p className="mt-2 text-gray-600 dark:text-gray-300">
          We've sent a verification code to <strong>{registeredEmail}</strong>
        </p>
      </div>

      <div className="bg-[#E6F7FF] border border-[#91D5FF] rounded-lg p-4">
        <div className="flex items-start space-x-3">
          <div className="flex-shrink-0">
            <svg className="w-5 h-5 text-[#1890FF] mt-0.5" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
            </svg>
          </div>
          <div className="text-sm">
            <p className="font-medium text-[#1890FF] mb-1">Check Your Email</p>
            <p className="text-gray-700">
              Enter the 6-digit code we sent to your email address. The code expires in 10 minutes.
            </p>
          </div>
        </div>
      </div>

      <div className="space-y-6">
        <div>
          <label htmlFor="verificationCode" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Verification Code
          </label>
          <input
            id="verificationCode"
            name="verificationCode"
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            maxLength="6"
            required
            className="w-full px-4 py-3 text-center text-2xl font-mono border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-white rounded-lg focus:ring-2 focus:ring-[#00D4D4] focus:border-[#00D4D4] outline-none tracking-widest placeholder-gray-500 dark:placeholder-gray-400"
            placeholder="000000"
            value={verificationCode}
            onChange={handleCodeChange}
            autoComplete="one-time-code"
            autoFocus
            onKeyDown={(e) => {
              // Prevent form submission on Enter unless code is complete
              if (e.key === 'Enter') {
                e.preventDefault()
                if (verificationCode.length === 6 && !isVerifying) {
                  handleVerifyEmail()
                }
              }
            }}
          />
        </div>

        <button
          type="button"
          onClick={handleVerifyEmail}
          disabled={isVerifying || verificationCode.length !== 6}
          className="w-full flex justify-center py-3 px-4 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-[#00D4D4] hover:bg-[#00B8B8] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#00D4D4] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isVerifying ? (
            <div className="flex items-center">
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
              Verifying...
            </div>
          ) : (
            'Verify Email'
          )}
        </button>
      </div>

      <div className="text-center">
        <p className="text-sm text-gray-600 mb-2">
          Didn't receive the code?
        </p>
        <button
          type="button"
          onClick={handleResendCode}
          disabled={resendCooldown > 0}
          className="text-[#00D4D4] hover:underline font-medium text-sm disabled:text-gray-400 disabled:cursor-not-allowed"
        >
          {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : 'Resend Code'}
        </button>
      </div>

      <div className="text-center">
        <button
          type="button"
          onClick={() => setStep('register')}
          className="text-gray-500 hover:text-gray-700 text-sm"
        >
          ← Back to Registration
        </button>
      </div>
    </div>
  )

  return (
    <div className="w-full min-h-screen bg-white dark:bg-gray-900 flex flex-col lg:flex-row">
      {/* Left Panel - Carousel Marketing Content */}
      <AuthCarouselSidebar />

      {/* Right Panel - Sign Up Form */}
      <div className="flex-1 flex items-center justify-center p-6 lg:p-12">
        {step === 'register' ? (
          <div className="w-full max-w-md space-y-6 animate-fade-in-form"
               style={{ animationDelay: '0.5s' }}>

            {/* Form Header */}
            <div className="text-center" style={{ marginBottom: '32px' }}>
              <h2 className="text-3xl font-bold text-gray-900 dark:text-white">Create your account</h2>
              <p className="mt-2 text-gray-600 dark:text-gray-300">Join the SamurAI Dojo community</p>
            </div>

            <style >{`
              .animate-fade-in-form { animation: fade-in-form 1s ease-out both; }
              .animate-form-slide-up { animation: form-slide-up 0.8s ease-out both; }
              .animate-button-float { animation: button-float 0.6s ease-out both; }
              .animate-input-float { animation: input-float 0.6s ease-out both; }
              
              @keyframes fade-in-form {
                0% { opacity: 0; transform: translateX(30px); }
                100% { opacity: 1; transform: translateX(0); }
              }
              @keyframes form-slide-up {
                0% { opacity: 0; transform: translateY(20px); }
                100% { opacity: 1; transform: translateY(0); }
              }
              @keyframes button-float {
                0% { opacity: 0; transform: translateY(10px); }
                100% { opacity: 1; transform: translateY(0); }
              }
              @keyframes input-float {
                0% { opacity: 0; transform: translateY(15px); }
                100% { opacity: 1; transform: translateY(0); }
              }
            `}</style>
  



        
          <div className="bg-[#E6F7FF] border border-[#91D5FF] rounded-lg" style={{ padding: '16px', marginBottom: '24px' }}>
            <div className="flex items-start space-x-3">
              <div className="flex-shrink-0">
                <svg className="w-5 h-5 text-[#1890FF] mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                </svg>
              </div>
              <div className="text-sm">
                <p className="font-medium text-[#1890FF] mb-1">Corporate Access Only</p>
                <p className="text-gray-700">
                  SamurAI Dojo is exclusively for enterprises and organizational users. Please use your corporate email address to access the platform.
                </p>
              </div>
            </div>
          </div>

       
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
            <button className="flex items-center justify-center px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg shadow-sm bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 font-medium transition-all duration-300 hover:shadow-lg hover:scale-105 animate-button-float" style={{ animationDelay: '0.8s' }}>
              <svg className="w-5 h-5 mr-2" viewBox="0 0 24 24">
                <path fill="#0077B5" d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>
              </svg>
              LinkedIn
            </button>
            
            <button className="flex items-center justify-center px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg shadow-sm bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 font-medium transition-all duration-300 hover:shadow-lg hover:scale-105 animate-button-float" style={{ animationDelay: '1.0s' }}>
              <svg className="w-5 h-5 mr-2" viewBox="0 0 24 24">
                <path fill="#333" d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.30.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z"/>
              </svg>
              GitHub
            </button>
          </div>

          <div className="relative mb-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-gray-300" />
            </div>
            <div className="relative flex justify-center text-sm">
              <span className="px-2 bg-white dark:bg-gray-900 text-gray-500 dark:text-gray-400">Or sign up with corporate email</span>
            </div>
          </div>

          {/* Sign Up Form - Always Visible */}
          <form className="space-y-5 animate-form-slide-up" onSubmit={handleSubmit} style={{ animationDelay: '1.2s' }}>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="animate-input-float" style={{ animationDelay: '1.4s' }}>
                <label htmlFor="firstName" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  First Name
                </label>
                <div className="relative group">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <svg className="h-5 w-5 text-gray-400 group-focus-within:text-[#00D4D4] transition-colors duration-200" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                    </svg>
                  </div>
                  <input
                    id="firstName"
                    name="firstName"
                    type="text"
                    required
                    className="w-full pl-10 pr-3 py-3 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-white rounded-lg focus:ring-2 focus:ring-[#00D4D4] focus:border-[#00D4D4] outline-none transition-all duration-300 hover:shadow-md focus:shadow-lg placeholder-gray-500 dark:placeholder-gray-400"
                    placeholder="John"
                    value={formData.firstName}
                    onChange={handleInputChange}
                  />
                </div>
              </div>
              
              <div className="animate-input-float" style={{ animationDelay: '1.6s' }}>
                <label htmlFor="lastName" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Last Name
                </label>
                <div className="relative group">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <svg className="h-5 w-5 text-gray-400 group-focus-within:text-[#00D4D4] transition-colors duration-200" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                    </svg>
                  </div>
                  <input
                    id="lastName"
                    name="lastName"
                    type="text"
                    required
                    className="w-full pl-10 pr-3 py-3 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-white rounded-lg focus:ring-2 focus:ring-[#00D4D4] focus:border-[#00D4D4] outline-none transition-all duration-300 hover:shadow-md focus:shadow-lg placeholder-gray-500 dark:placeholder-gray-400"
                    placeholder="Doe"
                    value={formData.lastName}
                    onChange={handleInputChange}
                  />
                </div>
              </div>
            </div>

            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Corporate Email
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <svg className="h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 12a4 4 0 10-8 0 4 4 0 008 0zm0 0v1.5a2.5 2.5 0 005 0V12a9 9 0 10-9 9m4.5-1.206a8.959 8.959 0 01-4.5 1.207" />
                  </svg>
                </div>
                <input
                  id="email"
                  name="email"
                  type="email"
                  required
                  className={`w-full pl-10 pr-3 py-3 border rounded-lg focus:ring-2 focus:ring-[#00D4D4] focus:border-[#00D4D4] outline-none transition-all duration-200 bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 ${
                    emailValidation.isValid === false ? 'border-red-500 bg-red-50 dark:bg-red-900/20 dark:border-red-400' :
                    emailValidation.isValid === true ? 'border-green-500 bg-green-50 dark:bg-green-900/20 dark:border-green-400' :
                    'border-gray-300 dark:border-gray-600'
                  }`}
                  placeholder="john.doe@company.com"
                  value={formData.email}
                  onChange={handleInputChange}
                  onBlur={() => handleEmailValidation(formData.email)}
                />
                {emailValidation.isValidating && (
                  <div className="absolute inset-y-0 right-0 pr-3 flex items-center">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-[#00D4D4]"></div>
                  </div>
                )}
              </div>
              {emailValidation.message && (
                <p className={`mt-2 text-sm ${emailValidation.isValid ? 'text-green-600' : 'text-red-600'}`}>
                  {emailValidation.message}
                </p>
              )}
              {emailValidation.companyDetected?.success && (
                <div className="mt-2 p-2 bg-blue-50 border border-blue-200 rounded-lg">
                  <p className="text-sm text-blue-800">
                    <strong>Company detected:</strong> {emailValidation.companyDetected.company?.name}
                    {emailValidation.companyDetected.company?.industry && (
                      <span className="ml-1">({emailValidation.companyDetected.company.industry})</span>
                    )}
                  </p>
                </div>
              )}
            </div>

            {/* Phone Number Field */}
            <div className="animate-input-float relative" style={{ animationDelay: '1.7s', zIndex: showCountryDropdown ? 1000 : 'auto' }}>
              <label htmlFor="phoneNumber" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Phone Number
              </label>
              <div className="flex gap-0 relative">
                {/* Country Dropdown - Compact Style */}
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setShowCountryDropdown(!showCountryDropdown)}
                    className={`h-12 px-3 border border-r-0 rounded-l-lg bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 focus:ring-2 focus:ring-[#00D4D4] focus:border-[#00D4D4] outline-none transition-all duration-200 flex items-center gap-1.5 ${
                      showCountryDropdown ? 'border-[#00D4D4] ring-2 ring-[#00D4D4] bg-gray-50 dark:bg-gray-700' : 'border-gray-300 dark:border-gray-600'
                    }`}
                  >
                    <span className="text-sm font-medium text-gray-700 dark:text-gray-300 uppercase">{formData.country}</span>
                    <span className="text-sm font-medium text-gray-700 dark:text-gray-300">{formData.countryCode}</span>
                    <svg className={`w-3.5 h-3.5 text-gray-500 transition-transform duration-200 ${
                      showCountryDropdown ? 'rotate-180' : ''
                    }`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                  </button>
                  
                  {/* Country Dropdown Menu */}
                  {showCountryDropdown && (
                    <>
                      {/* Backdrop */}
                      <div 
                        className="fixed inset-0 z-[999]" 
                        onClick={() => {
                          setShowCountryDropdown(false)
                          setCountrySearch('')
                        }}
                      />
                      
                      {/* Dropdown */}
                      <div className="absolute top-full left-0 mt-1 w-[320px] max-h-64 bg-white border border-gray-200 rounded-lg shadow-2xl z-[1000] overflow-hidden">
                        <div className="p-2 border-b border-gray-100">
                          <input
                            type="text"
                            placeholder="Search countries..."
                            className="w-full px-3 py-2 text-sm border border-gray-200 rounded-md focus:ring-1 focus:ring-[#00D4D4] focus:border-[#00D4D4] outline-none"
                            value={countrySearch}
                            onChange={(e) => setCountrySearch(e.target.value)}
                            autoFocus
                          />
                        </div>
                        <div className="max-h-48 overflow-y-auto">
                          {filteredCountries.length === 0 ? (
                            <div className="px-4 py-3 text-center text-gray-500 text-sm">
                              No countries found
                            </div>
                          ) : (
                            filteredCountries.map((country) => (
                            <button
                              key={country.code}
                              type="button"
                              onClick={() => handleCountrySelect(country)}
                              className={`w-full px-4 py-3 text-left hover:bg-[#00D4D4]/5 flex items-center space-x-3 transition-colors duration-150 ${
                                country.code === formData.country ? 'bg-[#00D4D4]/10 border-r-2 border-[#00D4D4]' : ''
                              }`}
                            >
                              <span className="text-lg flex-shrink-0">{country.flag}</span>
                              <div className="flex-1 min-w-0">
                                <div className="text-sm font-medium text-gray-900 truncate">{country.name}</div>
                                <div className="text-xs text-gray-500">{country.dialCode}</div>
                              </div>
                              {country.code === formData.country && (
                                <svg className="w-4 h-4 text-[#00D4D4] flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                </svg>
                              )}
                            </button>
                            ))
                          )}
                        </div>
                      </div>
                    </>
                  )}
                </div>
                
                {/* Phone Number Input */}
                <div className="flex-1 relative">
                  <input
                    id="phoneNumber"
                    name="phoneNumber"
                    type="tel"
                    required
                    className="w-full px-3 py-3 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-white rounded-r-lg focus:ring-2 focus:ring-[#00D4D4] focus:border-[#00D4D4] outline-none transition-all duration-300 hover:shadow-md focus:shadow-lg placeholder-gray-500 dark:placeholder-gray-400"
                    placeholder={formData.country === 'US' || formData.country === 'CA' ? '(555) 123-4567' : '1234567890'}
                    value={formData.phoneNumber}
                    onChange={handleInputChange}
                    onFocus={() => setShowCountryDropdown(false)}
                  />
                </div>
              </div>
              <p className="mt-2 text-xs text-gray-500">
                We'll use this to verify your identity
              </p>
            </div>

            <div className="animate-input-float" style={{ animationDelay: '1.9s' }}>
  <label htmlFor="password" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
    Password
  </label>
  <div className="relative">
    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
      <svg className={`h-5 w-5 transition-colors duration-200 ${
        passwordStrength.score >= 4 ? 'text-green-500' :
        passwordStrength.score >= 3 ? 'text-yellow-500' :
        passwordStrength.score >= 2 ? 'text-orange-500' :
        formData.password ? 'text-red-500' : 'text-gray-400'
      }`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
      </svg>
    </div>
    <input
      id="password"
      name="password"
      type={showPassword ? "text" : "password"}
      required
      className={`w-full pl-10 pr-12 py-3 border rounded-lg focus:ring-2 focus:ring-[#00D4D4] focus:border-[#00D4D4] outline-none transition-all duration-200 bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 ${
        passwordStrength.score >= 4 ? 'border-green-500 bg-green-50 dark:bg-green-900/20 dark:border-green-400' :
        passwordStrength.score >= 3 ? 'border-yellow-500 bg-yellow-50 dark:bg-yellow-900/20 dark:border-yellow-400' :
        passwordStrength.score >= 2 ? 'border-orange-500 bg-orange-50 dark:bg-orange-900/20 dark:border-orange-400' :
        formData.password && passwordStrength.score < 2 ? 'border-red-500 bg-red-50 dark:bg-red-900/20 dark:border-red-400' :
        'border-gray-300 dark:border-gray-600'
      }`}
      placeholder="Create a strong password"
      value={formData.password}
      onChange={handleInputChange}
    />
   
    <div className="absolute inset-y-0 right-0 flex items-center pr-3">
      <button
        type="button"
        className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 hover:bg-opacity-70 rounded transition-all duration-200 focus:outline-none focus:ring-1 focus:ring-[#00D4D4]"
        onClick={() => setShowPassword(!showPassword)}
        title={showPassword ? "Hide password" : "Show password"}
      >
        {showPassword ? (
          <svg className="h-4 w-4 text-gray-500 hover:text-gray-700 transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 11-4.243-4.243m4.242 4.242L9.88 9.88" />
          </svg>
        ) : (
          <svg className="h-4 w-4 text-gray-500 hover:text-gray-700 transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
          </svg>
        )}
      </button>
    </div>
  </div>

  {/* Password Strength Progress Bar */}
  {formData.password && (
    <div className="mt-3 space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-sm text-gray-600">Password Strength</span>
        <span className={`text-sm font-medium transition-colors duration-300 ${
          passwordStrength.score >= 4 ? 'text-green-600' :
          passwordStrength.score >= 3 ? 'text-yellow-600' :
          passwordStrength.score >= 2 ? 'text-orange-600' :
          'text-red-600'
        }`}>
          {passwordStrength.label}
        </span>
      </div>
      
      {/* Multi-colored Progress Bar */}
      <div className="w-full bg-gray-200 rounded-full h-2 overflow-hidden">
        <div className="h-full flex transition-all duration-500 ease-out">
          {/* Segment 1 - Weak */}
          <div className={`flex-1 transition-all duration-300 ${
            passwordStrength.score >= 1 ? 'bg-red-500' : 'bg-transparent'
          }`}></div>
          {/* Segment 2 - Fair */}
          <div className={`flex-1 transition-all duration-300 delay-100 ${
            passwordStrength.score >= 2 ? 'bg-orange-500' : 'bg-transparent'
          }`}></div>
          {/* Segment 3 - Good */}
          <div className={`flex-1 transition-all duration-300 delay-200 ${
            passwordStrength.score >= 3 ? 'bg-yellow-500' : 'bg-transparent'
          }`}></div>
          {/* Segment 4 - Strong */}
          <div className={`flex-1 transition-all duration-300 delay-300 ${
            passwordStrength.score >= 4 ? 'bg-green-500' : 'bg-transparent'
          }`}></div>
          {/* Segment 5 - Very Strong */}
          <div className={`flex-1 transition-all duration-300 delay-400 ${
            passwordStrength.score >= 5 ? 'bg-emerald-500' : 'bg-transparent'
          }`}></div>
        </div>
      </div>
      
      {/* Password Requirements Checklist */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 mt-3 text-xs">
        {passwordStrength.checks.map((check, index) => (
          <div key={index} className={`flex items-center space-x-2 transition-all duration-200 ${
            check.passed ? 'text-green-600' : 'text-gray-500'
          }`}>
            <div className={`w-4 h-4 rounded-full flex items-center justify-center transition-all duration-200 ${
              check.passed ? 'bg-green-100' : 'bg-gray-100'
            }`}>
              {check.passed ? (
                <svg className="w-3 h-3 text-green-600" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                </svg>
              ) : (
                <div className="w-2 h-2 rounded-full bg-gray-400"></div>
              )}
            </div>
            <span className={`${check.passed ? 'font-medium' : ''}`}>{check.text}</span>
          </div>
        ))}
      </div>
    </div>
  )}
</div>

{/* Champ Confirm Password corrigé également */}
<div>
  <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
    Confirm Password
  </label>
  <div className="relative">
    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
      <svg className={`h-5 w-5 transition-colors duration-200 ${
        formData.confirmPassword && formData.password === formData.confirmPassword ? 'text-green-500' : 'text-gray-400'
      }`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
      </svg>
    </div>
    <input
      id="confirmPassword"
      name="confirmPassword"
      type={showConfirmPassword ? "text" : "password"}
      required
      className={`w-full pl-10 pr-12 py-3 border rounded-lg focus:ring-2 focus:ring-[#00D4D4] focus:border-[#00D4D4] outline-none transition-all duration-200 bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 ${
        formData.confirmPassword && formData.password === formData.confirmPassword ? 'border-green-500 bg-green-50 dark:bg-green-900/20 dark:border-green-400' :
        formData.confirmPassword && formData.password !== formData.confirmPassword ? 'border-red-500 bg-red-50 dark:bg-red-900/20 dark:border-red-400' :
        'border-gray-300 dark:border-gray-600'
      }`}
      placeholder="Confirm your password"
      value={formData.confirmPassword}
      onChange={handleInputChange}
    />
    {/* Icône de visibilité correctement centrée pour confirm password */}
    <div className="absolute inset-y-0 right-0 flex items-center pr-3">
      <button
        type="button"
        className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 hover:bg-opacity-70 rounded transition-all duration-200 focus:outline-none focus:ring-1 focus:ring-[#00D4D4]"
        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
        title={showConfirmPassword ? "Hide password" : "Show password"}
      >
        {showConfirmPassword ? (
          <svg className="h-4 w-4 text-gray-500 hover:text-gray-700 transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 11-4.243-4.243m4.242 4.242L9.88 9.88" />
          </svg>
        ) : (
          <svg className="h-4 w-4 text-gray-500 hover:text-gray-700 transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
          </svg>
        )}
      </button>
    </div>
  </div>
  
  {/* Message de validation pour confirm password */}
  {formData.confirmPassword && (
    <p className={`mt-2 text-sm transition-all duration-200 ${
      formData.password === formData.confirmPassword ? 'text-green-600' : 'text-red-600'
    }`}>
      {formData.password === formData.confirmPassword ? 
        '✓ Passwords match' : 
        '✗ Passwords do not match'
      }
    </p>
  )}
</div>

            <div className="flex items-start">
              <input
                id="agreeToTerms"
                name="agreeToTerms"
                type="checkbox"
                required
                className="h-4 w-4 text-[#00D4D4] focus:ring-[#00D4D4] border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 rounded mt-1"
                checked={formData.agreeToTerms}
                onChange={handleInputChange}
              />
              <label htmlFor="agreeToTerms" className="ml-2 block text-sm text-gray-700 dark:text-gray-300">
                I agree to the{' '}
                <a href="#" className="text-[#00D4D4] hover:underline">Terms of Service</a>
                {' '}and{' '}
                <a href="#" className="text-[#00D4D4] hover:underline">Privacy Policy</a>
              </label>
            </div>

            <button
              type="submit"
              disabled={isLoading || emailValidation.isValid === false}
              className="w-full flex justify-center py-3 px-4 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-[#00D4D4] hover:bg-[#00B8B8] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#00D4D4] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? (
                <div className="flex items-center">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  Creating Account...
                </div>
              ) : (
                'Create Your Account →'
              )}
            </button>
          </form>

          {/* Enterprise Security Notice */}
          <div className="bg-[#E6F7FF] border border-[#BAE6FD]  mt-2 rounded-lg p-4">
            <div className="flex items-start space-x-3">
              <div className="flex-shrink-0">
                <svg className="w-5 h-5 text-[#0284C7] mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd" />
                </svg>
              </div>
              <div className="text-sm">
                <p className="font-medium text-[#0284C7] mb-1">Enterprise Security</p>
                <p className="text-gray-700">
                  Your account will be protected by multi-factor authentication and enterprise-grade security protocols.
                </p>
              </div>
            </div>
          </div>

            <div className="text-center text-gray-600 text-sm">
              Already have an account?{' '}
              <Link to="/signin" className="text-[#00D4D4] hover:underline font-medium">
                Sign In
              </Link>
            </div>
          </div>
        ) : (
          <EmailVerificationForm />
        )}
      </div>

      {/* Thank You Success Modal */}
      {showThankYouModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white dark:bg-gray-800 rounded-2xl p-8 max-w-md w-full text-center animate-scale-in">
            {/* Success Icon */}
            <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6 animate-bounce-in">
              <svg className="w-10 h-10 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            
            {/* Thank You Message */}
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
              🎉 Thank you for verifying your email!
            </h2>
            
            <p className="text-gray-600 dark:text-gray-300 mb-6 leading-relaxed">
              Welcome to <strong>SamurAI Dojo</strong>! Your email has been successfully verified. Please log in to verify your phone number and complete your profile setup.
            </p>
            
            {/* Continue Button */}
            <button
              onClick={() => {
                setShowThankYouModal(false);
                setTimeout(() => {
                  // Smart redirection based on user verification status
                  const userData = JSON.parse(localStorage.getItem('userData') || localStorage.getItem('samurai_user_data') || '{}');
                  const user = userData.user || userData;
                  
                  console.log('🔄 Smart redirect - User data:', user);
                  
                  // Check verification status in order of priority
                  if (!user.emailVerified) {
                    console.log('📧 Redirecting to email verification');
                    navigate('/verify-email');
                  } else if (!user.phoneVerified) {
                    console.log('📱 Redirecting to phone verification');
                    navigate('/verify-phone');
                  } else if (user.legacyProfilingStatus?.isComplete === false) {
                    console.log('👤 Redirecting to profiling wizard');
                    navigate('/profiling/professional-identity');
                  } else {
                    console.log('🔐 All verified - redirecting to OTP verification');
                    navigate('/verify-otp');
                  }
                }, 300);
              }}
              className="w-full bg-[#00D4D4] hover:bg-[#00B8B8] text-white font-medium py-3 px-6 rounded-lg transition-all duration-300 transform hover:scale-105 animate-slide-up"
            >
              Continue Setup
            </button>
            
            {/* Additional Info */}
            <p className="text-sm text-gray-500 mt-4">
              Complete your phone verification and profile to get started
            </p>
          </div>
        </div>
      )}

      <style >{`
        .animate-fade-in {
          animation: fadeIn 0.3s ease-out;
        }
        .animate-scale-in {
          animation: scaleIn 0.4s ease-out;
        }
        .animate-bounce-in {
          animation: bounceIn 0.6s ease-out;
        }
        .animate-slide-up {
          animation: slideUp 0.5s ease-out;
        }
        
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        
        @keyframes scaleIn {
          from { 
            opacity: 0; 
            transform: scale(0.8) translateY(-20px); 
          }
          to { 
            opacity: 1; 
            transform: scale(1) translateY(0); 
          }
        }
        
        @keyframes bounceIn {
          0% { 
            opacity: 0; 
            transform: scale(0.3); 
          }
          50% { 
            opacity: 1; 
            transform: scale(1.1); 
          }
          100% { 
            opacity: 1; 
            transform: scale(1); 
          }
        }
        
        @keyframes slideUp {
          from { 
            opacity: 0; 
            transform: translateY(10px); 
          }
          to { 
            opacity: 1; 
            transform: translateY(0); 
          }
        }
      `}</style>
    </div>
  )
}

export default SignUpPage
