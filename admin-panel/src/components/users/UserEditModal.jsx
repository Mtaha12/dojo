import React, { useState } from 'react';
import userService from '../../services/userService';
import ConfirmationDialog from '../common/ConfirmationDialog';

const UserEditModal = ({ user, isOpen, onClose, onUserUpdated }) => {
  const [formData, setFormData] = useState({
    firstName: user?.firstName || '',
    lastName: user?.lastName || '',
    email: user?.email || '',
    role: user?.role || 'user',
    permissions: user?.permissions || [],
    isActive: user?.isActive ?? true
  });
  const [loading, setLoading] = useState(false);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);

  const availablePermissions = [
    'users:read',
    'users:write', 
    'users:delete',
    'workspaces:read',
    'workspaces:write',
    'workspaces:delete',
    'products:read',
    'products:write',
    'products:delete',
    'vms:read',
    'vms:write',
    'vms:delete',
    'analytics:read',
    'system:admin'
  ];

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handlePermissionToggle = (permission) => {
    setFormData(prev => ({
      ...prev,
      permissions: prev.permissions.includes(permission)
        ? prev.permissions.filter(p => p !== permission)
        : [...prev.permissions, permission]
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      const response = await userService.updateUser(user._id, formData);
      if (response.success) {
        onUserUpdated(response.data);
        onClose();
      }
    } catch (error) {
      console.error('Failed to update user:', error);
      alert(error.message || 'Failed to update user');
    } finally {
      setLoading(false);
    }
  };

  const handleSuspend = async () => {
    try {
      setLoading(true);
      const response = await userService.suspendUser(user._id, 'Suspended via admin panel');
      if (response.success) {
        onUserUpdated(response.data);
        onClose();
      }
    } catch (error) {
      console.error('Failed to suspend user:', error);
      alert(error.message || 'Failed to suspend user');
    } finally {
      setLoading(false);
    }
  };

  const handleUnsuspend = async () => {
    try {
      setLoading(true);
      const response = await userService.unsuspendUser(user._id);
      if (response.success) {
        onUserUpdated(response.data);
        onClose();
      }
    } catch (error) {
      console.error('Failed to unsuspend user:', error);
      alert(error.message || 'Failed to unsuspend user');
    } finally {
      setLoading(false);
    }
  };

  const handleSuspendClick = () => {
    setShowConfirmDialog(true);
  };

  const handleConfirmSuspend = async () => {
    setShowConfirmDialog(false);
    await handleSuspend();
  };

  if (!isOpen || !user) return null;

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-gray-800 rounded-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-gray-200/50 dark:border-gray-700/50">
        {/* Header */}
        <div className="relative bg-gradient-to-r from-indigo-500/10 to-purple-500/10 dark:from-indigo-500/20 dark:to-purple-500/20 p-6 border-b border-gray-200/50 dark:border-gray-700/50">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg">
                <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                </svg>
              </div>
              <div>
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                  Edit User
                </h2>
                <p className="text-gray-600 dark:text-gray-400 font-medium">
                  {user.firstName} {user.lastName}
                </p>
              </div>
            </div>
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

        {/* Content */}
        <div className="p-6">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Basic Information */}
            <div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                Basic Information
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-300 dark:text-gray-400 mb-2">
                    First Name
                  </label>
                  <input
                    type="text"
                    name="firstName"
                    value={formData.firstName}
                    onChange={handleInputChange}
                    className="w-full px-4 py-3 bg-gray-800 border border-gray-600 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-300 dark:text-gray-400 mb-2">
                    Last Name
                  </label>
                  <input
                    type="text"
                    name="lastName"
                    value={formData.lastName}
                    onChange={handleInputChange}
                    className="w-full px-4 py-3 bg-gray-800 border border-gray-600 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    required
                  />
                </div>
              </div>
              <div className="mt-4">
                <label className="block text-sm font-medium text-gray-300 dark:text-gray-400 mb-2">
                  Email Address
                </label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleInputChange}
                  className="w-full px-4 py-3 bg-gray-800 border border-gray-600 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  required
                />
              </div>
            </div>

            {/* Role Selection */}
            <div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                Role & Access
              </h3>
              <div>
                <label className="block text-sm font-medium text-gray-300 dark:text-gray-400 mb-2">
                  User Role
                </label>
                <select
                  name="role"
                  value={formData.role}
                  onChange={handleInputChange}
                  className="w-full px-4 py-3 bg-gray-800 border border-gray-600 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                >
                  <option value="user">User</option>
                  <option value="admin">Admin</option>
                  <option value="superadmin">Super Admin</option>
                </select>
              </div>
            </div>

            {/* Permissions */}
            <div>
              <label className="block text-sm font-medium text-gray-300 dark:text-gray-400 mb-3">
                Specific Permissions
              </label>
              <div className="grid grid-cols-2 gap-3 max-h-48 overflow-y-auto bg-gray-900/50 border border-gray-600 rounded-xl p-4">
                {availablePermissions.map((permission) => (
                  <label key={permission} className="flex items-center space-x-3 cursor-pointer p-2 rounded-lg hover:bg-gray-800/50 transition-colors duration-200">
                    <input
                      type="checkbox"
                      checked={formData.permissions.includes(permission)}
                      onChange={() => handlePermissionToggle(permission)}
                      className="w-4 h-4 rounded border-gray-500 bg-gray-700 text-indigo-500 focus:ring-indigo-500"
                    />
                    <span className="text-sm text-gray-300">
                      {permission}
                    </span>
                  </label>
                ))}
              </div>
            </div>

            {/* Account Status */}
            <div className="pt-4 border-t border-gray-600">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                Account Status
              </h3>
              <label className="flex items-center space-x-3 cursor-pointer p-3 rounded-xl bg-gray-900/30 hover:bg-gray-800/50 transition-colors duration-200">
                <input
                  type="checkbox"
                  name="isActive"
                  checked={formData.isActive}
                  onChange={handleInputChange}
                  className="w-5 h-5 rounded border-gray-500 bg-gray-700 text-cyan-500 focus:ring-cyan-500"
                />
                <span className="text-sm font-medium text-gray-300">
                  Account Active & Enabled
                </span>
              </label>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col space-y-4 pt-6 border-t border-gray-600">
              <div className="flex space-x-4">
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 inline-flex items-center justify-center px-6 py-3 bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white font-medium rounded-xl shadow-lg transition-all duration-200 disabled:opacity-50"
                >
                  {loading ? 'Saving...' : 'Save Changes'}
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  disabled={loading}
                  className="px-6 py-3 bg-gray-700 hover:bg-gray-600 text-gray-200 rounded-xl font-medium transition-colors duration-200 disabled:opacity-50"
                >
                  Cancel
                </button>
              </div>

              {/* Suspension Controls */}
              <div>
                {user.isActive ? (
                  <button
                    type="button"
                    onClick={handleSuspendClick}
                    className="w-full inline-flex items-center justify-center px-4 py-3 bg-gradient-to-r from-red-500 to-rose-600 hover:from-red-600 hover:to-rose-700 text-white font-medium rounded-xl shadow-lg transition-all duration-200"
                  >
                    <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M18.364 5.636L5.636 18.364m0-12.728L18.364 18.364" />
                    </svg>
                    Suspend User
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleUnsuspend}
                    disabled={loading}
                    className="w-full inline-flex items-center justify-center px-4 py-3 bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white font-medium rounded-xl shadow-lg transition-all duration-200 disabled:opacity-50"
                  >
                    <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    {loading ? 'Activating...' : 'Activate User'}
                  </button>
                )}
              </div>
            </div>
          </form>
        </div>
      </div>

      <ConfirmationDialog
        isOpen={showConfirmDialog}
        onClose={() => setShowConfirmDialog(false)}
        onConfirm={handleConfirmSuspend}
        title="Suspend User Account"
        message={`Are you sure you want to suspend ${user.firstName} ${user.lastName}? This action will immediately deactivate their account and revoke access to all services.`}
        confirmText="Suspend User"
        cancelText="Cancel"
        type="danger"
        loading={loading}
        icon={
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M18.364 5.636L5.636 18.364m0-12.728L18.364 18.364" />
          </svg>
        }
      />
    </div>
  );
};

export default UserEditModal;
