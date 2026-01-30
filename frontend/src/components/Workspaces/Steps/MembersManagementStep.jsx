import React, { useState, useEffect } from 'react';
import { useTheme } from '../../../contexts/ThemeContext';
import { toast } from 'react-hot-toast';
import api from '../../../services/api';

const MembersManagementStep = ({ formData, setFormData, workspaceId, userRole, canManageMembers }) => {
  // Fallback: if canManageMembers is not explicitly passed, assume true for now during debugging
  const effectiveCanManage = canManageMembers !== undefined ? canManageMembers : true;
  const { isDark } = useTheme();
  const [members, setMembers] = useState([]);
  const [invitations, setInvitations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(null);
  const [memberEmail, setMemberEmail] = useState('');
  const [memberRole, setMemberRole] = useState('member');
  const [adding, setAdding] = useState(false);

  // Fetch workspace members and invitations
  const fetchMembers = async () => {
    try {
      const response = await api.get(`/workspaces/${workspaceId}/members`);
      if (response.data.status === 'success') {
        setMembers(response.data.data.members);
        setInvitations(response.data.data.invitations);
        console.log('🔍 Debug MembersManagement:', {
          canManageMembers,
          effectiveCanManage,
          membersCount: response.data.data.members.length,
          invitationsCount: response.data.data.invitations.length,
          members: response.data.data.members.map(m => ({ email: m.email, role: m.role, id: m.id }))
        });
      }
    } catch (error) {
      console.error('Error fetching members:', error);
      toast.error('Failed to load workspace members');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (workspaceId) {
      fetchMembers();
    }
  }, [workspaceId]);

  const handleAddMember = async (e) => {
    e.preventDefault();
    if (!memberEmail.trim()) return;

    setAdding(true);
    try {
      // Add to team members in form data
      const updatedTeamMembers = [
        ...(formData.teamMembers || []),
        { 
          email: memberEmail.trim().toLowerCase(), 
          role: memberRole,
          status: 'pending' // Will be updated after API call
        }
      ];

      setFormData({
        ...formData,
        teamMembers: updatedTeamMembers
      });

      setMemberEmail('');
      setMemberRole('member');
      toast.success('Member invitation will be sent when workspace is saved');
      
    } catch (error) {
      console.error('Error adding member:', error);
      toast.error('Failed to add member');
    } finally {
      setAdding(false);
    }
  };

  const handleRemoveMember = async (memberId) => {
    if (!canManageMembers) {
      toast.error('You do not have permission to remove members');
      return;
    }

    setActionLoading(memberId);
    try {
      await api.delete(`/workspaces/${workspaceId}/members/${memberId}`);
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
      await api.put(`/workspaces/${workspaceId}/members/${memberId}/role`, {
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
      await api.delete(`/workspaces/${workspaceId}/invitations/${invitationId}`);
      toast.success('Invitation cancelled successfully');
      fetchMembers(); // Refresh the list
    } catch (error) {
      console.error('Error cancelling invitation:', error);
      toast.error(error.response?.data?.message || 'Failed to cancel invitation');
    } finally {
      setActionLoading(null);
    }
  };

  const getRoleBadgeColor = (role) => {
    switch (role) {
      case 'admin':
        return isDark ? 'bg-red-600 text-white' : 'bg-red-500 text-white';
      case 'manager':
        return isDark ? 'bg-blue-600 text-white' : 'bg-blue-500 text-white';
      case 'member':
        return isDark ? 'bg-green-600 text-white' : 'bg-green-500 text-white';
      case 'viewer':
        return isDark ? 'bg-gray-600 text-white' : 'bg-gray-500 text-white';
      default:
        return isDark ? 'bg-gray-600 text-white' : 'bg-gray-500 text-white';
    }
  };

  const getStatusBadgeColor = (status) => {
    switch (status) {
      case 'active':
        return isDark ? 'bg-green-600 text-white' : 'bg-green-500 text-white';
      case 'inviting':
        return isDark ? 'bg-blue-600 text-white' : 'bg-blue-500 text-white';
      case 'pending':
        return isDark ? 'bg-amber-600 text-white' : 'bg-amber-500 text-white';
      default:
        return isDark ? 'bg-gray-600 text-white' : 'bg-gray-500 text-white';
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Add New Member Form */}
      {effectiveCanManage && (
        <div className={`p-6 rounded-lg border ${
          isDark ? 'bg-gray-800 border-gray-600' : 'bg-white border-gray-200'
        }`}>
          <h3 className={`text-lg font-semibold mb-4 ${
            isDark ? 'text-white' : 'text-gray-900'
          }`}>
            Add New Member
          </h3>
          
          <form onSubmit={handleAddMember} className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <input
                type="email"
                value={memberEmail}
                onChange={(e) => setMemberEmail(e.target.value)}
                placeholder="Enter email address"
                className={`w-full px-4 py-2 rounded-lg border ${
                  isDark 
                    ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400'
                    : 'bg-white border-gray-300 text-gray-900 placeholder-gray-500'
                } focus:ring-2 focus:ring-purple-500 focus:border-transparent`}
                required
              />
            </div>
            
            <div>
              <select
                value={memberRole}
                onChange={(e) => setMemberRole(e.target.value)}
                className={`px-4 py-2 rounded-lg border ${
                  isDark 
                    ? 'bg-gray-700 border-gray-600 text-white'
                    : 'bg-white border-gray-300 text-gray-900'
                } focus:ring-2 focus:ring-purple-500 focus:border-transparent`}
              >
                <option value="viewer">Viewer</option>
                <option value="member">Member</option>
                <option value="manager">Manager</option>
                <option value="admin">Admin</option>
              </select>
            </div>
            
            <button
              type="submit"
              disabled={adding || !memberEmail.trim()}
              className="px-6 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg font-medium disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              {adding ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                  Adding...
                </>
              ) : (
                <>
                  <span>+</span>
                  Add Member
                </>
              )}
            </button>
          </form>
        </div>
      )}

      {/* Active Members */}
      <div className={`p-6 rounded-lg border ${
        isDark ? 'bg-gray-800 border-gray-600' : 'bg-white border-gray-200'
      }`}>
        <h3 className={`text-lg font-semibold mb-4 ${
          isDark ? 'text-white' : 'text-gray-900'
        }`}>
          Active Members ({members.length})
        </h3>

        <div className="space-y-3">
          {members.map((member) => (
            <div
              key={member.id}
              className={`flex items-center gap-4 p-4 rounded-lg border ${
                isDark ? 'bg-gray-700 border-gray-600' : 'bg-gray-50 border-gray-200'
              }`}
            >
              <div className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-semibold text-lg bg-purple-500`}>
                {member.firstName?.[0]?.toUpperCase() || member.email[0].toUpperCase()}
              </div>
              
              <div className="flex-1">
                <div className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                  {member.firstName && member.lastName 
                    ? `${member.firstName} ${member.lastName}` 
                    : member.email}
                </div>
                <div className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                  {member.email}
                </div>
                <div className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>
                  Joined {new Date(member.joinedAt).toLocaleDateString()}
                </div>
              </div>
              
              <div className="flex items-center gap-3">
                {/* Role Badge/Selector */}
                {effectiveCanManage && member.role !== 'admin' ? (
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
                  <span className={`px-2 py-1 rounded-md text-xs font-medium ${getRoleBadgeColor(member.role)}`}>
                    {member.role.charAt(0).toUpperCase() + member.role.slice(1)}
                  </span>
                )}
                
                <span className={`px-2 py-1 rounded-md text-xs font-medium ${getStatusBadgeColor(member.status)}`}>
                  ✓ Active
                </span>
                
                {/* Remove Button */}
                {effectiveCanManage && member.role !== 'admin' && (
                  <button
                    onClick={() => handleRemoveMember(member.id)}
                    disabled={actionLoading === member.id}
                    className="text-red-500 hover:text-red-700 p-1 rounded disabled:opacity-50"
                    title="Remove member"
                  >
                    {actionLoading === member.id ? (
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-red-500"></div>
                    ) : (
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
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

      {/* Pending Invitations */}
      {invitations.length > 0 && (
        <div className={`p-6 rounded-lg border ${
          isDark ? 'bg-gray-800 border-gray-600' : 'bg-white border-gray-200'
        }`}>
          <h3 className={`text-lg font-semibold mb-4 ${
            isDark ? 'text-white' : 'text-gray-900'
          }`}>
            Pending Invitations ({invitations.length})
          </h3>

          <div className="space-y-3">
            {invitations.map((invitation) => (
              <div
                key={invitation.id}
                className={`flex items-center gap-4 p-4 rounded-lg border ${
                  isDark ? 'bg-gray-700 border-gray-600' : 'bg-gray-50 border-gray-200'
                }`}
              >
                <div className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-semibold text-lg ${
                  invitation.status === 'pending' ? 'bg-amber-500' : 'bg-blue-500'
                }`}>
                  {invitation.firstName?.[0]?.toUpperCase() || invitation.email[0].toUpperCase()}
                </div>
                
                <div className="flex-1">
                  <div className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                    {invitation.firstName && invitation.lastName 
                      ? `${invitation.firstName} ${invitation.lastName}` 
                      : invitation.email}
                  </div>
                  <div className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                    {invitation.email}
                  </div>
                  <div className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>
                    Invited by {invitation.invitedBy.firstName} {invitation.invitedBy.lastName}
                  </div>
                </div>
                
                <div className="flex items-center gap-3">
                  <span className={`px-2 py-1 rounded-md text-xs font-medium ${getRoleBadgeColor(invitation.role)}`}>
                    {invitation.role.charAt(0).toUpperCase() + invitation.role.slice(1)}
                  </span>
                  
                  <span className={`px-2 py-1 rounded-md text-xs font-medium ${getStatusBadgeColor(invitation.status)}`}>
                    {invitation.status === 'pending' ? '⏳ Pending' : '📧 Inviting'}
                  </span>
                  
                  {effectiveCanManage && (
                    <button
                      onClick={() => handleCancelInvitation(invitation.id)}
                      disabled={actionLoading === invitation.id}
                      className="text-red-500 hover:text-red-700 p-1 rounded disabled:opacity-50"
                      title="Cancel invitation"
                    >
                      {actionLoading === invitation.id ? (
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-red-500"></div>
                      ) : (
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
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
    </div>
  );
};

export default MembersManagementStep;
