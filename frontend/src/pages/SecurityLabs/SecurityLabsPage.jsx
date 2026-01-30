import React, { useState, useEffect } from 'react';
import { useTheme } from '../../contexts/ThemeContext';
import DashboardLayout from '../../components/Dashboard/DashboardLayout';
import { Play, Clock, Calendar, MoreHorizontal, Shield, Activity, Eye, Settings, Trash2 } from 'lucide-react';
import { useNavigate, useLocation } from 'react-router-dom';
import LabConfigurationWizard from '../../components/SecurityLabs/LabConfigurationWizard';
import LabDetailsDialog from '../../components/SecurityLabs/LabDetailsDialog';
import DeleteConfirmDialog from '../../components/SecurityLabs/DeleteConfirmDialog';
import api from '../../services/api';

const SecurityLabsPage = ({ user }) => {
  const { isDark } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const [activeTab, setActiveTab] = useState('active');
  const [isWizardOpen, setIsWizardOpen] = useState(false);
  const [wizardData, setWizardData] = useState(null);
  const [labs, setLabs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedLab, setSelectedLab] = useState(null);
  const [showLabMenu, setShowLabMenu] = useState(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(null);
  const [showLabDetails, setShowLabDetails] = useState(false);
  const [editingLab, setEditingLab] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Removed duplicate useEffect - using the enhanced one below

  // Fetch labs from backend
  const fetchLabs = async () => {
    try {
      setLoading(true);
      const response = await api.get('/labs');
      if (response.data.status === 'success') {
        setLabs(response.data.data.labs || []);
      }
    } catch (error) {
      console.error('Error fetching labs:', error);
      setLabs([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLabs();
    
    // Check if we should open wizard from product search
    const urlParams = new URLSearchParams(window.location.search);
    const shouldOpenWizard = urlParams.get('openWizard') === 'true';
    
    console.log('🔍 SecurityLabsPage - Checking URL params:', {
      currentURL: window.location.href,
      searchParams: window.location.search,
      shouldOpenWizard,
      hasSessionData: !!sessionStorage.getItem('labConfigData')
    });
    
    if (shouldOpenWizard) {
      // Get lab config data from session storage
      const labConfigData = sessionStorage.getItem('labConfigData');
      console.log('📥 Raw session storage data:', labConfigData);
      
      if (labConfigData) {
        try {
          const config = JSON.parse(labConfigData);
          console.log('📥 Loading lab config from product search:', config);
          
          setWizardData({
            products: config.products || [],
            scenarios: config.scenarios || [],
            notes: config.notes || '',
            expectedMetrics: config.expectedMetrics || null
          });
          
          console.log('🎯 Opening wizard dialog with data:', {
            products: config.products?.length || 0,
            scenarios: config.scenarios?.length || 0,
            notes: config.notes,
            hasMetrics: !!config.expectedMetrics
          });
          
          setIsWizardOpen(true);
          
          // Clean up URL parameter only - keep session storage for debugging
          const newUrl = window.location.pathname;
          window.history.replaceState({}, document.title, newUrl);
          // Don't remove sessionStorage immediately - let it persist for debugging
          // sessionStorage.removeItem('labConfigData');
          
        } catch (error) {
          console.error('❌ Error parsing lab config data:', error);
        }
      } else {
        console.log('⚠️ No session storage data found, opening empty wizard');
        setIsWizardOpen(true);
      }
    }
  }, []);

  // Filter labs based on active tab
  const getFilteredLabs = () => {
    switch (activeTab) {
      case 'active':
        return labs.filter(lab => ['running', 'deploying', 'draft'].includes(lab.status));  // Include draft labs in active
      case 'saved':
        return labs.filter(lab => lab.status === 'completed');
      case 'history':
        return labs.filter(lab => ['completed', 'destroyed', 'failed'].includes(lab.status));
      default:
        return [];
    }
  };

  // Handle lab actions
  const handleViewDetails = (lab) => {
    setSelectedLab(lab);
    setShowLabDetails(true);
    setShowLabMenu(null);
  };

  const handleEditLab = (lab) => {
    console.log('🔧 Editing lab:', lab);
    setEditingLab(lab);
    
    // Ensure scenarios is an array of strings, not objects
    const processedScenarios = Array.isArray(lab.scenarios) 
      ? lab.scenarios.map(scenario => 
          typeof scenario === 'string' ? scenario : (scenario?.name || scenario)
        )
      : [];
    
    setWizardData({
      products: lab.products || [],
      scenarios: processedScenarios,
      notes: lab.description || ''
    });
    setIsWizardOpen(true);
    setShowLabMenu(null);
  };

  const handleDeleteConfirm = async () => {
    if (!showDeleteConfirm) return;
    
    try {
      setIsDeleting(true);
      await api.delete(`/labs/${showDeleteConfirm}`);
      setShowDeleteConfirm(null);
      fetchLabs();
    } catch (error) {
      console.error('Error deleting lab:', error);
      alert('Failed to delete lab');
    } finally {
      setIsDeleting(false);
    }
  };

  // Close menus when clicking outside
  useEffect(() => {
    const handleClickOutside = () => {
      setShowLabMenu(null);
    };
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, []);

  const EmptyState = ({ icon: Icon, message, buttonText, onButtonClick }) => (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className={`w-16 h-16 rounded-full flex items-center justify-center mb-4 ${
        isDark ? 'bg-gray-700' : 'bg-gray-100'
      }`}>
        <Icon className={`w-8 h-8 ${isDark ? 'text-gray-400' : 'text-gray-500'}`} />
      </div>
      <h3 className={`text-lg font-medium mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
        {message}
      </h3>
      <p className={`text-sm mb-6 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
        Start by selecting products from our catalog
      </p>
      <button 
        onClick={onButtonClick}
        className="bg-cyan-500 hover:bg-cyan-600 text-white px-6 py-2 rounded-lg font-medium transition-colors"
      >
        {buttonText}
      </button>
    </div>
  );

  const LabCard = ({ lab, showActions = true }) => (
    <div className={`p-6 rounded-lg border relative ${
      isDark ? 'border-gray-700 bg-gray-800' : 'border-gray-300 bg-white'
    }`}>
      {showActions && (
        <div className="absolute top-4 right-4">
          <div className="relative">
            <button
              onClick={(e) => {
                e.stopPropagation();
                setShowLabMenu(showLabMenu === lab._id ? null : lab._id);
              }}
              className={`p-2 rounded-lg transition-colors ${
                isDark ? 'hover:bg-gray-700' : 'hover:bg-gray-100'
              }`}
            >
              <MoreHorizontal className="w-4 h-4" />
            </button>
            
            {showLabMenu === lab._id && (
              <div className={`absolute right-0 top-full mt-1 w-48 rounded-lg border shadow-lg z-50 ${
                isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'
              }`}>
                <div className="py-1">
                  <button
                    onClick={() => handleViewDetails(lab)}
                    className={`w-full text-left px-4 py-2 text-sm flex items-center gap-3 transition-colors ${
                      isDark ? 'hover:bg-gray-700 text-gray-300' : 'hover:bg-gray-50 text-gray-700'
                    }`}
                  >
                    <Eye className="w-4 h-4" />
                    View Details
                  </button>
                  <button
                    onClick={() => handleEditLab(lab)}
                    className={`w-full text-left px-4 py-2 text-sm flex items-center gap-3 transition-colors ${
                      isDark ? 'hover:bg-gray-700 text-gray-300' : 'hover:bg-gray-50 text-gray-700'
                    }`}
                  >
                    <Settings className="w-4 h-4" />
                    Edit Configuration
                  </button>
                  <button
                    onClick={() => setShowDeleteConfirm(lab._id)}
                    className={`w-full text-left px-4 py-2 text-sm flex items-center gap-3 transition-colors text-red-500 ${
                      isDark ? 'hover:bg-red-900/20' : 'hover:bg-red-50'
                    }`}
                  >
                    <Trash2 className="w-4 h-4" />
                    Delete
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
      
      <div className="mb-4">
        <h3 className={`text-lg font-semibold mb-1 ${isDark ? 'text-white' : 'text-gray-900'}`}>
          {lab.name}
        </h3>
        <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
          Created: {new Date(lab.createdAt).toLocaleDateString()}
          {lab.session?.endedAt && (
            <> • Completed: {new Date(lab.session.endedAt).toLocaleDateString()}</>
          )}
          {lab.timeRemaining && (
            <> • Expires: {lab.timeRemaining} mins</>
          )}
        </p>
      </div>

      {lab.products && lab.products.length > 0 && (
        <div className="mb-4">
          <p className={`text-xs font-medium mb-2 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>PRODUCTS</p>
          <div className="flex flex-wrap gap-2">
            {lab.products.slice(0, 3).map((product, idx) => (
              <div key={idx} className={`flex items-center gap-2 px-2 py-1 rounded text-xs ${
                product.vendor === 'CrowdStrike' ? 'bg-red-100 text-red-700' :
                product.vendor === 'SentinelOne' ? 'bg-purple-100 text-purple-700' :
                'bg-cyan-100 text-cyan-700'
              }`}>
                {product.logo ? (
                  <img 
                    src={product.logo} 
                    alt={product.name}
                    className="w-3 h-3 object-contain"
                    onError={(e) => {
                      e.target.style.display = 'none';
                      e.target.nextSibling.style.display = 'inline-block';
                    }}
                  />
                ) : null}
                <Shield className={`w-3 h-3 ${product.logo ? 'hidden' : ''}`} />
                {product.displayName || product.name}
              </div>
            ))}
            {lab.products.length > 3 && (
              <div className={`px-2 py-1 rounded text-xs ${isDark ? 'bg-gray-700 text-gray-300' : 'bg-gray-100 text-gray-600'}`}>
                +{lab.products.length - 3} more
              </div>
            )}
          </div>
        </div>
      )}

      <div className="flex items-center justify-between">
        <div className={`px-2 py-1 rounded-full text-xs font-medium ${
          lab.status === 'running' ? 'bg-green-100 text-green-700' :
          lab.status === 'deploying' ? 'bg-blue-100 text-blue-700' :
          lab.status === 'completed' ? 'bg-gray-100 text-gray-700' :
          lab.status === 'failed' ? 'bg-red-100 text-red-700' :
          'bg-yellow-100 text-yellow-700'
        }`}>
          {lab.status.charAt(0).toUpperCase() + lab.status.slice(1)}
        </div>
        
        {lab.results?.completionPercentage && (
          <div className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
            {lab.results.completionPercentage}% Complete
          </div>
        )}
      </div>
    </div>
  );

  const renderTabContent = () => {
    if (loading) {
      return (
        <div className="flex items-center justify-center py-16">
          <div className="w-8 h-8 border-2 border-cyan-500 border-t-transparent rounded-full animate-spin"></div>
        </div>
      );
    }

    const filteredLabs = getFilteredLabs();

    switch (activeTab) {
      case 'active':
        if (filteredLabs.length === 0) {
          return (
            <EmptyState
              icon={Activity}
              message="No Active Labs"
              buttonText="Go to Product Catalog"
              onButtonClick={() => navigate('/products')}
            />
          );
        }
        return (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredLabs.map(lab => (
              <LabCard key={lab._id} lab={lab} />
            ))}
          </div>
        );
      
      case 'saved':
        if (filteredLabs.length === 0) {
          return (
            <EmptyState
              icon={Shield}
              message="No Saved Labs"
              buttonText="Go to Product Catalog"
              onButtonClick={() => navigate('/products')}
            />
          );
        }
        return (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredLabs.map(lab => (
              <LabCard key={lab._id} lab={lab} />
            ))}
          </div>
        );
      
      case 'history':
        if (filteredLabs.length === 0) {
          return (
            <EmptyState
              icon={Clock}
              message="No Lab History"
              buttonText="Go to Product Catalog"
              onButtonClick={() => navigate('/products')}
            />
          );
        }
        return (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredLabs.map(lab => (
              <LabCard key={lab._id} lab={lab} />
            ))}
          </div>
        );
      
      default:
        return null;
    }
  };

  return (
    <DashboardLayout user={user}>
      <div className={`min-h-screen ${isDark ? 'bg-gray-900' : 'bg-gray-50'}`}>
        {/* Header */}
        <div className={`${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} border-b`}>
          <div className="px-6 py-4">
            <h1 className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>
              Security Labs
            </h1>
            <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
              Manage your security testing environments
            </p>
          </div>
          
          {/* Tabs */}
          <div className="px-6">
            <div className="flex space-x-8">
              {[
                { id: 'active', label: 'Active Labs', icon: Activity },
                { id: 'saved', label: 'Saved Labs', icon: Shield },
                { id: 'history', label: 'History', icon: Clock }
              ].map(tab => {
                const IconComponent = tab.icon;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex items-center gap-2 px-1 py-3 border-b-2 font-medium text-sm transition-colors ${
                      activeTab === tab.id
                        ? 'border-cyan-500 text-cyan-600'
                        : `border-transparent ${
                            isDark ? 'text-gray-400 hover:text-gray-300' : 'text-gray-500 hover:text-gray-700'
                          }`
                    }`}
                  >
                    <IconComponent className="w-4 h-4" />
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="p-6">
          {renderTabContent()}
        </div>
      </div>

      {/* Lab Configuration Wizard */}
      <LabConfigurationWizard
        isOpen={isWizardOpen}
        onClose={() => {
          setIsWizardOpen(false);
          setWizardData(null);
          setEditingLab(null);
          fetchLabs(); // Refresh labs after wizard closes
        }}
        initialData={wizardData}
        editMode={!!editingLab}
        labToEdit={editingLab}
      />

      {/* Lab Details Dialog */}
      <LabDetailsDialog
        isOpen={showLabDetails}
        onClose={() => {
          setShowLabDetails(false);
          setSelectedLab(null);
        }}
        lab={selectedLab}
      />

      {/* Delete Confirmation Dialog */}
      <DeleteConfirmDialog
        isOpen={!!showDeleteConfirm}
        onClose={() => setShowDeleteConfirm(null)}
        onConfirm={handleDeleteConfirm}
        labName={labs.find(lab => lab._id === showDeleteConfirm)?.name || ''}
        isDeleting={isDeleting}
      />
    </DashboardLayout>
  );
};

export default SecurityLabsPage;
