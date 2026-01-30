import React, { useState } from 'react';
import { useTheme } from '../../../contexts/ThemeContext';

const RolesStep = ({ formData, setFormData, user, validationErrors }) => {
  const { isDark } = useTheme();
  const [memberEmail, setMemberEmail] = useState('');
  const [memberRole, setMemberRole] = useState('viewer');
  const [domainError, setDomainError] = useState('');

  // Get user's email domain
  const getUserDomain = () => {
    if (!user?.email) return null;
    const emailParts = user.email.split('@');
    return emailParts.length === 2 ? emailParts[1] : null;
  };

  const userDomain = getUserDomain();

  const handleAddMember = async () => {
    setDomainError('');
    
    if (!memberEmail || !memberEmail.includes('@')) {
      setDomainError('Please enter a valid email address');
      return;
    }

    // Validate email domain matches user's domain
    const memberDomain = memberEmail.split('@')[1];
    if (userDomain && memberDomain !== userDomain) {
      setDomainError(`Only emails from ${userDomain} domain are allowed`);
      return;
    }

    // Check if email already added
    if (formData.teamMembers.find(m => m.email.toLowerCase() === memberEmail.toLowerCase())) {
      setDomainError('This email is already in the team members list');
      return;
    }

    // Check if user exists in the database
    try {
      const apiUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';
      const token = localStorage.getItem('token') || localStorage.getItem('samurai_auth_token');
      
      const response = await fetch(`${apiUrl}/users/check-email?email=${encodeURIComponent(memberEmail)}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      const data = await response.json();

      // Add member with proper status based on existence
      // 'inviting' for existing users, 'pending' for new users who need to register
      const memberStatus = (response.ok && data.exists) ? 'inviting' : 'pending';
      
      setFormData({
        ...formData,
        teamMembers: [...formData.teamMembers, { 
          email: memberEmail, 
          role: memberRole,
          status: memberStatus 
        }]
      });
      
      setMemberEmail('');
      setMemberRole('viewer');
      
    } catch (error) {
      console.error('Error checking user email:', error);
      setDomainError('Error validating email. Please try again.');
    }
  };

  const handleRemoveMember = (index) => {
    setFormData({
      ...formData,
      teamMembers: formData.teamMembers.filter((_, i) => i !== index)
    });
  };

  return (
    <div className="space-y-6">
      {/* Workspace Name */}
      <div>
        <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
          Workspace Name
        </label>
        <input
          type="text"
          value={formData.name}
          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
          placeholder="e.g., Marketing Team, Finance Professional"
          className={`w-full px-4 py-3 rounded-lg border ${
            isDark ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400' : 'bg-white border-gray-300 text-gray-900 placeholder-gray-500'
          } focus:outline-none focus:ring-2 focus:ring-cyan-500`}
        />
      </div>

      {/* Industry & Country */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
            Industry <span className="text-cyan-500">*</span>
          </label>
          <select
            value={formData.industry}
            onChange={(e) => setFormData({ ...formData, industry: e.target.value })}
            className={`w-full px-4 py-3 rounded-lg border ${
              isDark ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300 text-gray-900'
            } focus:outline-none focus:ring-2 focus:ring-cyan-500`}
          >
            <option value="Healthcare">Healthcare</option>
            <option value="Finance">Finance</option>
            <option value="Technology">Technology</option>
            <option value="Retail">Retail</option>
            <option value="Manufacturing">Manufacturing</option>
            <option value="Education">Education</option>
          </select>
        </div>

        <div>
          <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
            Country <span className="text-cyan-500">*</span>
          </label>
          <select
            value={formData.country}
            onChange={(e) => setFormData({ ...formData, country: e.target.value })}
            className={`w-full px-4 py-3 rounded-lg border ${
              isDark ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300 text-gray-900'
            } focus:outline-none focus:ring-2 focus:ring-cyan-500`}
          >
            <option value="USA">USA</option>
            <option value="Canada">Canada</option>
            <option value="UK">UK</option>
            <option value="Germany">Germany</option>
            <option value="France">France</option>
            <option value="Australia">Australia</option>
          </select>
        </div>
      </div>

      {/* Team Members & Roles */}
      <div>
        <label className={`block text-sm font-medium mb-3 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
          Team Members & Roles
        </label>

        {/* Current User */}
        <div className={`flex items-center gap-3 p-4 rounded-lg border mb-4 ${
          isDark ? 'bg-gray-700/50 border-cyan-500/30' : 'bg-gray-50 border-gray-200'
        }`}>
          <div className="w-10 h-10 rounded-full bg-gradient-to-r from-cyan-500 to-blue-600 flex items-center justify-center text-white font-semibold text-lg shadow-lg">
            {user?.firstName ? user.firstName.charAt(0).toUpperCase() : user?.email?.charAt(0).toUpperCase() || 'U'}
          </div>
          <div className="flex-1">
            <div className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
              {user?.firstName && user?.lastName 
                ? `${user.firstName} ${user.lastName} (You)` 
                : user?.email?.split('@')[0] + ' (You)'}
            </div>
            <div className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
              {user?.email || 'user@company.com'}
            </div>
          </div>
          <span className={`px-3 py-1 rounded-md text-xs font-medium ${
            isDark ? 'bg-cyan-600 text-white' : 'bg-cyan-100 text-cyan-700'
          }`}>
            Admin
          </span>
        </div>

        {/* Added Members */}
        {formData.teamMembers.map((member, idx) => (
          <div key={idx} className={`flex items-center gap-3 p-4 rounded-lg border mb-2 ${
            member.status === 'pending'
              ? isDark ? 'bg-amber-900/20 border-amber-700/50' : 'bg-amber-50 border-amber-200'
              : member.status === 'inviting'
              ? isDark ? 'bg-blue-900/20 border-blue-700/50' : 'bg-blue-50 border-blue-200'
              : isDark ? 'bg-gray-700/50 border-gray-600' : 'bg-gray-50 border-gray-200'
          }`}>
            <div className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-semibold text-lg ${
              member.status === 'pending' ? 'bg-amber-500' : member.status === 'inviting' ? 'bg-blue-500' : 'bg-gray-500'
            }`}>
              {member.email[0].toUpperCase()}
            </div>
            <div className="flex-1">
              <div className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                {member.email}
              </div>
              {member.status === 'inviting' && (
                <div className="flex items-center gap-1 text-xs text-blue-600 dark:text-blue-400 mt-0.5">
                  <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M3 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1z" clipRule="evenodd" />
                  </svg>
                  User will be notified
                </div>
              )}
              {member.status === 'pending' && (
                <div className="flex items-center gap-1 text-xs text-amber-600 dark:text-amber-400 mt-0.5">
                  <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z" clipRule="evenodd" />
                  </svg>
                  Invitation email will be sent
                </div>
              )}
            </div>
            <span className={`px-3 py-1 rounded-md text-xs font-medium capitalize ${
              member.status === 'pending'
                ? isDark ? 'bg-amber-600/30 text-amber-300 border border-amber-500/30' : 'bg-amber-100 text-amber-700 border border-amber-300'
                : member.status === 'inviting'
                ? isDark ? 'bg-blue-600/30 text-blue-300 border border-blue-500/30' : 'bg-blue-100 text-blue-700 border border-blue-300'
                : isDark ? 'bg-gray-600 text-gray-300' : 'bg-gray-200 text-gray-700'
            }`}>
              {member.role}
            </span>
            {member.status === 'inviting' && (
              <span className={`px-2 py-1 rounded-md text-xs font-medium ${
                isDark ? 'bg-blue-600 text-white' : 'bg-blue-500 text-white'
              }`}>
                📧 Inviting
              </span>
            )}
            {member.status === 'pending' && (
              <span className={`px-2 py-1 rounded-md text-xs font-medium ${
                isDark ? 'bg-amber-600 text-white' : 'bg-amber-500 text-white'
              }`}>
                ⏳ Pending
              </span>
            )}
            {member.status === 'validated' && (
              <span className={`px-2 py-1 rounded-md text-xs font-medium ${
                isDark ? 'bg-green-600 text-white' : 'bg-green-500 text-white'
              }`}>
                ✓ Validated
              </span>
            )}
            <button
              onClick={() => handleRemoveMember(idx)}
              className="text-red-500 hover:text-red-600 text-2xl leading-none"
            >
              ×
            </button>
          </div>
        ))}

        {/* Invite Team Members */}
        <div className={`p-4 rounded-lg border ${
          isDark ? 'bg-gray-700/30 border-cyan-500/30' : 'bg-gray-50 border-gray-200'
        }`}>
          <div className={`text-sm font-medium mb-3 ${isDark ? 'text-white' : 'text-gray-900'}`}>
            Invite Team Members
          </div>
          <div className="flex gap-2">
            <input
              type="email"
              value={memberEmail}
              onChange={(e) => {
                setMemberEmail(e.target.value);
                setDomainError('');
              }}
              onKeyPress={(e) => e.key === 'Enter' && handleAddMember()}
              placeholder="Enter team member email..."
              className={`flex-1 px-3 py-2 rounded-lg border ${
                domainError 
                  ? 'border-red-500 focus:ring-red-500' 
                  : isDark 
                    ? 'border-gray-600 focus:ring-cyan-500' 
                    : 'border-gray-300 focus:ring-cyan-500'
              } ${
                isDark ? 'bg-gray-700 text-white placeholder-gray-400' : 'bg-white text-gray-900 placeholder-gray-500'
              } focus:outline-none focus:ring-2 text-sm`}
            />
            <select
              value={memberRole}
              onChange={(e) => setMemberRole(e.target.value)}
              className={`px-3 py-2 rounded-lg border ${
                isDark ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300 text-gray-900'
              } focus:outline-none text-sm`}
            >
              <option value="viewer">Viewer</option>
              <option value="editor">Editor</option>
              <option value="admin">Admin</option>
            </select>
            <button
              onClick={handleAddMember}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                isDark ? 'bg-cyan-600 hover:bg-cyan-700 text-white' : 'bg-cyan-500 hover:bg-cyan-600 text-white'
              }`}
            >
              Add
            </button>
          </div>
          
          {/* Domain Error Message */}
          {domainError && (
            <div className="flex items-center gap-2 mt-2 text-xs text-red-500">
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
              </svg>
              {domainError}
            </div>
          )}
          
          <p className={`text-xs mt-2 ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>
            Hint: Use your organization domain {userDomain && `(${userDomain})`}
          </p>
        </div>
      </div>
    </div>
  );
};

export default RolesStep;
