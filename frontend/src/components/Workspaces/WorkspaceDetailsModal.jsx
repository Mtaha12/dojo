import React, { useState, useEffect } from 'react';
import { useTheme } from '../../contexts/ThemeContext';
import { useAuthStore } from '../../store/authStore';
import { toast } from 'react-hot-toast';
import api from '../../services/api';

const WorkspaceDetailsModal = ({ workspace, isOpen, onClose }) => {
  const { isDark } = useTheme();
  const { user } = useAuthStore();
  const [members, setMembers] = useState([]);
  const [invitations, setInvitations] = useState([]);
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(null);

  // Check if current user can manage members
  const canManageMembers = user && workspace && (
    workspace.createdBy === user._id || 
    user.role === 'admin'
  );

  // Fetch workspace members and invitations
  const fetchMembers = async () => {
    if (!workspace?._id) return;
    
    setLoading(true);
    try {
      const response = await api.get(`/workspaces/${workspace._id}/members`);
      if (response.data.status === 'success') {
        setMembers(response.data.data.members);
        setInvitations(response.data.data.invitations);
      }
    } catch (error) {
      console.error('Error fetching members:', error);
      toast.error('Failed to load workspace members');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && workspace?._id) {
      fetchMembers();
    }
  }, [isOpen, workspace?._id]);

  const handleRemoveMember = async (memberId) => {
    if (!canManageMembers) {
      toast.error('You do not have permission to remove members');
      return;
    }

    setActionLoading(memberId);
    try {
      await api.delete(`/workspaces/${workspace._id}/members/${memberId}`);
      toast.success('Member removed successfully');
      fetchMembers(); // Refresh the list
    } catch (error) {
      console.error('Error removing member:', error);
      toast.error(error.response?.data?.message || 'Failed to remove member');
    } finally {
      setActionLoading(null);
    }
  };

  const handleChangeRole = async (memberId, newRole) => {
    if (!canManageMembers) {
      toast.error('You do not have permission to change member roles');
      return;
    }

    setActionLoading(memberId);
    try {
      await api.put(`/workspaces/${workspace._id}/members/${memberId}/role`, {
        role: newRole
      });
      toast.success('Member role updated successfully');
      fetchMembers(); // Refresh the list
    } catch (error) {
      console.error('Error changing role:', error);
      toast.error(error.response?.data?.message || 'Failed to change member role');
    } finally {
      setActionLoading(null);
    }
  };

  const handleCancelInvitation = async (invitationId) => {
    if (!canManageMembers) {
      toast.error('You do not have permission to cancel invitations');
      return;
    }

    setActionLoading(invitationId);
    try {
      await api.delete(`/workspaces/${workspace._id}/invitations/${invitationId}`);
      toast.success('Invitation cancelled successfully');
      fetchMembers(); // Refresh the list
    } catch (error) {
      console.error('Error cancelling invitation:', error);
      toast.error(error.response?.data?.message || 'Failed to cancel invitation');
    } finally {
      setActionLoading(null);
    }
  };

  if (!isOpen || !workspace) return null;

  const getRoleColor = (role) => {
    switch (role) {
      case 'admin':
        return 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400';
      case 'manager':
        return 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400';
      case 'member':
        return 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400';
      case 'viewer':
        return 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300';
      default:
        return 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300';
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'active':
        return 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400';
      case 'inviting':
        return 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400';
      case 'pending':
        return 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400';
      default:
        return 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300';
    }
  };

  return (
    <div 
      className="fixed inset-0 bg-black bg-opacity-60 z-50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div 
        className={`relative w-full max-w-5xl rounded-2xl shadow-2xl max-h-[90vh] overflow-hidden ${
          isDark ? 'bg-gray-800' : 'bg-white'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          className={`absolute top-6 right-6 w-10 h-10 rounded-lg flex items-center justify-center transition-colors z-10 ${
            isDark ? 'hover:bg-gray-700 text-gray-400' : 'hover:bg-gray-100 text-gray-600'
          }`}
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        {/* Content */}
        <div className="p-8 overflow-y-auto max-h-[90vh] custom-scrollbar">
          {/* Header */}
          <div className="mb-8">
            <div className="flex items-start gap-4">
              <div className="w-16 h-16 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center text-white text-2xl font-bold shadow-lg">
                {workspace.name?.charAt(0).toUpperCase() || 'W'}
              </div>
              <div className="flex-1">
                <h2 className={`text-3xl font-bold mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                  {workspace.name}
                </h2>
                {workspace.description && (
                  <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                    {workspace.description}
                  </p>
                )}
                <div className="flex items-center gap-4 mt-3">
                  <div className={`flex items-center gap-2 text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                    </svg>
                    {workspace.industry || 'N/A'}
                  </div>
                  <div className={`flex items-center gap-2 text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    {workspace.country || 'N/A'}
                  </div>
                  <div className={`flex items-center gap-2 text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                    </svg>
                    {workspace.memberCount || 0} Members
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Grid Layout */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Active Members */}
            <div className={`p-6 rounded-xl border lg:col-span-2 ${
              isDark ? 'bg-gray-700/30 border-gray-600' : 'bg-gray-50 border-gray-200'
            }`}>
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <svg className="w-5 h-5 text-cyan-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                  </svg>
                  <h3 className={`text-lg font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                    Team Members ({members.length + invitations.length})
                  </h3>
                </div>
                {loading && (
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-cyan-500"></div>
                )}
              </div>
              
              {/* Active Members */}
              {members.length > 0 && (
                <div className="mb-6">
                  <h4 className={`text-sm font-semibold mb-3 uppercase tracking-wide ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                    Active Members ({members.length})
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {members.map((member) => (
                      <div key={member.id} className={`flex items-center gap-3 p-4 rounded-lg border ${
                        isDark ? 'bg-gray-700/50 border-gray-600' : 'bg-white border-gray-200'
                      }`}>
                        <div className="w-10 h-10 rounded-full bg-gradient-to-r from-cyan-500 to-blue-600 flex items-center justify-center text-white font-semibold">
                          {member.firstName?.[0]?.toUpperCase() || member.email[0].toUpperCase()}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className={`text-sm font-medium truncate ${isDark ? 'text-white' : 'text-gray-900'}`}>
                            {member.firstName && member.lastName 
                              ? `${member.firstName} ${member.lastName}` 
                              : member.email}
                          </div>
                          <div className={`text-xs truncate ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                            {member.email}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          {/* Role Badge/Selector */}
                          {canManageMembers && member.role !== 'admin' ? (
                            <select
                              value={member.role}
                              onChange={(e) => handleChangeRole(member.id, e.target.value)}
                              disabled={actionLoading === member.id}
                              className={`text-xs px-2 py-1 rounded-md border ${
                                isDark 
                                  ? 'bg-gray-600 border-gray-500 text-white'
                                  : 'bg-white border-gray-300 text-gray-900'
                              }`}
                            >
                              <option value="viewer">Viewer</option>
                              <option value="member">Member</option>
                              <option value="manager">Manager</option>
                              <option value="admin">Admin</option>
                            </select>
                          ) : (
                            <span className={`px-2 py-1 rounded-md text-xs font-medium capitalize ${getRoleColor(member.role)}`}>
                              {member.role}
                            </span>
                          )}
                          
                          <span className={`px-2 py-1 rounded-md text-xs font-medium ${getStatusColor(member.status)}`}>
                            ✓ Active
                          </span>
                          
                          {/* Remove Button */}
                          {canManageMembers && member.role !== 'admin' && (
                            <button
                              onClick={() => handleRemoveMember(member.id)}
                              disabled={actionLoading === member.id}
                              className="text-red-500 hover:text-red-700 p-1 rounded disabled:opacity-50"
                              title="Remove member"
                            >
                              {actionLoading === member.id ? (
                                <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-red-500"></div>
                              ) : (
                                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>
                                </svg>
                              )}
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              
              {/* Pending Invitations */}
              {invitations.length > 0 && (
                <div>
                  <h4 className={`text-sm font-semibold mb-3 uppercase tracking-wide ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                    Pending Invitations ({invitations.length})
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {invitations.map((invitation) => (
                      <div key={invitation.id} className={`flex items-center gap-3 p-4 rounded-lg border ${
                        isDark ? 'bg-gray-700/50 border-gray-600' : 'bg-white border-gray-200'
                      }`}>
                        <div className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-semibold ${
                          invitation.status === 'pending' ? 'bg-amber-500' : 'bg-blue-500'
                        }`}>
                          {invitation.firstName?.[0]?.toUpperCase() || invitation.email[0].toUpperCase()}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className={`text-sm font-medium truncate ${isDark ? 'text-white' : 'text-gray-900'}`}>
                            {invitation.firstName && invitation.lastName 
                              ? `${invitation.firstName} ${invitation.lastName}` 
                              : invitation.email}
                          </div>
                          <div className={`text-xs truncate ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                            {invitation.email} • Invited by {invitation.invitedBy.firstName} {invitation.invitedBy.lastName}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className={`px-2 py-1 rounded-md text-xs font-medium capitalize ${getRoleColor(invitation.role)}`}>
                            {invitation.role}
                          </span>
                          
                          <span className={`px-2 py-1 rounded-md text-xs font-medium ${getStatusColor(invitation.status)}`}>
                            {invitation.status === 'pending' ? '⏳ Pending' : '📧 Inviting'}
                          </span>
                          
                          {canManageMembers && (
                            <button
                              onClick={() => handleCancelInvitation(invitation.id)}
                              disabled={actionLoading === invitation.id}
                              className="text-red-500 hover:text-red-700 p-1 rounded disabled:opacity-50"
                              title="Cancel invitation"
                            >
                              {actionLoading === invitation.id ? (
                                <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-red-500"></div>
                              ) : (
                                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path>
                                </svg>
                              )}
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              
              {/* Empty State */}
              {!loading && members.length === 0 && invitations.length === 0 && (
                <p className={`text-sm text-center py-8 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                  No team members or invitations yet
                </p>
              )}
            </div>

            {/* Focus Areas */}
            <div className={`p-6 rounded-xl border ${
              isDark ? 'bg-gray-700/30 border-gray-600' : 'bg-gray-50 border-gray-200'
            }`}>
              <div className="flex items-center gap-2 mb-4">
                <svg className="w-5 h-5 text-cyan-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                </svg>
                <h3 className={`text-lg font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                  Focus Areas
                </h3>
              </div>
              <div className="space-y-3 max-h-64 overflow-y-auto custom-scrollbar">
                {workspace.focusAreas?.security?.length > 0 && (
                  <div>
                    <h4 className={`text-xs font-semibold mb-2 uppercase tracking-wide ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                      Security & Compliance
                    </h4>
                    <div className="flex flex-wrap gap-2">
                      {workspace.focusAreas.security.map((area, idx) => (
                        <span key={idx} className={`px-3 py-1 rounded-full text-xs font-medium ${
                          isDark ? 'bg-cyan-900/30 text-cyan-400' : 'bg-cyan-50 text-cyan-700'
                        }`}>
                          {area}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
                {workspace.focusAreas?.business?.length > 0 && (
                  <div>
                    <h4 className={`text-xs font-semibold mb-2 uppercase tracking-wide ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                      Business & Operations
                    </h4>
                    <div className="flex flex-wrap gap-2">
                      {workspace.focusAreas.business.map((area, idx) => (
                        <span key={idx} className={`px-3 py-1 rounded-full text-xs font-medium ${
                          isDark ? 'bg-blue-900/30 text-blue-400' : 'bg-blue-50 text-blue-700'
                        }`}>
                          {area}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
                {(!workspace.focusAreas || (workspace.focusAreas.security?.length === 0 && workspace.focusAreas.business?.length === 0)) && (
                  <p className={`text-sm text-center py-4 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                    No focus areas defined
                  </p>
                )}
              </div>
            </div>

            {/* Compliance Standards */}
            <div className={`p-6 rounded-xl border lg:col-span-2 ${
              isDark ? 'bg-gray-700/30 border-gray-600' : 'bg-gray-50 border-gray-200'
            }`}>
              <div className="flex items-center gap-2 mb-4">
                <svg className="w-5 h-5 text-cyan-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <h3 className={`text-lg font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                  Compliance & Regulatory Standards
                </h3>
              </div>
              {workspace.complianceStandards && workspace.complianceStandards.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {workspace.complianceStandards.map((standard, idx) => (
                    <span key={idx} className={`px-4 py-2 rounded-lg text-sm font-medium border ${
                      isDark 
                        ? 'bg-cyan-900/20 border-cyan-700/50 text-cyan-400' 
                        : 'bg-cyan-50 border-cyan-200 text-cyan-700'
                    }`}>
                      {standard}
                    </span>
                  ))}
                </div>
              ) : (
                <p className={`text-sm text-center py-4 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                  No compliance standards selected
                </p>
              )}
            </div>

            {/* Configuration */}
            {workspace.configuration && (
              <>
                {/* Resource Management */}
                {workspace.configuration.resourceManagement && (
                  <div className={`p-6 rounded-xl border ${
                    isDark ? 'bg-gray-700/30 border-gray-600' : 'bg-gray-50 border-gray-200'
                  }`}>
                    <div className="flex items-center gap-2 mb-4">
                      <svg className="w-5 h-5 text-cyan-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 12h14M5 12a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v4a2 2 0 01-2 2M5 12a2 2 0 00-2 2v4a2 2 0 002 2h14a2 2 0 002-2v-4a2 2 0 00-2-2m-2-4h.01M17 16h.01" />
                      </svg>
                      <h3 className={`text-lg font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                        Resource Management
                      </h3>
                    </div>
                    <div className="space-y-3">
                      <div className="flex justify-between items-center">
                        <span className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>Storage Limit</span>
                        <span className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                          {workspace.configuration.resourceManagement.storageLimit || 50} GB
                        </span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>Compute Resources</span>
                        <span className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                          {workspace.configuration.resourceManagement.computeResources || 'N/A'}
                        </span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>Max Lab Duration</span>
                        <span className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                          {workspace.configuration.resourceManagement.maxLabDuration || 4} hours
                        </span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>Concurrent Labs</span>
                        <span className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                          {workspace.configuration.resourceManagement.concurrentLabs || 3}
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Security Settings */}
                {workspace.configuration.security && (
                  <div className={`p-6 rounded-xl border ${
                    isDark ? 'bg-gray-700/30 border-gray-600' : 'bg-gray-50 border-gray-200'
                  }`}>
                    <div className="flex items-center gap-2 mb-4">
                      <svg className="w-5 h-5 text-cyan-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                      </svg>
                      <h3 className={`text-lg font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                        Security Settings
                      </h3>
                    </div>
                    <div className="space-y-3">
                      <div className="flex justify-between items-center">
                        <span className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>Require MFA</span>
                        <span className={`px-2 py-1 rounded text-xs font-medium ${
                          workspace.configuration.security.requireMFA
                            ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                            : 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300'
                        }`}>
                          {workspace.configuration.security.requireMFA ? 'Enabled' : 'Disabled'}
                        </span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>Allow Guest Access</span>
                        <span className={`px-2 py-1 rounded text-xs font-medium ${
                          workspace.configuration.security.allowGuestAccess
                            ? 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400'
                            : 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300'
                        }`}>
                          {workspace.configuration.security.allowGuestAccess ? 'Allowed' : 'Blocked'}
                        </span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>Session Timeout</span>
                        <span className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                          {workspace.configuration.security.sessionTimeout || 8} hours
                        </span>
                      </div>
                      {workspace.configuration.security.ipWhitelist && (
                        <div className="pt-2 border-t border-gray-200 dark:border-gray-600">
                          <span className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>IP Whitelist</span>
                          <p className={`text-xs mt-1 font-mono ${isDark ? 'text-white' : 'text-gray-900'}`}>
                            {workspace.configuration.security.ipWhitelist || 'Not configured'}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Footer Actions */}
          <div className="flex justify-end gap-3 mt-8 pt-6 border-t border-gray-200 dark:border-gray-700">
            <button
              onClick={onClose}
              className={`px-6 py-2 rounded-lg font-medium transition-colors ${
                isDark 
                  ? 'bg-gray-700 hover:bg-gray-600 text-white' 
                  : 'bg-gray-200 hover:bg-gray-300 text-gray-700'
              }`}
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default WorkspaceDetailsModal;
