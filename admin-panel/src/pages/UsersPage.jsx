import React, { useState, useEffect } from 'react';
import UserStats from '../components/users/UserStats';
import UserFilters from '../components/users/UserFilters';
import UsersTable from '../components/users/UsersTable';
import UserDetailModal from '../components/users/UserDetailModal';
import UserEditModal from '../components/users/UserEditModal';
import userService from '../services/userService';

const UsersPage = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    search: '',
    role: '',
    status: '',
    sortBy: 'createdAt',
    sortOrder: 'desc',
    page: 1,
    limit: 20
  });
  const [pagination, setPagination] = useState(null);
  const [selectedUser, setSelectedUser] = useState(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchUsers();
  }, [filters]);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await userService.getUsers(filters);
      
      if (response.success) {
        setUsers(response.data.users);
        setPagination(response.data.pagination);
      }
    } catch (error) {
      console.error('Failed to fetch users:', error);
      setError(error.message || 'Failed to fetch users');
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (newFilters) => {
    setFilters({ ...newFilters, page: 1 });
  };

  const handleSearch = (searchTerm) => {
    setFilters(prev => ({ ...prev, search: searchTerm, page: 1 }));
  };

  const handleResetFilters = () => {
    setFilters({
      search: '',
      role: '',
      status: '',
      sortBy: 'createdAt',
      sortOrder: 'desc',
      page: 1,
      limit: 20
    });
  };

  const handlePageChange = (newPage) => {
    setFilters(prev => ({ ...prev, page: newPage }));
  };

  const handleUserClick = (user) => {
    setSelectedUser(user);
    setShowDetailModal(true);
  };

  const handleUserEdit = (user) => {
    setSelectedUser(user);
    setShowDetailModal(false);
    setShowEditModal(true);
  };

  const handleUserSuspend = async (user) => {
    if (window.confirm(`Are you sure you want to suspend ${user.firstName} ${user.lastName}?`)) {
      try {
        const reason = prompt('Please enter a reason for suspension:');
        if (reason) {
          await userService.suspendUser(user._id, reason);
          fetchUsers();
        }
      } catch (error) {
        console.error('Failed to suspend user:', error);
        alert(error.message || 'Failed to suspend user');
      }
    }
  };

  const handleUserUnsuspend = async (user) => {
    if (window.confirm(`Are you sure you want to unsuspend ${user.firstName} ${user.lastName}?`)) {
      try {
        await userService.unsuspendUser(user._id);
        fetchUsers();
      } catch (error) {
        console.error('Failed to unsuspend user:', error);
        alert(error.message || 'Failed to unsuspend user');
      }
    }
  };

  const handleUserUpdated = (updatedUser) => {
    setUsers(prev => prev.map(user => 
      user._id === updatedUser._id ? updatedUser : user
    ));
    setSelectedUser(updatedUser);
  };

  const closeModals = () => {
    setShowDetailModal(false);
    setShowEditModal(false);
    setSelectedUser(null);
  };

  return (
    <div className="p-6 space-y-6 animate-slide-in-right">
      {/* Page Header */}
      <div className="animate-slide-in-down">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Users Management</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Manage user accounts, roles, and permissions across the platform
          </p>
        </div>
      </div>

      {/* Statistics Cards */}
      <UserStats />

      {/* Error Display */}
      {error && (
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 px-4 py-3 rounded-lg">
          <div className="flex items-center">
            <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            {error}
          </div>
        </div>
      )}

      {/* Filters */}
      <UserFilters
        filters={filters}
        onFilterChange={handleFilterChange}
        onSearch={handleSearch}
        onResetFilters={handleResetFilters}
        loading={loading}
      />

      {/* Users Table */}
      <UsersTable
        users={users}
        loading={loading}
        onUserClick={handleUserClick}
        onUserEdit={handleUserEdit}
        onUserSuspend={handleUserSuspend}
        onUserUnsuspend={handleUserUnsuspend}
        pagination={pagination}
        onPageChange={handlePageChange}
      />

      {/* User Detail Modal */}
      <UserDetailModal
        user={selectedUser}
        isOpen={showDetailModal}
        onClose={closeModals}
        onEditUser={handleUserEdit}
      />

      {/* User Edit Modal */}
      <UserEditModal
        user={selectedUser}
        isOpen={showEditModal}
        onClose={closeModals}
        onUserUpdated={handleUserUpdated}
      />
    </div>
  );
};

export default UsersPage;
