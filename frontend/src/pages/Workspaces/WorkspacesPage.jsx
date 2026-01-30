import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DashboardLayout from '../../components/Dashboard/DashboardLayout';
import { useTheme } from '../../contexts/ThemeContext';
import { showError, showSuccess } from '../../utils/toast';
import CreateWorkspaceDialog from '../../components/Workspaces/CreateWorkspaceDialog';
import EditWorkspaceDialog from '../../components/Workspaces/EditWorkspaceDialog';
import WorkspaceDetailsModal from '../../components/Workspaces/WorkspaceDetailsModal';
import { useAuthStore } from '../../store/authStore';

const WorkspacesPage = ({ user }) => {
  const { isDark } = useTheme();
  const navigate = useNavigate();
  const { token, user: storeUser, logout } = useAuthStore();
  const [workspaces, setWorkspaces] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
  const [workspaceToDelete, setWorkspaceToDelete] = useState(null);
  const [workspaceToEdit, setWorkspaceToEdit] = useState(null);
  const [selectedWorkspace, setSelectedWorkspace] = useState(null);
  
  const formatTimeAgo = (date) => {
    const now = new Date();
    const createdDate = new Date(date);
    const diffMs = now - createdDate;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);
    const diffWeeks = Math.floor(diffMs / 604800000);
    const diffMonths = Math.floor(diffMs / 2592000000);
    
    if (diffMins < 60) return `${diffMins} ${diffMins === 1 ? 'minute' : 'minutes'} ago`;
    if (diffHours < 24) return `${diffHours} ${diffHours === 1 ? 'hour' : 'hours'} ago`;
    if (diffDays < 7) return `${diffDays} ${diffDays === 1 ? 'day' : 'days'} ago`;
    if (diffWeeks < 4) return `${diffWeeks} ${diffWeeks === 1 ? 'week' : 'weeks'} ago`;
    return `${diffMonths} ${diffMonths === 1 ? 'month' : 'months'} ago`;
  };

  useEffect(() => {
    // Validate user session before fetching workspaces
    const validateAndFetch = async () => {
      const authToken = token || localStorage.getItem('token') || localStorage.getItem('samurai_auth_token');
      const userData = storeUser || user || JSON.parse(localStorage.getItem('samurai_user_data') || 'null');
      
      console.log('🔐 Validating user session...');
      console.log('Token exists:', !!authToken);
      console.log('User data exists:', !!userData);
      
      if (!authToken || !userData) {
        console.warn('⚠️ No valid session found, redirecting to login...');
        showError('Please log in to access workspaces');
        logout();
        navigate('/signin');
        return;
      }
      
      // Fetch workspaces with valid session
      fetchWorkspaces();
    };
    
    validateAndFetch();
  }, []);

  const fetchWorkspaces = async () => {
    // Get token from multiple sources
    const authToken = token || localStorage.getItem('token') || localStorage.getItem('samurai_auth_token');
    
    console.log('🔍 Fetching workspaces with token:', authToken ? 'Token exists' : 'No token');
    console.log('🔍 User data:', storeUser || user || 'No user data');

    if (!authToken) {
      console.error('❌ No authentication token found');
      showError('Please log in to continue');
      logout();
      navigate('/signin');
      return;
    }

    setIsLoading(true);
    try {
      const apiUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';
      const response = await fetch(`${apiUrl}/workspaces`, {
        headers: {
          'Authorization': `Bearer ${authToken}`,
          'Content-Type': 'application/json'
        }
      });

      const data = await response.json();
      console.log('📥 Workspaces response:', data);

      // Handle authentication errors
      if (response.status === 401 || response.status === 403) {
        console.error('❌ Authentication failed:', data.message);
        showError(data.message || 'Your session has expired. Please log in again.');
        // Clear all auth data
        logout();
        localStorage.clear();
        navigate('/signin');
        return;
      }

      if (data.status === 'success') {
        setWorkspaces(data.data || []);
      } else {
        showError(data.message || 'Failed to load workspaces');
      }
    } catch (error) {
      console.error('❌ Fetch workspaces error:', error);
      showError('Failed to load workspaces. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteWorkspace = async () => {
    if (!workspaceToDelete) return;

    const authToken = token || localStorage.getItem('token') || localStorage.getItem('samurai_auth_token');
    
    if (!authToken) {
      showError('Please log in to continue');
      navigate('/signin');
      return;
    }

    try {
      const apiUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';
      const response = await fetch(`${apiUrl}/workspaces/${workspaceToDelete._id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${authToken}`,
          'Content-Type': 'application/json'
        }
      });

      const data = await response.json();

      // Handle authentication errors
      if (response.status === 401 || response.status === 403) {
        showError('Your session has expired. Please log in again.');
        logout();
        localStorage.clear();
        navigate('/signin');
        return;
      }

      if (data.status === 'success') {
        showSuccess('Workspace deleted successfully');
        fetchWorkspaces();
        setIsDeleteDialogOpen(false);
        setWorkspaceToDelete(null);
      } else {
        showError(data.message || 'Failed to delete workspace');
      }
    } catch (error) {
      console.error('❌ Delete workspace error:', error);
      showError('Failed to delete workspace');
    }
  };

  const handleWorkspaceCreated = () => {
    fetchWorkspaces();
  };

  const handleWorkspaceUpdated = () => {
    fetchWorkspaces();
  };

  if (isLoading) {
    return (
      <DashboardLayout user={user}>
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-center">
            <div className="w-16 h-16 border-4 border-cyan-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p className={isDark ? 'text-gray-400' : 'text-gray-600'}>Loading workspaces...</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout user={user}>
      <div className="p-8">
        {/* Header Section with Hexagonal Background */}
        <div 
          className={`relative rounded-2xl p-8 mb-8 overflow-hidden ${
            isDark ? 'bg-[#1a2332]' : 'bg-gray-100'
          }`}
          style={{
            backgroundImage: `url(/workspaceBackground.png)`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            backgroundRepeat: 'no-repeat'
          }}
        >
          {/* Overlay for better text readability */}
          <div className={`absolute inset-0 ${isDark ? 'bg-[#1a2332]/80' : 'bg-white/70'}`} />
          
          <div className="relative z-10 flex items-center justify-between">
            <div>
              <h1 className={`text-3xl font-bold mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                Workspaces
              </h1>
              <p className={`text-sm ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
                Manage your evaluation environments and team collaboration
              </p>
              <p className={`text-xs mt-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                Maximum 3 workspaces per user
              </p>
            </div>
            <button
              onClick={() => setIsCreateDialogOpen(true)}
              className="px-6 py-3 bg-cyan-500 hover:bg-cyan-600 text-white rounded-lg font-semibold flex items-center gap-2 transition-all shadow-lg hover:shadow-xl"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              Create Workspace
            </button>
          </div>
        </div>

        {/* Workspaces Grid */}
        {workspaces.length === 0 ? (
          <div className={`text-center py-20 rounded-2xl border-2 border-dashed ${
            isDark ? 'border-gray-700 bg-gray-800/50' : 'border-gray-300 bg-gray-50'
          }`}>
            <svg className="w-16 h-16 mx-auto mb-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
            </svg>
            <h3 className={`text-xl font-semibold mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
              No workspaces yet
            </h3>
            <p className={`mb-6 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
              Create your first workspace to get started
            </p>
            <button
              onClick={() => setIsCreateDialogOpen(true)}
              className="px-6 py-3 bg-cyan-500 hover:bg-cyan-600 text-white rounded-lg font-semibold inline-flex items-center gap-2 transition-colors"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              Create Workspace
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {workspaces.map((workspace) => (
              <div
                key={workspace._id}
                className={`relative rounded-2xl border transition-all hover:shadow-2xl ${
                  isDark
                    ? 'bg-[#1e293b] border-gray-700 hover:border-cyan-500'
                    : 'bg-white border-gray-200 hover:border-cyan-400'
                }`}
              >
                {/* Card Header */}
                <div className="p-6 flex items-start justify-between">
                  {/* Icon and Title */}
                  <div className="flex items-center gap-4 flex-1">
                    <div className="w-16 h-16 rounded-xl bg-gradient-to-br from-cyan-400 to-cyan-600 flex items-center justify-center shadow-lg">
                      <svg className="w-9 h-9 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
                      </svg>
                    </div>
                    <div>
                      <h3 className={`text-lg font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                        {workspace.name}
                      </h3>
                      <p className={`text-sm ${isDark ? 'text-cyan-400' : 'text-cyan-600'}`}>
                        {workspace.type || 'Personal Research'}
                      </p>
                    </div>
                  </div>
                  
                  {/* Action Buttons */}
                  <div className="flex items-center gap-2">
                    <button 
                      onClick={() => {
                        setWorkspaceToEdit(workspace);
                        setIsEditDialogOpen(true);
                      }}
                      className={`p-2 rounded-lg border ${
                        isDark ? 'border-gray-600 hover:bg-gray-700' : 'border-gray-300 hover:bg-gray-50'
                      }`}
                      title="Edit workspace"
                    >
                      <svg className={`w-4 h-4 ${isDark ? 'text-gray-400' : 'text-gray-600'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                      </svg>
                    </button>
                    {!workspace.isDefault && (
                      <button 
                        onClick={() => {
                          setWorkspaceToDelete(workspace);
                          setIsDeleteDialogOpen(true);
                        }}
                        className="p-2 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20"
                      >
                        <svg className="w-4 h-4 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </button>
                    )}
                  </div>
                </div>

                {/* Card Body */}
                <div className={`px-6 pb-6 pt-0 border-t ${isDark ? 'border-gray-700' : 'border-gray-100'}`}>
                  <div className="grid grid-cols-2 gap-4 mt-4 mb-4">
                    {/* Industry */}
                    <div>
                      <p className={`text-xs mb-1 ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>
                        Industry:
                      </p>
                      <p className={`text-sm font-medium ${isDark ? 'text-cyan-400' : 'text-cyan-600'}`}>
                        {workspace.industry || 'N/A'}
                      </p>
                    </div>

                    {/* Country */}
                    <div>
                      <p className={`text-xs mb-1 ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>
                        Country:
                      </p>
                      <p className={`text-sm font-medium ${isDark ? 'text-cyan-400' : 'text-cyan-600'}`}>
                        {workspace.country || 'N/A'}
                      </p>
                    </div>

                    {/* Focus Area */}
                    <div>
                      <p className={`text-xs mb-1 ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>
                        Focus Area:
                      </p>
                      <p className={`text-sm font-medium ${isDark ? 'text-cyan-400' : 'text-cyan-600'}`}>
                        Security & Compliance
                      </p>
                    </div>

                    {/* Created */}
                    <div>
                      <p className={`text-xs mb-1 ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>
                        Created:
                      </p>
                      <p className={`text-sm font-medium ${isDark ? 'text-cyan-400' : 'text-cyan-600'}`}>
                        {formatTimeAgo(workspace.createdAt)}
                      </p>
                    </div>

                    {/* Members */}
                    <div className="col-span-2">
                      <p className={`text-xs mb-1 ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>
                        Members:
                      </p>
                      <p className={`text-sm font-medium ${isDark ? 'text-cyan-400' : 'text-cyan-600'}`}>
                        {workspace.stats?.memberCount || 1} active
                      </p>
                    </div>
                  </div>

                  {/* Compliance Badges */}
                  {workspace.complianceStandards && workspace.complianceStandards.length > 0 && (
                    <div className="flex flex-wrap gap-2 mb-4">
                      {workspace.complianceStandards.slice(0, 2).map((standard, idx) => (
                        <span
                          key={idx}
                          className={`px-3 py-1 rounded-md text-xs font-medium ${
                            isDark ? 'bg-cyan-900/30 text-cyan-400' : 'bg-cyan-100 text-cyan-700'
                          }`}
                        >
                          {standard}
                        </span>
                      ))}
                      {workspace.complianceStandards.length > 2 && (
                        <span
                          className={`px-3 py-1 rounded-md text-xs font-medium ${
                            isDark ? 'bg-gray-700 text-gray-300' : 'bg-gray-200 text-gray-600'
                          }`}
                        >
                          +{workspace.complianceStandards.length - 2} more
                        </span>
                      )}
                    </div>
                  )}

                  {/* Footer */}
                  <div className="flex items-center justify-between pt-4 border-t border-gray-700">
                    <p className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>
                      Last active: {formatTimeAgo(workspace.updatedAt || workspace.createdAt)}
                    </p>
                    
                    <button 
                      onClick={() => {
                        setSelectedWorkspace(workspace);
                        setIsDetailsModalOpen(true);
                      }}
                      className="px-4 py-2 bg-cyan-500 hover:bg-cyan-600 text-white rounded-lg text-sm font-medium transition-all shadow-md hover:shadow-lg flex items-center gap-2"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                      </svg>
                      View Details
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Create Workspace Dialog */}
        <CreateWorkspaceDialog
          isOpen={isCreateDialogOpen}
          onClose={() => setIsCreateDialogOpen(false)}
          onWorkspaceCreated={handleWorkspaceCreated}
        />

        {/* Edit Workspace Dialog */}
        <EditWorkspaceDialog
          workspace={workspaceToEdit}
          isOpen={isEditDialogOpen}
          onClose={() => {
            setIsEditDialogOpen(false);
            setWorkspaceToEdit(null);
          }}
          onWorkspaceUpdated={handleWorkspaceUpdated}
        />

        {/* Delete Confirmation Dialog */}
        {isDeleteDialogOpen && (
          <div className="fixed inset-0 bg-black bg-opacity-60 z-50 flex items-center justify-center p-4">
            <div className="relative w-full max-w-lg rounded-2xl shadow-2xl p-12 bg-slate-800">
              {/* Close Button */}
              <button
                onClick={() => {
                  setIsDeleteDialogOpen(false);
                  setWorkspaceToDelete(null);
                }}
                className="absolute top-6 right-6 w-10 h-10 rounded-lg border-2 border-gray-500 flex items-center justify-center text-gray-400 hover:text-white hover:border-gray-400 transition-colors"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>

              {/* Warning Icon with Concentric Circles */}
              <div className="flex justify-center mb-8">
                <div className="relative">
                  {/* Outer circle - darkest */}
                  <div className="absolute inset-0 w-32 h-32 rounded-full bg-red-950/40 blur-sm"></div>
                  {/* Middle circle */}
                  <div className="absolute inset-4 w-24 h-24 rounded-full bg-red-900/60"></div>
                  {/* Inner circle */}
                  <div className="relative w-32 h-32 rounded-full bg-gradient-to-br from-red-800 to-red-900 flex items-center justify-center shadow-2xl">
                    <div className="w-20 h-20 rounded-full bg-red-600 flex items-center justify-center">
                      <svg className="w-10 h-10 text-white" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                      </svg>
                    </div>
                  </div>
                </div>
              </div>

              {/* Title */}
              <h3 className="text-3xl font-bold text-center mb-4 text-red-500">
                Delete Workspace
              </h3>

              {/* Message */}
              <p className="text-center text-white text-base mb-2">
                Are you sure you want to delete this workspace?
              </p>
              <p className="text-center text-gray-400 text-sm mb-8">
                This action cannot be undone.
              </p>

              {/* Buttons */}
              <div className="flex gap-4">
                <button
                  onClick={() => {
                    setIsDeleteDialogOpen(false);
                    setWorkspaceToDelete(null);
                  }}
                  className="flex-1 px-6 py-3 rounded-lg font-semibold border-2 border-gray-500 text-white hover:bg-gray-700 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleDeleteWorkspace}
                  className="flex-1 px-6 py-3 bg-red-600 hover:bg-red-700 text-white rounded-lg font-semibold transition-colors shadow-lg"
                >
                  Delete Workspace
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Workspace Details Modal */}
        <WorkspaceDetailsModal
          workspace={selectedWorkspace}
          isOpen={isDetailsModalOpen}
          onClose={() => {
            setIsDetailsModalOpen(false);
            setSelectedWorkspace(null);
          }}
        />
      </div>
    </DashboardLayout>
  );
};

export default WorkspacesPage;
