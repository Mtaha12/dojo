import api from './api';

const workspaceService = {
  // Get all workspaces with pagination and filters
  async getAllWorkspaces(params = {}) {
    try {
      const {
        page = 1,
        limit = 10,
        search = '',
        creator = '',
        company = '',
        type = '',
        status = ''
      } = params;

      const queryParams = new URLSearchParams({
        page: page.toString(),
        limit: limit.toString(),
        ...(search && { search }),
        ...(creator && { creator }),
        ...(company && { company }),
        ...(type && { type }),
        ...(status && { status })
      });

      const response = await api.get(`/admin/workspaces?${queryParams}`);
      return response.data;
    } catch (error) {
      console.error('Get workspaces error:', error);
      throw error;
    }
  },

  // Get workspace statistics
  async getWorkspaceStats() {
    try {
      const response = await api.get('/admin/workspaces/stats');
      return response.data;
    } catch (error) {
      console.error('Get workspace stats error:', error);
      throw error;
    }
  },

  // Get workspace details by ID
  async getWorkspaceById(id) {
    try {
      const response = await api.get(`/admin/workspaces/${id}`);
      return response.data;
    } catch (error) {
      console.error('Get workspace details error:', error);
      throw error;
    }
  },

  // Update workspace
  async updateWorkspace(id, data) {
    try {
      const response = await api.put(`/admin/workspaces/${id}`, data);
      return response.data;
    } catch (error) {
      console.error('Update workspace error:', error);
      throw error;
    }
  },

  // Delete workspace (soft delete)
  async deleteWorkspace(id) {
    try {
      const response = await api.delete(`/admin/workspaces/${id}`);
      return response.data;
    } catch (error) {
      console.error('Delete workspace error:', error);
      throw error;
    }
  },

  // Get workspace members
  async getWorkspaceMembers(id) {
    try {
      const response = await api.get(`/admin/workspaces/${id}/members`);
      return response.data;
    } catch (error) {
      console.error('Get workspace members error:', error);
      throw error;
    }
  },

  // Remove member from workspace
  async removeMemberFromWorkspace(workspaceId, memberId) {
    try {
      const response = await api.delete(`/admin/workspaces/${workspaceId}/members/${memberId}`);
      return response.data;
    } catch (error) {
      console.error('Remove workspace member error:', error);
      throw error;
    }
  },

  // Archive workspace
  async archiveWorkspace(id) {
    try {
      const response = await api.put(`/admin/workspaces/${id}`, {
        isActive: false,
        isArchived: true
      });
      return response.data;
    } catch (error) {
      console.error('Archive workspace error:', error);
      throw error;
    }
  },

  // Restore archived workspace
  async restoreWorkspace(id) {
    try {
      const response = await api.put(`/admin/workspaces/${id}`, {
        isActive: true,
        isArchived: false
      });
      return response.data;
    } catch (error) {
      console.error('Restore workspace error:', error);
      throw error;
    }
  }
};

export default workspaceService;
