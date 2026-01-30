import React, { useState, useEffect } from 'react';
import { useTheme } from '../../contexts/ThemeContext';
import { showSuccess, showError } from '../../utils/toast';
import { useAuthStore } from '../../store/authStore';
import CertificateDialog from '../../components/Settings/CertificateDialog';
import { Pencil } from 'lucide-react';

const ProfessionalIdentityTab = ({ user, profile }) => {
  const { isDark } = useTheme();
  const [isEditing, setIsEditing] = useState(false);
  const [profilePhoto, setProfilePhoto] = useState(null);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [showCertDialog, setShowCertDialog] = useState(false);
  
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    jobTitle: '',
    email: '',
    experienceLevel: '5-10 years',
    decisionAuthority: 'Manager',
    certifications: [],
    companyName: '',
    industry: '', // No hardcoded defaults - load from database
    department: '',
    region: '', // No hardcoded defaults - load from database
    location: '' // No hardcoded defaults - load from database
  });

  useEffect(() => {
    // Load existing profile picture
    if (user?.profilePicture) {
      setProfilePhoto(user.profilePicture);
    }
    
    if (user) {
      // Extract company info - SAME AS ProductSearchPage
      const emailDomain = user.email?.split('@')[1];
      const companyFromDomain = emailDomain 
        ? emailDomain.split('.')[0].charAt(0).toUpperCase() + emailDomain.split('.')[0].slice(1)
        : '';
      
      // Use exact same field names as ProductSearchPage and backend UserProfile model
      // Priority: profile.jobTitle > user.professionalProfile.role > empty
      const jobTitle = profile?.jobTitle || user?.professionalProfile?.role || '';
      
      console.log('📋 Settings - Loading data from database:', {
        'user.email': user.email,
        'user.company.name': user.company?.name,
        'user.company.industry': user.company?.industry,
        'user.company.domain': user.company?.domain,
        'user.industryProfile.industry': user?.industryProfile?.industry,
        'user.industryProfile.region': user?.industryProfile?.region,
        'user.industryProfile.country': user?.industryProfile?.country,
        'profile': profile,
        'profile.industry': profile?.industry,
        'profile.region': profile?.region,
        'profile.country': profile?.country,
        'profile.jobTitle': profile?.jobTitle,
        'profile.selectedStandards': profile?.selectedStandards
      });
      
      const loadedData = {
        firstName: user.firstName || '',
        lastName: user.lastName || '',
        jobTitle: jobTitle,
        email: user.email || '',
        experienceLevel: profile?.experienceLevel || '5-10 years',
        decisionAuthority: profile?.decisionAuthority || 'Manager',
        certifications: profile?.certifications || profile?.selectedStandards || [],
        companyName: user.company?.name || profile?.companyName || companyFromDomain || '',
        industry: profile?.industry || user.company?.industry || user?.industryProfile?.industry || '',
        department: profile?.department || '',
        region: profile?.region || user?.industryProfile?.region || '',
        location: profile?.country || user?.industryProfile?.country || ''
      };
      
      console.log('✅ Settings - Loaded formData:', loadedData);
      setFormData(loadedData);
    }
  }, [user, profile]);

  const handleInputChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handlePhotoUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      showError('Please select a valid image file (JPG, PNG, GIF, etc.)');
      e.target.value = ''; // Reset file input
      return;
    }

    // Validate file size (max 3MB - base64 encoding increases size by ~33%)
    const maxSizeMB = 3;
    const maxSizeBytes = maxSizeMB * 1024 * 1024;
    if (file.size > maxSizeBytes) {
      const fileSizeMB = (file.size / (1024 * 1024)).toFixed(2);
      showError(`Image too large (${fileSizeMB}MB). Please choose an image smaller than ${maxSizeMB}MB.`);
      e.target.value = ''; // Reset file input
      return;
    }

    setIsUploadingPhoto(true);
    const reader = new FileReader();
    
    reader.onloadend = async () => {
      try {
        const { token } = useAuthStore.getState();
        const apiUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';
        
        // Upload to backend
        const response = await fetch(`${apiUrl}/user/profile-picture`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({ profilePicture: reader.result })
        });

        // Check for 413 error (payload too large)
        if (response.status === 413) {
          showError('Image too large for upload. Please choose a smaller image (under 3MB).');
          e.target.value = ''; // Reset file input
          setIsUploadingPhoto(false);
          return;
        }

        const data = await response.json();

        if (response.ok && data.status === 'success') {
          setProfilePhoto(reader.result);
          
          // Update authStore with new user data
          const { setAuth } = useAuthStore.getState();
          setAuth({
            user: data.data.user,
            profile: data.data.user.profile,
            workspaces: useAuthStore.getState().workspaces,
            token: token,
            refreshToken: useAuthStore.getState().refreshToken
          });
          
          showSuccess('Profile picture updated successfully!');
        } else {
          throw new Error(data.message || 'Failed to upload picture');
        }
      } catch (error) {
        console.error('Upload error:', error);
        // Better error message for network/server errors
        if (error.message.includes('413') || error.message.toLowerCase().includes('too large')) {
          showError('Image too large. Please choose a smaller image (under 3MB).');
        } else {
          showError(`Failed to upload picture: ${error.message}`);
        }
        e.target.value = ''; // Reset file input on error
      } finally {
        setIsUploadingPhoto(false);
      }
    };
    
    reader.readAsDataURL(file);
  };

  const handleAddCertification = (certName) => {
    if (certName && !formData.certifications.includes(certName)) {
      setFormData(prev => ({
        ...prev,
        certifications: [...prev.certifications, certName]
      }));
    }
  };

  const handleRemoveCertification = (cert) => {
    setFormData(prev => ({
      ...prev,
      certifications: prev.certifications.filter(c => c !== cert)
    }));
  };

  const handleSaveChanges = async () => {
    try {
      const { token, setAuth } = useAuthStore.getState();
      const apiUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';
      
      if (!token) {
        showError('Not authenticated. Please login again.');
        return;
      }
      
      console.log('💾 Saving profile data:', formData);
      
      // Prepare payload matching backend exactly
      const payload = {
        firstName: formData.firstName,
        lastName: formData.lastName,
        jobTitle: formData.jobTitle,
        companyName: formData.companyName,
        region: formData.region,
        industry: formData.industry,
        country: formData.location,
        selectedStandards: formData.certifications,
        profilePicture: profilePhoto,
        profileCompleted: true,
        profilingStatus: 'completed'
      };

      console.log('📤 Sending payload to /api/user/complete-profile');

      // Save to database
      const response = await fetch(`${apiUrl}/user/complete-profile`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });

      const data = await response.json();
      console.log('📥 Save response:', data);

      if (response.ok && data.status === 'success') {
        // Fetch fresh data from database (no localStorage)
        console.log('🔄 Fetching fresh data from database...');
        
        const userResponse = await fetch(`${apiUrl}/auth/me`, {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
        
        const userData = await userResponse.json();
        console.log('✅ Fresh data from database:', userData);
        
        if (userResponse.ok && userData.status === 'success') {
          // Update store with fresh database data (this updates the persisted cache)
          setAuth({
            user: userData.data.user,
            profile: userData.data.profile,
            workspaces: userData.data.workspaces || [],
            token: token,
            refreshToken: useAuthStore.getState().refreshToken
          });
          
          console.log('✅ Store updated with fresh database data');
          setIsEditing(false);
          showSuccess('Profile updated successfully!');
          
          // Small delay to show the updated data
          setTimeout(() => window.location.reload(), 800);
        } else {
          throw new Error('Failed to fetch updated data');
        }
      } else {
        console.error('❌ Save failed:', data);
        throw new Error(data.message || 'Failed to update profile');
      }
    } catch (error) {
      console.error('❌ Save error:', error);
      showError(`Failed to update profile: ${error.message}`);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Professional Information */}
      <div className={`p-6 rounded-xl border ${
        isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'
      }`}>
        <div className="flex items-center justify-between mb-6">
          <h3 className={`text-lg font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
            Professional Information
          </h3>
          <button
            onClick={() => setIsEditing(!isEditing)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-2 ${
              isDark
                ? 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            {isEditing ? (
              'Cancel'
            ) : (
              <>
                <Pencil className="w-4 h-4" />
                Edit
              </>
            )}
          </button>
        </div>

        {/* Profile Photo */}
        <div className="mb-6">
          <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
            Profile Photo
          </label>
          <div className="flex items-center gap-4">
            <div className="relative w-20 h-20 rounded-full bg-gradient-to-br from-cyan-400 to-blue-500 flex items-center justify-center text-white text-2xl font-semibold overflow-hidden ring-4 ring-cyan-500/20">
              {profilePhoto ? (
                <img src={profilePhoto} alt="Profile" className="w-full h-full object-cover" />
              ) : (
                `${formData.firstName.charAt(0) || 'U'}${formData.lastName.charAt(0) || 'S'}`
              )}
              {isUploadingPhoto && (
                <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center">
                  <div className="animate-spin rounded-full h-6 w-6 border-2 border-white border-t-transparent"></div>
                </div>
              )}
            </div>
            <div className="flex-1">
              <p className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'} mb-2`}>
                Upload a professional headshot (Max 5MB)
              </p>
              <div className="flex gap-2">
                <label className={`px-3 py-1.5 bg-cyan-500 text-white text-sm font-medium rounded-lg cursor-pointer hover:bg-cyan-600 transition-colors ${(!isEditing || isUploadingPhoto) && 'opacity-50 pointer-events-none'}`}>
                  {isUploadingPhoto ? 'Uploading...' : 'Upload Photo'}
                  <input 
                    type="file" 
                    accept="image/*" 
                    onChange={handlePhotoUpload} 
                    className="hidden" 
                    disabled={!isEditing || isUploadingPhoto} 
                  />
                </label>
                {profilePhoto && (
                  <button
                    onClick={async () => {
                      setProfilePhoto(null);
                      // Also remove from backend
                      try {
                        const { token } = useAuthStore.getState();
                        const apiUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';
                        await fetch(`${apiUrl}/user/profile-picture`, {
                          method: 'POST',
                          headers: {
                            'Content-Type': 'application/json',
                            'Authorization': `Bearer ${token}`
                          },
                          body: JSON.stringify({ profilePicture: null })
                        });
                      } catch (error) {
                        console.error('Error removing picture:', error);
                      }
                    }}
                    disabled={!isEditing || isUploadingPhoto}
                    className={`px-3 py-1.5 text-sm font-medium rounded-lg transition-colors ${isDark ? 'text-gray-400 hover:text-white hover:bg-gray-700' : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'} disabled:opacity-50 disabled:cursor-not-allowed`}
                  >
                    Remove
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Full Name */}
        <div className="mb-4">
          <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
            Full name
          </label>
          <input
            type="text"
            value={`${formData.firstName} ${formData.lastName}`}
            onChange={(e) => {
              const names = e.target.value.split(' ');
              handleInputChange('firstName', names[0] || '');
              handleInputChange('lastName', names.slice(1).join(' ') || '');
            }}
            disabled={!isEditing}
            className={`w-full px-4 py-2.5 rounded-lg border transition-colors ${
              isDark
                ? 'bg-gray-700 border-gray-600 text-white disabled:bg-gray-800'
                : 'bg-white border-gray-300 text-gray-900 disabled:bg-gray-50'
            } focus:outline-none focus:ring-2 focus:ring-cyan-500`}
          />
        </div>

        {/* Job Title */}
        <div className="mb-4">
          <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
            Job Title
          </label>
          <input
            type="text"
            value={formData.jobTitle}
            onChange={(e) => handleInputChange('jobTitle', e.target.value)}
            disabled={!isEditing}
            className={`w-full px-4 py-2.5 rounded-lg border transition-colors ${
              isDark
                ? 'bg-gray-700 border-gray-600 text-white disabled:bg-gray-800'
                : 'bg-white border-gray-300 text-gray-900 disabled:bg-gray-50'
            } focus:outline-none focus:ring-2 focus:ring-cyan-500`}
          />
        </div>

        {/* Email with verification badge */}
        <div className="mb-4">
          <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
            Email
          </label>
          <div className={`flex items-center gap-2 px-4 py-2.5 rounded-lg border ${
            isDark ? 'bg-gray-800 border-gray-600' : 'bg-gray-50 border-gray-300'
          }`}>
            <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
            </svg>
            <span className={`flex-1 ${isDark ? 'text-white' : 'text-gray-900'}`}>
              {formData.email}
            </span>
            <svg className="w-5 h-5 text-cyan-500" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
            </svg>
          </div>
          <p className={`text-xs mt-1 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
            ⓘ Verified via smart detection
          </p>
        </div>

        {/* Experience Level */}
        <div className="mb-4">
          <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
            Experience Level
          </label>
          <select
            value={formData.experienceLevel}
            onChange={(e) => handleInputChange('experienceLevel', e.target.value)}
            disabled={!isEditing}
            className={`w-full px-4 py-2.5 rounded-lg border transition-colors ${
              isDark
                ? 'bg-gray-700 border-gray-600 text-white disabled:bg-gray-800'
                : 'bg-white border-gray-300 text-gray-900 disabled:bg-gray-50'
            } focus:outline-none focus:ring-2 focus:ring-cyan-500`}
          >
            <option>0-2 years</option>
            <option>3-5 years</option>
            <option>5-10 years</option>
            <option>10+ years</option>
          </select>
          <p className={`text-xs mt-1 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
            ⓘ Years of experience in current role
          </p>
        </div>

        {/* Decision Authority */}
        <div className="mb-4">
          <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
            Decision Authority
          </label>
          <select
            value={formData.decisionAuthority}
            onChange={(e) => handleInputChange('decisionAuthority', e.target.value)}
            disabled={!isEditing}
            className={`w-full px-4 py-2.5 rounded-lg border transition-colors ${
              isDark
                ? 'bg-gray-700 border-gray-600 text-white disabled:bg-gray-800'
                : 'bg-white border-gray-300 text-gray-900 disabled:bg-gray-50'
            } focus:outline-none focus:ring-2 focus:ring-cyan-500`}
          >
            <option>Individual Contributor</option>
            <option>Team Lead</option>
            <option>Manager</option>
            <option>Director</option>
            <option>Executive</option>
          </select>
          <p className={`text-xs mt-1 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
            ⓘ Role in technology decision making
          </p>
        </div>

        {/* Professional Certifications */}
        <div>
          <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
            Professional Certifications
          </label>
          <div className="flex flex-wrap gap-2 mb-2">
            {formData.certifications.map((cert, index) => (
              <span
                key={index}
                className={`px-3 py-1.5 rounded-md text-sm font-medium flex items-center gap-1 ${
                  isDark ? 'bg-cyan-600 text-white' : 'bg-cyan-100 text-cyan-700'
                }`}
              >
                {cert}
                {isEditing && (
                  <button
                    onClick={() => handleRemoveCertification(cert)}
                    className="ml-1 hover:text-red-500"
                  >
                    ×
                  </button>
                )}
              </span>
            ))}
            {isEditing && (
              <button
                onClick={() => setShowCertDialog(true)}
                className={`px-3 py-1.5 rounded-md text-sm font-medium border-2 border-dashed transition-colors ${
                  isDark
                    ? 'border-gray-600 text-gray-400 hover:border-cyan-500 hover:text-cyan-500'
                    : 'border-gray-300 text-gray-600 hover:border-cyan-500 hover:text-cyan-500'
                }`}
              >
                + Add Certification
              </button>
            )}
          </div>
          <p className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
            ⓘ Professional certifications and qualifications
          </p>
        </div>
      </div>

      {/* Organization Information */}
      <div className={`p-6 rounded-xl border ${
        isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'
      }`}>
        <h3 className={`text-lg font-semibold mb-6 ${isDark ? 'text-white' : 'text-gray-900'}`}>
          Organization Information
        </h3>

        {/* Company Name with auto-detection badge */}
        <div className="mb-4">
          <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
            Company Name
          </label>
          <div className={`flex items-center gap-2 px-4 py-2.5 rounded-lg border ${
            isDark ? 'bg-gray-700 border-gray-600' : 'bg-white border-gray-300'
          }`}>
            <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
            </svg>
            <span className={`flex-1 ${isDark ? 'text-white' : 'text-gray-900'}`}>
              {formData.companyName}
            </span>
            <svg className="w-5 h-5 text-cyan-500" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
            </svg>
          </div>
          <p className={`text-xs mt-1 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
            ⓘ Smart detection from email domain
          </p>
        </div>

        {/* Industry */}
        <div className="mb-4">
          <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
            Industry
          </label>
          <select
            value={formData.industry}
            onChange={(e) => handleInputChange('industry', e.target.value)}
            disabled={!isEditing}
            className={`w-full px-4 py-2.5 rounded-lg border transition-colors ${
              isDark
                ? 'bg-gray-700 border-gray-600 text-white disabled:bg-gray-800'
                : 'bg-white border-gray-300 text-gray-900 disabled:bg-gray-50'
            } focus:outline-none focus:ring-2 focus:ring-cyan-500`}
          >
            <option>Healthcare</option>
            <option>Finance</option>
            <option>Technology</option>
            <option>Retail</option>
            <option>Manufacturing</option>
            <option>Education</option>
            <option>Government</option>
          </select>
          <p className={`text-xs mt-1 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
            ⓘ Editable industry classification
          </p>
        </div>

        {/* Department */}
        <div className="mb-4">
          <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
            Department/Organization
          </label>
          <input
            type="text"
            value={formData.department}
            onChange={(e) => handleInputChange('department', e.target.value)}
            disabled={!isEditing}
            className={`w-full px-4 py-2.5 rounded-lg border transition-colors ${
              isDark
                ? 'bg-gray-700 border-gray-600 text-white disabled:bg-gray-800'
                : 'bg-white border-gray-300 text-gray-900 disabled:bg-gray-50'
            } focus:outline-none focus:ring-2 focus:ring-cyan-500`}
          />
          <p className={`text-xs mt-1 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
            ⓘ Editable organization unit
          </p>
        </div>

        {/* Region */}
        <div className="mb-4">
          <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
            Region
          </label>
          <div className={`flex items-center gap-2 px-4 py-2.5 rounded-lg border ${
            isDark ? 'bg-gray-700 border-gray-600' : 'bg-white border-gray-300'
          }`}>
            <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span className={`flex-1 ${isDark ? 'text-white' : 'text-gray-900'}`}>
              {formData.region}
            </span>
          </div>
          <p className={`text-xs mt-1 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
            ⓘ Editable regional information
          </p>
        </div>

        {/* Location */}
        <div className="mb-4">
          <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
            Location
          </label>
          <div className={`flex items-center gap-2 px-4 py-2.5 rounded-lg border ${
            isDark ? 'bg-gray-700 border-gray-600' : 'bg-white border-gray-300'
          }`}>
            <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
            <span className={`flex-1 ${isDark ? 'text-white' : 'text-gray-900'}`}>
              {formData.location}
            </span>
          </div>
          <p className={`text-xs mt-1 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
            ⓘ Editable location information
          </p>
        </div>
      </div>

      {/* Save Changes Button */}
      {isEditing && (
        <div className="lg:col-span-2">
          <button
            onClick={handleSaveChanges}
            className="w-full py-3 bg-cyan-500 hover:bg-cyan-600 text-white rounded-lg font-medium transition-colors flex items-center justify-center gap-2"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4" />
            </svg>
            Save Changes
          </button>
        </div>
      )}

      {/* Certificate Dialog */}
      <CertificateDialog
        isOpen={showCertDialog}
        onClose={() => setShowCertDialog(false)}
        onAddCertification={handleAddCertification}
        existingCertifications={formData.certifications}
      />
    </div>
  );
};

export default ProfessionalIdentityTab;
