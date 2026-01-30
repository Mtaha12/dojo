import api from './api';

const userService = {
  // Get all users with pagination and filtering
  async getUsers(params = {}) {
    try {
      const response = await api.get('/admin/users', { params });
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  // Get user statistics
  async getUserStats() {
    try {
      const response = await api.get('/admin/users/stats');
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  // Get user by ID with full details
  async getUserById(id) {
    try {
      const response = await api.get(`/admin/users/${id}`);
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  // Update user (role, permissions, profile data)
  async updateUser(id, updateData) {
    try {
      const response = await api.put(`/admin/users/${id}`, updateData);
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  // Suspend user
  async suspendUser(id, reason, duration = null) {
    try {
      const response = await api.post(`/admin/users/${id}/suspend`, {
        reason,
        duration
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  // Unsuspend user
  async unsuspendUser(id) {
    try {
      const response = await api.post(`/admin/users/${id}/unsuspend`);
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  // Delete user (soft delete)
  async deleteUser(id) {
    try {
      const response = await api.delete(`/admin/users/${id}`);
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  }
};

export default userService;
