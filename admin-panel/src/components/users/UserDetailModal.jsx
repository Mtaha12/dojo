import React, { useState, useEffect } from 'react';
import userService from '../../services/userService';

const UserDetailModal = ({ user, isOpen, onClose, onEditUser }) => {
  const [fullUserData, setFullUserData] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen && user?._id) {
      fetchFullUserData();
    }
  }, [isOpen, user?._id]);

  const fetchFullUserData = async () => {
    try {
      setLoading(true);
      const response = await userService.getUserById(user._id);
      if (response.success) {
        setFullUserData(response.data);
      }
    } catch (error) {
      console.error('Failed to fetch user details:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (date) => {
    if (!date) return 'Never';
    return new Date(date).toLocaleString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getRoleColor = (role) => {
    const colors = {
      superadmin: 'bg-red-100 text-red-800 dark:bg-red-900/50 dark:text-red-300',
      admin: 'bg-purple-100 text-purple-800 dark:bg-purple-900/50 dark:text-purple-300',
      user: 'bg-blue-100 text-blue-800 dark:bg-blue-900/50 dark:text-blue-300'
    };
    return colors[role] || colors.user;
  };

  if (!isOpen) return null;

  const userData = fullUserData || user;

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-200">
      <div className="bg-white dark:bg-gray-800 rounded-2xl max-w-5xl w-full max-h-[90vh] overflow-y-auto animate-in zoom-in-95 duration-200 shadow-2xl border border-gray-200/50 dark:border-gray-700/50">
        {/* Header */}
        <div className="relative bg-gradient-to-r from-cyan-500/10 to-blue-500/10 dark:from-cyan-500/20 dark:to-blue-500/20 p-6 border-b border-gray-200/50 dark:border-gray-700/50">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-6">
              <div className="relative flex-shrink-0">
                {userData.profilePicture ? (
                  <img
                    className="h-20 w-20 rounded-2xl object-cover shadow-lg ring-4 ring-white/20 dark:ring-gray-700/50"
                    src={userData.profilePicture}
                    alt={`${userData.firstName} ${userData.lastName}`}
                  />
                ) : (
                  <div className="h-20 w-20 rounded-2xl bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center shadow-lg ring-4 ring-white/20 dark:ring-gray-700/50">
                    <span className="text-white font-bold text-2xl">
                      {userData.firstName?.[0]}{userData.lastName?.[0]}
                    </span>
                  </div>
                )}
                <div className={`absolute -bottom-2 -right-2 w-6 h-6 rounded-full border-3 border-white dark:border-gray-800 ${userData.isActive ? 'bg-green-500' : 'bg-red-500'}`}></div>
              </div>
              <div>
                <h2 className="text-3xl font-bold bg-gradient-to-r from-gray-900 to-gray-700 dark:from-white dark:to-gray-300 bg-clip-text text-transparent">
                  {userData.firstName} {userData.lastName}
                </h2>
                <p className="text-gray-600 dark:text-gray-400 text-lg font-medium">{userData.email}</p>
                <div className="flex items-center space-x-3 mt-3">
                  <span className={`inline-flex items-center px-3 py-1.5 text-sm font-semibold rounded-xl shadow-sm ${getRoleColor(userData.role)}`}>
                    <svg className="w-4 h-4 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
                    </svg>
                    {userData.role.charAt(0).toUpperCase() + userData.role.slice(1)}
                  </span>
                  <span className={`inline-flex items-center px-3 py-1.5 text-sm font-semibold rounded-xl shadow-sm ${userData.isActive ? 'bg-gradient-to-r from-green-500/20 to-emerald-500/20 text-green-300 border border-green-500/30' : 'bg-gradient-to-r from-red-500/20 to-rose-500/20 text-red-300 border border-red-500/30'}`}>
                    {userData.isActive ? (
                      <svg className="w-4 h-4 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    ) : (
                      <svg className="w-4 h-4 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M18.364 5.636L5.636 18.364m0-12.728L18.364 18.364" />
                      </svg>
                    )}
                    {userData.isActive ? 'Active' : 'Suspended'}
                  </span>
                </div>
              </div>
            </div>
            <div className="flex space-x-3">
              <button
                onClick={() => onEditUser(userData)}
                className="inline-flex items-center px-4 py-2.5 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-600 hover:to-blue-700 text-white font-medium rounded-xl shadow-lg hover:shadow-xl transition-all duration-200 transform hover:scale-105"
              >
                <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                </svg>
                Edit User
              </button>
              <button 
                onClick={onClose} 
                className="inline-flex items-center p-2.5 bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-600 dark:text-gray-400 rounded-xl transition-colors duration-200"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="p-6">
          {loading ? (
            <div className="space-y-6">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="animate-pulse">
                  <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-1/4 mb-2"></div>
                  <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-3/4"></div>
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Basic Information */}
              <div className="space-y-6">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Basic Information</h3>
                  <div className="space-y-3">
                    <div>
                      <label className="text-sm font-medium text-gray-500 dark:text-gray-400">Phone Number</label>
                      <p className="text-gray-900 dark:text-white">{userData.phoneNumber || 'Not provided'}</p>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-gray-500 dark:text-gray-400">Email Domain</label>
                      <p className="text-gray-900 dark:text-white">{userData.emailDomain}</p>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-gray-500 dark:text-gray-400">Authentication Provider</label>
                      <p className="text-gray-900 dark:text-white">{userData.authProvider}</p>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-gray-500 dark:text-gray-400">MFA Enabled</label>
                      <p className="text-gray-900 dark:text-white">{userData.mfaEnabled ? 'Yes' : 'No'}</p>
                    </div>
                  </div>
                </div>

                {/* Verification Status */}
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Verification Status</h3>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-gray-500 dark:text-gray-400">Email Verified</span>
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${userData.emailVerified ? 'bg-green-100 text-green-800 dark:bg-green-900/50 dark:text-green-300' : 'bg-red-100 text-red-800 dark:bg-red-900/50 dark:text-red-300'}`}>
                        {userData.emailVerified ? 'Verified' : 'Unverified'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-gray-500 dark:text-gray-400">Phone Verified</span>
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${userData.phoneVerified ? 'bg-green-100 text-green-800 dark:bg-green-900/50 dark:text-green-300' : 'bg-red-100 text-red-800 dark:bg-red-900/50 dark:text-red-300'}`}>
                        {userData.phoneVerified ? 'Verified' : 'Unverified'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Login Information */}
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Login Information</h3>
                  <div className="space-y-3">
                    <div>
                      <label className="text-sm font-medium text-gray-500 dark:text-gray-400">Last Login</label>
                      <p className="text-gray-900 dark:text-white">{formatDate(userData.lastLogin)}</p>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-gray-500 dark:text-gray-400">Login Attempts</label>
                      <p className="text-gray-900 dark:text-white">{userData.loginAttempts || 0}</p>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-gray-500 dark:text-gray-400">Account Created</label>
                      <p className="text-gray-900 dark:text-white">{formatDate(userData.createdAt)}</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Professional & Company Information */}
              <div className="space-y-6">
                {/* Company Information */}
                {userData.company && (
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Company Information</h3>
                    <div className="space-y-3">
                      <div>
                        <label className="text-sm font-medium text-gray-500 dark:text-gray-400">Company Name</label>
                        <p className="text-gray-900 dark:text-white">{userData.company.name || 'Not provided'}</p>
                      </div>
                      <div>
                        <label className="text-sm font-medium text-gray-500 dark:text-gray-400">Industry</label>
                        <p className="text-gray-900 dark:text-white">{userData.company.industry || 'Not provided'}</p>
                      </div>
                      <div>
                        <label className="text-sm font-medium text-gray-500 dark:text-gray-400">Company Size</label>
                        <p className="text-gray-900 dark:text-white">{userData.company.size || 'Not provided'}</p>
                      </div>
                      <div>
                        <label className="text-sm font-medium text-gray-500 dark:text-gray-400">Website</label>
                        <p className="text-gray-900 dark:text-white">{userData.company.website || 'Not provided'}</p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Professional Profile */}
                {userData.professionalProfile && (
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Professional Profile</h3>
                    <div className="space-y-3">
                      <div>
                        <label className="text-sm font-medium text-gray-500 dark:text-gray-400">Role</label>
                        <p className="text-gray-900 dark:text-white">{userData.professionalProfile.role || 'Not provided'}</p>
                      </div>
                      <div>
                        <label className="text-sm font-medium text-gray-500 dark:text-gray-400">Department</label>
                        <p className="text-gray-900 dark:text-white">{userData.professionalProfile.department || 'Not provided'}</p>
                      </div>
                      <div>
                        <label className="text-sm font-medium text-gray-500 dark:text-gray-400">Seniority Level</label>
                        <p className="text-gray-900 dark:text-white">{userData.professionalProfile.seniority || 'Not provided'}</p>
                      </div>
                      <div>
                        <label className="text-sm font-medium text-gray-500 dark:text-gray-400">Years of Experience</label>
                        <p className="text-gray-900 dark:text-white">{userData.professionalProfile.yearsOfExperience || 'Not provided'}</p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Permissions */}
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center">
                    <svg className="w-5 h-5 mr-2 text-cyan-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.031 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                    </svg>
                    Permissions
                  </h3>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {userData.permissions && userData.permissions.length > 0 ? (
                      userData.permissions.map((permission, index) => {
                        const [category, action] = permission.split(':');
                        const categoryColors = {
                          users: 'from-blue-500/20 to-cyan-500/20 border-blue-500/30 text-blue-300',
                          workspaces: 'from-green-500/20 to-emerald-500/20 border-green-500/30 text-green-300',
                          products: 'from-purple-500/20 to-violet-500/20 border-purple-500/30 text-purple-300',
                          vms: 'from-orange-500/20 to-red-500/20 border-orange-500/30 text-orange-300',
                          analytics: 'from-pink-500/20 to-rose-500/20 border-pink-500/30 text-pink-300',
                          system: 'from-gray-500/20 to-slate-500/20 border-gray-500/30 text-gray-300'
                        };
                        const colorClass = categoryColors[category] || categoryColors.system;
                        
                        return (
                          <span
                            key={permission}
                            className={`inline-flex items-center px-3 py-2 text-xs font-medium rounded-lg bg-gradient-to-r ${colorClass} border transition-all duration-200 hover:scale-105 animate-stagger`}
                            style={{ animationDelay: `${index * 50}ms` }}
                          >
                            <span className="capitalize">{category}</span>
                            <span className="mx-1">:</span>
                            <span className="font-semibold">{action}</span>
                          </span>
                        );
                      })
                    ) : (
                      <div className="col-span-full text-center py-8">
                        <svg className="w-12 h-12 text-gray-400 mx-auto mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                        </svg>
                        <p className="text-gray-500 dark:text-gray-400">No specific permissions assigned</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Suspension Information */}
          {!userData.isActive && (userData.suspensionReason || userData.suspendedAt) && (
            <div className="mt-6 p-4 bg-red-50 dark:bg-red-900/20 rounded-lg border border-red-200 dark:border-red-800">
              <h3 className="text-lg font-semibold text-red-800 dark:text-red-300 mb-2">Suspension Information</h3>
              <div className="space-y-2">
                {userData.suspensionReason && (
                  <div>
                    <label className="text-sm font-medium text-red-600 dark:text-red-400">Reason</label>
                    <p className="text-red-800 dark:text-red-300">{userData.suspensionReason}</p>
                  </div>
                )}
                {userData.suspendedAt && (
                  <div>
                    <label className="text-sm font-medium text-red-600 dark:text-red-400">Suspended At</label>
                    <p className="text-red-800 dark:text-red-300">{formatDate(userData.suspendedAt)}</p>
                  </div>
                )}
                {userData.suspendedUntil && (
                  <div>
                    <label className="text-sm font-medium text-red-600 dark:text-red-400">Suspended Until</label>
                    <p className="text-red-800 dark:text-red-300">{formatDate(userData.suspendedUntil)}</p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default UserDetailModal;
