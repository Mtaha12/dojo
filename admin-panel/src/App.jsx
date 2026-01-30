import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useAdminAuthStore } from './store/adminAuthStore';
import useThemeStore from './store/themeStore';

// Components
import AdminLoginPage from './components/auth/AdminLoginPage';
import ProtectedRoute from './components/auth/ProtectedRoute';
import AdminLayout from './components/layout/AdminLayout';

// Pages
import DashboardPage from './pages/DashboardPage';
import UsersPage from './pages/UsersPage';
import WorkspacesPage from './pages/WorkspacesPage';
import ProductsPage from './pages/ProductsPage';
import VMsPage from './pages/VMsPage';

function App() {
  const { checkAuth } = useAdminAuthStore();
  const initializeTheme = useThemeStore(state => state.initializeTheme);

  // Check authentication status on app load
  useEffect(() => {
    checkAuth();
    // Initialize theme on app load
    initializeTheme();
  }, [checkAuth, initializeTheme]);

  return (
    <Router>
      <div className="min-h-screen bg-background-light dark:bg-background-dark transition-colors duration-300">
        <Routes>
          {/* Public Routes */}
          <Route path="/admin/login" element={<AdminLoginPage />} />
          
          {/* Protected Admin Routes */}
          <Route path="/admin/*" element={
            <ProtectedRoute>
              <AdminLayout>
                <Routes>
                  <Route index element={<Navigate to="dashboard" replace />} />
                  <Route path="dashboard" element={<DashboardPage />} />
                  <Route path="users" element={<UsersPage />} />
                  <Route path="workspaces" element={<WorkspacesPage />} />
                  <Route path="products" element={<ProductsPage />} />
                  <Route path="vms" element={<VMsPage />} />
                  <Route path="*" element={<Navigate to="dashboard" replace />} />
                </Routes>
              </AdminLayout>
            </ProtectedRoute>
          } />
          
          {/* Default Redirect */}
          <Route path="*" element={<Navigate to="/admin/login" replace />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;
