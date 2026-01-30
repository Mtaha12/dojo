import React, { useState, useEffect } from 'react';
import { useTheme } from '../../contexts/ThemeContext';
import { X, ChevronRight, ChevronLeft, Shield, Activity, Target, Zap, Plus, Trash2, GripVertical, Network, Server, Monitor, Cpu, HardDrive } from 'lucide-react';
import api from '../../services/api';

const LabConfigurationWizard = ({ isOpen, onClose, initialData, editMode = false, labToEdit = null }) => {
  const { isDark } = useTheme();
  const [currentStep, setCurrentStep] = useState(1);
  const [labData, setLabData] = useState({
    name: '',
    description: '',
    products: [],
    scenarios: [],
    selectedScenarios: [],
    executionOrder: [],
    topology: {},
    configuration: {}
  });
  const [scenarioFilter, setScenarioFilter] = useState('All');
  const [isDeploying, setIsDeploying] = useState(false);
  const [deploymentError, setDeploymentError] = useState(null);
  const [showMetrics, setShowMetrics] = useState(false);
  const [selectedProductForMetrics, setSelectedProductForMetrics] = useState(null);
  const [productMetrics, setProductMetrics] = useState(null);
  const [loadingMetrics, setLoadingMetrics] = useState(false);

  const steps = [
    { id: 1, label: 'Review Products', key: 'review' },
    { id: 2, label: 'Scenarios', key: 'scenarios' },
    { id: 3, label: 'Topology', key: 'topology' },
    { id: 4, label: 'Deploy', key: 'deploy' }
  ];

  useEffect(() => {
    if (initialData) {
      setLabData(prev => ({
        ...prev,
        products: initialData.products || [],
        scenarios: initialData.scenarios || [],
        description: initialData.notes || ''
      }));
    }
  }, [initialData]);

  if (!isOpen) return null;

  const handleShowMetrics = async (product) => {
    setSelectedProductForMetrics(product);
    setShowMetrics(true);
    setLoadingMetrics(true);
    
    try {
      // Generate AI-powered metrics like in ConfigureProductEnvironmentDialog
      const response = await api.post('/ai/generate-metrics', {
        product: {
          name: product.displayName || product.name,
          vendor: product.vendor,
          category: product.category,
          description: product.short_description,
          strengths: product.strengths,
          use_cases: product.use_cases,
          deployment_type: product.deployment_type,
          cost_tier: product.cost_tier
        },
        userProfile: {
          role: 'Security Manager',
          industry: 'Technology',
          region: 'Global'
        },
        context: {
          labType: 'security_testing',
          environment: 'enterprise',
          requestSource: 'lab_wizard'
        }
      });
      
      if (response.data.status === 'success') {
        setProductMetrics(response.data.data.metrics);
      } else {
        console.error('Failed to generate metrics:', response.data);
      }
    } catch (error) {
      console.error('Error generating metrics:', error);
    } finally {
      setLoadingMetrics(false);
    }
  };

  const handleNext = () => {
    if (currentStep < 4) {
      setCurrentStep(currentStep + 1);
    } else if (currentStep === 4) {
      handleDeploy();
    }
  };

  const handleBack = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleClose = () => {
    setCurrentStep(1);
    setIsDeploying(false);
    setDeploymentError(null);
    onClose();
  };

  const handleDeploy = async () => {
    try {
      setIsDeploying(true);
      setDeploymentError(null);
      
      console.log('🚀 Starting lab', editMode ? 'update' : 'deployment', 'with data:', labData);
      
      // Create lab configuration
      const labConfig = {
        name: labData.name || 'Security Testing Lab',
        description: labData.description || 'AI-powered security testing environment',
        products: labData.products || [],
        scenarios: [
          { name: 'SSH Brute Force', category: 'Network', description: 'Network-based brute force attack', testableWith: ['CrowdStrike', 'SentinelOne'] },
          { name: 'Malware Deployment', category: 'Endpoint', description: 'Endpoint malware deployment test', testableWith: ['CrowdStrike', 'SentinelOne'] },
          { name: 'Credential Harvesting', category: 'Endpoint', description: 'Credential harvesting simulation', testableWith: ['CrowdStrike', 'SentinelOne'] }
        ],
        topology: {
          modifications: ''
        },
        resourceRequirements: {
          virtualMachines: 4,
          totalCpu: 8,
          totalMemory: 16,
          totalStorage: 120,
          estimatedDuration: { min: 120, max: 240 }
        }
      };
      
      if (editMode && labToEdit) {
        // Update existing lab
        const updateResponse = await api.put(`/labs/${labToEdit._id}`, labConfig);
        
        if (updateResponse.data.status === 'success') {
          console.log('✅ Lab updated successfully');
          alert('Lab configuration updated successfully!');
          handleClose();
        } else {
          throw new Error(updateResponse.data.message || 'Failed to update lab');
        }
      } else {
        // Create new lab
        const createResponse = await api.post('/labs/create', labConfig);
        
        if (createResponse.data.status === 'success') {
          const labId = createResponse.data.data.lab._id;
          console.log('✅ Lab created successfully:', labId);
          
          // Check if we should skip deployment (when coming from product search)
          const shouldSkipDeployment = initialData?.skipDeployment || false;
          
          if (shouldSkipDeployment) {
            console.log('⏭️ Skipping automatic deployment - lab created in draft status');
            handleClose();
            return;
          }
          
          // Deploy lab only if not skipping
          const deployResponse = await api.post(`/labs/${labId}/deploy`);
          
          if (deployResponse.data.status === 'success') {
            console.log('✅ Lab deployment started successfully');
            alert('Lab deployment started successfully! Your security testing environment is being provisioned.');
            handleClose();
          } else {
            throw new Error(deployResponse.data.message || 'Failed to deploy lab');
          }
        } else {
          throw new Error(createResponse.data.message || 'Failed to create lab');
        }
      }
      
    } catch (error) {
      console.error('❌ Lab', editMode ? 'update' : 'deployment', 'error:', error);
      setDeploymentError(error.response?.data?.message || error.message || `Failed to ${editMode ? 'update' : 'deploy'} lab`);
    } finally {
      setIsDeploying(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-60 z-[70] flex items-center justify-center p-4">
      <div className={`relative w-full max-w-4xl rounded-2xl shadow-2xl overflow-hidden ${
        isDark ? 'bg-gray-800' : 'bg-white'
      } max-h-[90vh] overflow-y-auto`}>
        
        {/* Header */}
        <div className={`px-6 py-4 border-b ${isDark ? 'border-gray-700' : 'border-gray-200'}`}>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className={`text-xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                {editMode ? 'Edit Lab Configuration' : 'Lab Configuration Wizard'}
              </h2>
              <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                {editMode ? 'Modify your lab settings and configuration' : 'Configure your security testing environment'}
              </p>
            </div>
            <button onClick={handleClose} className={`p-2 rounded-lg ${isDark ? 'hover:bg-gray-700' : 'hover:bg-gray-100'}`}>
              <X className={`w-5 h-5 ${isDark ? 'text-gray-400' : 'text-gray-600'}`} />
            </button>
          </div>
          
          {/* Step Progress */}
          <div className="flex items-center space-x-4">
            {steps.map((step, index) => (
              <div key={step.id} className="flex items-center">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
                  currentStep === step.id
                    ? 'bg-cyan-500 text-white'
                    : currentStep > step.id
                    ? 'bg-green-500 text-white'
                    : isDark ? 'bg-gray-600 text-gray-300' : 'bg-gray-300 text-gray-600'
                }`}>
                  {step.id}
                </div>
                <span className={`ml-2 text-sm font-medium ${
                  currentStep === step.id ? 'text-cyan-500' : isDark ? 'text-gray-400' : 'text-gray-600'
                }`}>
                  {step.label}
                </span>
                {index < steps.length - 1 && (
                  <div className={`w-8 h-px mx-4 ${
                    currentStep > step.id ? 'bg-green-500' : isDark ? 'bg-gray-600' : 'bg-gray-300'
                  }`} />
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Content */}
        <div className="p-6 min-h-[400px]">
          {/* Deployment Error */}
          {deploymentError && (
            <div className={`mb-4 p-4 rounded-lg border-l-4 border-red-500 ${
              isDark ? 'bg-red-900/20' : 'bg-red-50'
            }`}>
              <p className={`text-sm font-medium ${isDark ? 'text-red-200' : 'text-red-800'}`}>
                Deployment Error
              </p>
              <p className={`text-sm mt-1 ${isDark ? 'text-red-300' : 'text-red-700'}`}>
                {deploymentError}
              </p>
            </div>
          )}
          {currentStep === 1 && (
            <div className="space-y-6">
              {/* Lab Name */}
              <div>
                <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                  Lab Name
                </label>
                <input
                  type="text"
                  value={labData.name}
                  onChange={(e) => setLabData(prev => ({...prev, name: e.target.value}))}
                  placeholder="e.g., Healthcare HIPAA Compliance Test"
                  className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 ${
                    isDark ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300 text-gray-900'
                  }`}
                />
                <p className={`text-xs mt-1 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                  Give your lab a descriptive name
                </p>
              </div>

              {/* Selected Products */}
              <div>
                <h3 className={`text-lg font-semibold mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                  Selected Products ({labData.products.length})
                </h3>
                <div className="space-y-3">
                  {labData.products.map((product, index) => (
                    <div key={product.id || index} className={`flex items-center justify-between p-4 rounded-lg border ${
                      isDark ? 'border-gray-600 bg-gray-700' : 'border-gray-300 bg-white'
                    }`}>
                      <div className="flex items-center gap-3">
                        <div className={`w-10 h-10 rounded-lg flex items-center justify-center overflow-hidden ${
                          product.vendor === 'CrowdStrike' ? 'bg-red-100' : 
                          product.vendor === 'SentinelOne' ? 'bg-purple-100' : 
                          isDark ? 'bg-gray-700' : 'bg-gray-100'
                        }`}>
                          {product.logo ? (
                            <img 
                              src={product.logo} 
                              alt={product.displayName || product.name}
                              className="w-full h-full object-contain p-1"
                              onError={(e) => {
                                console.log('❌ Logo failed to load for:', product.name, product.logo);
                                e.target.style.display = 'none';
                                const parent = e.target.parentElement;
                                const fallback = parent.querySelector('.fallback-icon');
                                if (fallback) fallback.style.display = 'flex';
                              }}
                              onLoad={() => {
                                console.log('✅ Logo loaded successfully for:', product.name);
                              }}
                            />
                          ) : null}
                          <Shield className={`fallback-icon w-5 h-5 ${
                            product.vendor === 'CrowdStrike' ? 'text-red-500' : 
                            product.vendor === 'SentinelOne' ? 'text-purple-500' : 
                            isDark ? 'text-gray-400' : 'text-gray-600'
                          } ${product.logo ? 'hidden' : 'flex'}`} />
                        </div>
                        <div>
                          <h4 className={`font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                            {product.displayName || product.name}
                          </h4>
                          <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                            {product.vendor} • {product.category?.split('(')[0].trim() || 'Endpoint Detection'}
                          </p>
                        </div>
                      </div>
                      <button 
                        onClick={() => handleShowMetrics(product)}
                        className="flex items-center gap-2 px-4 py-2 bg-cyan-500 hover:bg-cyan-600 text-white rounded-lg text-sm font-medium transition-colors"
                      >
                        <Zap className="w-4 h-4" />
                        Metrics
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Success Criteria */}
              <div>
                <div className="flex items-center gap-2 mb-4">
                  <Target className="w-5 h-5 text-cyan-500" />
                  <h3 className={`text-lg font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                    Success Criteria
                  </h3>
                  <Zap className="w-4 h-4 text-cyan-500" />
                </div>
                
                <div className="grid grid-cols-2 gap-6">
                  {/* Lab Objectives */}
                  <div>
                    <h4 className={`font-medium mb-3 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                      ✅ Lab Objectives
                    </h4>
                    <div className="space-y-2">
                      {[
                        'Endpoint detection speed and accuracy',
                        'Validate SIEM alert correlation', 
                        'Measure lateral movement blocking effectiveness'
                      ].map((objective, index) => (
                        <label key={index} className="flex items-center gap-2">
                          <input 
                            type="checkbox" 
                            defaultChecked 
                            className="rounded border-gray-300 text-cyan-500 focus:ring-cyan-500"
                          />
                          <span className={`text-sm ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                            {objective}
                          </span>
                        </label>
                      ))}
                    </div>
                  </div>

                  {/* Recommended Scenarios */}
                  <div>
                    <h4 className={`font-medium mb-3 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                      ⚡ Recommended Scenarios
                    </h4>
                    <div className="space-y-2">
                      {labData.scenarios.map((scenario, index) => (
                        <label key={index} className="flex items-center gap-2">
                          <input 
                            type="radio" 
                            name="scenario" 
                            defaultChecked={index === 0}
                            className="border-gray-300 text-cyan-500 focus:ring-cyan-500"
                          />
                          <span className={`text-sm ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                            {scenario}
                          </span>
                        </label>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Expected Metrics */}
              <div>
                <div className="flex items-center gap-2 mb-4">
                  <Activity className="w-5 h-5 text-blue-500" />
                  <h3 className={`text-lg font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                    Expected Metrics
                  </h3>
                  <span className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                    Click on a product above to view detailed metrics
                  </span>
                </div>
                
                <div className="grid grid-cols-4 gap-4">
                  {[
                    { label: 'Cost Efficiency', value: '78%', color: 'text-green-600' },
                    { label: 'Effectiveness', value: '85%', color: 'text-blue-600' },
                    { label: 'Interoperability', value: '72%', color: 'text-purple-600' },
                    { label: 'Scalability', value: '80%', color: 'text-orange-600' }
                  ].map((metric, index) => (
                    <div key={index} className={`text-center p-4 rounded-lg border ${
                      isDark ? 'border-gray-600 bg-gray-700' : 'border-gray-300 bg-gray-50'
                    }`}>
                      <div className={`text-2xl font-bold mb-1 ${metric.color}`}>
                        {metric.value}
                      </div>
                      <div className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                        {metric.label}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
          {currentStep === 2 && (
            <div className="space-y-6">
              {/* Attack Scenarios Header */}
              <div>
                <h3 className={`text-lg font-semibold mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                  Select Attack Scenarios (14 Available)
                </h3>
                <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                  Choose the attack scenarios you want to test (minimum 1)
                </p>
              </div>

              {/* Category Filters */}
              <div className="flex gap-2">
                {['All', 'AI/ML Security', 'Endpoint', 'Network', 'Web App'].map((category) => (
                  <button
                    key={category}
                    onClick={() => setScenarioFilter(category)}
                    className={`px-4 py-2 rounded-lg font-medium text-sm transition-colors ${
                      scenarioFilter === category
                        ? 'bg-cyan-500 text-white'
                        : isDark
                        ? 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                        : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                    }`}
                  >
                    {category}
                  </button>
                ))}
              </div>

              {/* Scenario Cards */}
              <div className="grid grid-cols-2 gap-4">
                {/* AI/ML Security Scenarios */}
                {(scenarioFilter === 'All' || scenarioFilter === 'AI/ML Security') && (
                  <div className={`p-4 rounded-lg border ${
                    isDark ? 'border-gray-600 bg-gray-700' : 'border-gray-300 bg-purple-50'
                  }`}>
                    <div className="flex items-center gap-2 mb-3">
                      <div className="w-6 h-6 rounded bg-purple-500 flex items-center justify-center">
                        <Activity className="w-4 h-4 text-white" />
                      </div>
                      <div>
                        <h4 className={`font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                          AI/ML Security
                        </h4>
                        <p className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                          BERT Adversarial Attack
                        </p>
                      </div>
                      <input
                        type="checkbox"
                        className="ml-auto rounded border-gray-300 text-cyan-500 focus:ring-cyan-500"
                      />
                    </div>
                    <p className={`text-sm mb-3 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                      Injects Unicode bypass characters into LLM prompts to evade input validation against toxic language.
                    </p>
                    <div className="space-y-1">
                      <p className={`text-xs font-medium ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                        TESTABLE WITH:
                      </p>
                      <div className="flex items-center gap-2">
                        <span className={`px-2 py-1 rounded text-xs ${
                          isDark ? 'bg-purple-900 text-purple-300' : 'bg-purple-100 text-purple-700'
                        }`}>SentinelOne</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Network Scenarios */}
                {(scenarioFilter === 'All' || scenarioFilter === 'Network') && (
                  <div className={`p-4 rounded-lg border ${
                    isDark ? 'border-gray-600 bg-gray-700' : 'border-gray-300 bg-blue-50'
                  }`}>
                    <div className="flex items-center gap-2 mb-3">
                      <div className="w-6 h-6 rounded bg-blue-500 flex items-center justify-center">
                        <Shield className="w-4 h-4 text-white" />
                      </div>
                      <div>
                        <h4 className={`font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                          Network
                        </h4>
                        <p className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                          SSH Brute Force
                        </p>
                      </div>
                      <input
                        type="checkbox"
                        defaultChecked
                        className="ml-auto rounded border-gray-300 text-cyan-500 focus:ring-cyan-500"
                      />
                    </div>
                    <p className={`text-sm mb-3 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                      Attempts dictionary attacks against SSH port through brute force techniques.
                    </p>
                    <div className="space-y-1">
                      <p className={`text-xs font-medium ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                        TESTABLE WITH:
                      </p>
                      <div className="flex items-center gap-2">
                        <span className={`px-2 py-1 rounded text-xs ${
                          isDark ? 'bg-purple-900 text-purple-300' : 'bg-purple-100 text-purple-700'
                        }`}>SentinelOne</span>
                        <span className={`px-2 py-1 rounded text-xs ${
                          isDark ? 'bg-red-900 text-red-300' : 'bg-red-100 text-red-700'
                        }`}>CrowdStrike</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Endpoint Scenarios */}
                {(scenarioFilter === 'All' || scenarioFilter === 'Endpoint') && (
                  <div className={`p-4 rounded-lg border ${
                    isDark ? 'border-gray-600 bg-gray-700' : 'border-gray-300 bg-yellow-50'
                  }`}>
                    <div className="flex items-center gap-2 mb-3">
                      <div className="w-6 h-6 rounded bg-yellow-500 flex items-center justify-center">
                        <Target className="w-4 h-4 text-white" />
                      </div>
                      <div>
                        <h4 className={`font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                          Endpoint
                        </h4>
                        <p className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                          Ransomware Emulation
                        </p>
                      </div>
                      <input
                        type="checkbox"
                        className="ml-auto rounded border-gray-300 text-cyan-500 focus:ring-cyan-500"
                      />
                    </div>
                    <p className={`text-sm mb-3 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                      Simulates Wannacry's behavior for ransomware end-system movement and return prevention.
                    </p>
                    <div className="space-y-1">
                      <p className={`text-xs font-medium ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                        TESTABLE WITH:
                      </p>
                      <div className="flex items-center gap-2">
                        <span className={`px-2 py-1 rounded text-xs ${
                          isDark ? 'bg-purple-900 text-purple-300' : 'bg-purple-100 text-purple-700'
                        }`}>SentinelOne</span>
                        <span className={`px-2 py-1 rounded text-xs ${
                          isDark ? 'bg-red-900 text-red-300' : 'bg-red-100 text-red-700'
                        }`}>CrowdStrike</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Web App Scenarios */}
                {(scenarioFilter === 'All' || scenarioFilter === 'Web App') && (
                  <div className={`p-4 rounded-lg border ${
                    isDark ? 'border-gray-600 bg-gray-700' : 'border-gray-300 bg-green-50'
                  }`}>
                    <div className="flex items-center gap-2 mb-3">
                      <div className="w-6 h-6 rounded bg-green-500 flex items-center justify-center">
                        <Zap className="w-4 h-4 text-white" />
                      </div>
                      <div>
                        <h4 className={`font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                          Web App
                        </h4>
                        <p className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                          Directory Enumeration
                        </p>
                      </div>
                      <input
                        type="checkbox"
                        className="ml-auto rounded border-gray-300 text-cyan-500 focus:ring-cyan-500"
                      />
                    </div>
                    <p className={`text-sm mb-3 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                      Enumerates sensitive data from GIT queries to bypass standard DLP solutions.
                    </p>
                    <div className="space-y-1">
                      <p className={`text-xs font-medium ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                        TESTABLE WITH:
                      </p>
                      <div className="flex items-center gap-2">
                        <span className={`px-2 py-1 rounded text-xs ${
                          isDark ? 'bg-red-900 text-red-300' : 'bg-red-100 text-red-700'
                        }`}>CrowdStrike</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Custom Scenarios */}
              <div>
                <div className="flex items-center gap-2 mb-4">
                  <h4 className={`font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                    Custom Scenarios (0)
                  </h4>
                </div>
                <button className={`flex items-center gap-2 px-4 py-2 border-2 border-dashed rounded-lg transition-colors ${
                  isDark 
                    ? 'border-gray-600 text-gray-400 hover:border-gray-500 hover:text-gray-300'
                    : 'border-gray-300 text-gray-600 hover:border-gray-400 hover:text-gray-700'
                }`}>
                  <Plus className="w-4 h-4" />
                  Add your own scenario
                </button>
              </div>

              {/* Execution Order */}
              <div>
                <h4 className={`font-semibold mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                  Execution Order
                </h4>
                <p className={`text-sm mb-4 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                  Drag to reorder how scenarios will be executed in the lab
                </p>
                
                <div className="space-y-2">
                  {/* Selected scenarios execution order */}
                  {[
                    { name: 'BERT Adversarial Attack', category: 'AI/ML SECURITY', color: 'bg-cyan-500' },
                    { name: 'SSH Brute Force', category: 'NETWORK', color: 'bg-blue-500' },
                    { name: 'Credential Harvesting', category: 'ENDPOINT', color: 'bg-red-500' }
                  ].map((scenario, index) => (
                    <div key={index} className={`flex items-center gap-3 p-3 rounded-lg border ${
                      isDark ? 'border-gray-600 bg-gray-700' : 'border-gray-300 bg-white'
                    }`}>
                      <GripVertical className={`w-4 h-4 cursor-move ${isDark ? 'text-gray-400' : 'text-gray-500'}`} />
                      <div className={`w-6 h-6 rounded flex items-center justify-center ${scenario.color}`}>
                        <span className="text-white text-xs font-bold">{index + 1}</span>
                      </div>
                      <div className="flex-1">
                        <p className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                          {scenario.name}
                        </p>
                        <p className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                          {scenario.category}
                        </p>
                      </div>
                      <button className={`p-1 rounded hover:bg-red-100 ${isDark ? 'hover:bg-red-900/30' : ''}`}>
                        <Trash2 className="w-4 h-4 text-red-500" />
                      </button>
                    </div>
                  ))}
                </div>
                
                <div className={`mt-4 p-3 rounded-lg border ${
                  isDark ? 'border-gray-600 bg-gray-800' : 'border-gray-300 bg-gray-50'
                }`}>
                  <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                    <span className="font-medium text-cyan-500">3 Selected</span> • 
                    <span className="font-medium"> Select more scenarios</span>
                  </p>
                </div>
              </div>
            </div>
          )}
          {currentStep === 3 && (
            <div className="space-y-6">
              {/* Infrastructure Topology Header */}
              <div>
                <h3 className={`text-lg font-semibold mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                  Infrastructure Topology
                </h3>
                <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                  Review the network topology that will be deployed for your lab
                </p>
              </div>

              {/* Topology Diagram */}
              <div className={`relative p-6 rounded-lg border ${isDark ? 'border-gray-600 bg-gray-700' : 'border-gray-300 bg-white'}`}>
                {/* Samurai Dojo Logo/Header */}
                <div className="flex items-center gap-2 mb-6">
                  <div className="w-8 h-8 bg-cyan-500 rounded-lg flex items-center justify-center">
                    <Shield className="w-5 h-5 text-white" />
                  </div>
                  <span className={`font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>Samurai Dojo</span>
                </div>

                {/* Network Topology Diagram */}
                <div className="relative min-h-[400px] bg-gradient-to-br from-green-50 via-blue-50 to-purple-50 rounded-lg p-6 overflow-hidden">
                  {/* Background Grid */}
                  <div className="absolute inset-0 opacity-20" style={{
                    backgroundImage: `
                      linear-gradient(rgba(0,0,0,0.1) 1px, transparent 1px),
                      linear-gradient(90deg, rgba(0,0,0,0.1) 1px, transparent 1px)
                    `,
                    backgroundSize: '20px 20px'
                  }}></div>

                  {/* Network Segments */}
                  {/* Management Network - Top Left */}
                  <div className="absolute top-4 left-4 w-48 h-24 bg-green-200 border-2 border-green-400 rounded-lg p-2">
                    <div className="text-xs font-bold text-green-800 mb-1">Management Network</div>
                    <div className="text-xs text-green-700">172.16.1.0/24</div>
                    <div className="flex items-center justify-center mt-2">
                      <Monitor className="w-6 h-6 text-green-600" />
                    </div>
                  </div>

                  {/* Attack Network - Top Right */}
                  <div className="absolute top-4 right-4 w-48 h-24 bg-red-200 border-2 border-red-400 rounded-lg p-2">
                    <div className="text-xs font-bold text-red-800 mb-1">Attack Network</div>
                    <div className="text-xs text-red-700">192.168.1.0/24</div>
                    <div className="flex items-center justify-center mt-2">
                      <Target className="w-6 h-6 text-red-600" />
                    </div>
                  </div>

                  {/* Security Tools - Left Side */}
                  <div className="absolute left-8 top-32">
                    {/* CrowdStrike */}
                    <div className="w-16 h-16 bg-red-500 rounded-lg flex items-center justify-center mb-4">
                      <Shield className="w-8 h-8 text-white" />
                    </div>
                    <div className="text-xs text-center text-gray-700 font-medium">CrowdStrike</div>
                    <div className="text-xs text-center text-gray-600">Falcon EDR</div>
                  </div>

                  {/* SentinelOne */}
                  <div className="absolute left-8 top-56">
                    <div className="w-16 h-16 bg-purple-500 rounded-lg flex items-center justify-center mb-4">
                      <Activity className="w-8 h-8 text-white" />
                    </div>
                    <div className="text-xs text-center text-gray-700 font-medium">SentinelOne</div>
                    <div className="text-xs text-center text-gray-600">Singularity</div>
                  </div>

                  {/* Central Server Infrastructure */}
                  <div className="absolute left-1/2 top-32 transform -translate-x-1/2">
                    {/* Main Server */}
                    <div className="w-20 h-20 bg-blue-500 rounded-lg flex items-center justify-center mb-2">
                      <Server className="w-10 h-10 text-white" />
                    </div>
                    <div className="text-xs text-center text-gray-700 font-medium">Ubuntu Server</div>
                    <div className="text-xs text-center text-gray-600">10.0.1.10</div>
                  </div>

                  {/* Target Systems - Right Side */}
                  <div className="absolute right-8 top-32">
                    {/* Windows Target */}
                    <div className="w-16 h-16 bg-blue-400 rounded-lg flex items-center justify-center mb-4">
                      <Monitor className="w-8 h-8 text-white" />
                    </div>
                    <div className="text-xs text-center text-gray-700 font-medium">Windows</div>
                    <div className="text-xs text-center text-gray-600">Target System</div>
                  </div>

                  <div className="absolute right-8 top-56">
                    {/* Linux Target */}
                    <div className="w-16 h-16 bg-orange-400 rounded-lg flex items-center justify-center mb-4">
                      <Cpu className="w-8 h-8 text-white" />
                    </div>
                    <div className="text-xs text-center text-gray-700 font-medium">Linux</div>
                    <div className="text-xs text-center text-gray-600">Target System</div>
                  </div>

                  {/* Network Connections - SVG Lines */}
                  <svg className="absolute inset-0 w-full h-full pointer-events-none">
                    <defs>
                      <marker id="arrowhead" markerWidth="10" markerHeight="7" refX="0" refY="3.5" orient="auto">
                        <polygon points="0 0, 10 3.5, 0 7" fill="#6366f1" />
                      </marker>
                    </defs>
                    
                    {/* Connection lines */}
                    <line x1="120" y1="200" x2="200" y2="200" stroke="#6366f1" strokeWidth="2" markerEnd="url(#arrowhead)" />
                    <line x1="280" y1="200" x2="360" y2="200" stroke="#6366f1" strokeWidth="2" markerEnd="url(#arrowhead)" />
                    <line x1="120" y1="280" x2="200" y2="240" stroke="#6366f1" strokeWidth="2" markerEnd="url(#arrowhead)" />
                    <line x1="280" y1="240" x2="360" y2="200" stroke="#6366f1" strokeWidth="2" markerEnd="url(#arrowhead)" />
                    <line x1="280" y1="240" x2="360" y2="280" stroke="#6366f1" strokeWidth="2" markerEnd="url(#arrowhead)" />
                  </svg>

                  {/* Network Labels */}
                  <div className="absolute bottom-4 left-4 bg-white bg-opacity-90 rounded-lg p-2 text-xs">
                    <div className="font-bold text-gray-800">Network Overview</div>
                    <div className="text-gray-600">• 4 Network Segments</div>
                    <div className="text-gray-600">• 2 Security Products</div>
                    <div className="text-gray-600">• 3 Target Systems</div>
                  </div>

                  {/* Legend */}
                  <div className="absolute bottom-4 right-4 space-y-4">
                    <div className="flex items-center gap-2 bg-red-100 p-2 rounded">
                      <div className="w-4 h-4 bg-red-500 rounded"></div>
                      <span className="text-xs font-medium text-red-700">CrowdStrike</span>
                    </div>
                    <div className="flex items-center gap-2 bg-purple-100 p-2 rounded">
                      <div className="w-4 h-4 bg-purple-500 rounded"></div>
                      <span className="text-xs font-medium text-purple-700">SentinelOne</span>
                    </div>
                    <div className="flex items-center gap-2 bg-blue-100 p-2 rounded">
                      <div className="w-4 h-4 bg-blue-500 rounded"></div>
                      <span className="text-xs font-medium text-blue-700">Infrastructure</span>
                    </div>
                    <div className="flex items-center gap-2 bg-orange-100 p-2 rounded">
                      <div className="w-4 h-4 bg-orange-500 rounded"></div>
                      <span className="text-xs font-medium text-orange-700">Target Systems</span>
                    </div>
                  </div>
                </div>

                {/* Configuration Details */}
                <div className={`mt-4 p-4 rounded-lg border-l-4 border-orange-500 ${
                  isDark ? 'bg-orange-900/20' : 'bg-orange-50'
                }`}>
                  <p className={`text-sm font-medium ${isDark ? 'text-orange-200' : 'text-orange-800'}`}>
                    IP addresses and specific configuration will be finalized once the lab is deployed. 
                    The topology structure above represents your lab's architecture.
                  </p>
                </div>
              </div>

              {/* Request Modifications */}
              <div>
                <h4 className={`font-semibold mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                  Request Modifications
                </h4>
                <p className={`text-sm mb-4 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                  Need subtle changes? Describe what you'd like to adjust (e.g., "Add a firewall between subnets").
                </p>
                
                <textarea
                  rows={4}
                  placeholder="Describe any modifications you'd like to make to the topology..."
                  className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 resize-none ${
                    isDark ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400' : 'bg-white border-gray-300 text-gray-900 placeholder-gray-500'
                  }`}
                />
              </div>
            </div>
          )}
          {currentStep === 4 && (
            <div className="space-y-6">
              {/* Deploy Header */}
              <div>
                <h3 className={`text-lg font-semibold mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                  Deploy Your Security Lab
                </h3>
                <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                  Review your configuration and deploy your security testing environment
                </p>
              </div>

              {/* Configuration Summary */}
              <div className={`rounded-lg border p-6 ${isDark ? 'border-gray-600 bg-gray-700' : 'border-gray-300 bg-gray-50'}`}>
                <h4 className={`font-semibold mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                  Configuration Summary
                </h4>
                
                <div className="grid grid-cols-2 gap-6">
                  {/* Lab Details */}
                  <div>
                    <h5 className={`font-medium mb-3 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                      Lab Details
                    </h5>
                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <span className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>Name:</span>
                        <span className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                          {labData.name || 'Healthcare HIPAA Compliance Test'}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>Products:</span>
                        <span className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                          {labData.products.length} Selected
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>Scenarios:</span>
                        <span className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                          3 Selected
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>Duration:</span>
                        <span className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                          2-4 hours
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Resource Requirements */}
                  <div>
                    <h5 className={`font-medium mb-3 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                      Resource Requirements
                    </h5>
                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <span className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>VMs:</span>
                        <span className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                          4 Virtual Machines
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>CPU:</span>
                        <span className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                          8 vCPUs
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>Memory:</span>
                        <span className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                          16 GB RAM
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>Storage:</span>
                        <span className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                          120 GB SSD
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Selected Products */}
              <div>
                <h4 className={`font-semibold mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                  Selected Security Products
                </h4>
                <div className="grid grid-cols-2 gap-4">
                  {labData.products.map((product, index) => (
                    <div key={product.id || index} className={`flex items-center gap-3 p-4 rounded-lg border ${
                      isDark ? 'border-gray-600 bg-gray-800' : 'border-gray-300 bg-white'
                    }`}>
                      <div className={`w-10 h-10 rounded-lg flex items-center justify-center overflow-hidden ${
                        product.vendor === 'CrowdStrike' ? 'bg-red-100' : 
                        product.vendor === 'SentinelOne' ? 'bg-purple-100' : 
                        isDark ? 'bg-gray-700' : 'bg-gray-100'
                      }`}>
                        {product.logo ? (
                          <img 
                            src={product.logo} 
                            alt={product.displayName || product.name}
                            className="w-full h-full object-contain p-1"
                            onError={(e) => {
                              console.log('❌ Logo failed to load for:', product.name, product.logo);
                              e.target.style.display = 'none';
                              const parent = e.target.parentElement;
                              const fallback = parent.querySelector('.fallback-icon');
                              if (fallback) fallback.style.display = 'flex';
                            }}
                            onLoad={() => {
                              console.log('✅ Logo loaded successfully for:', product.name);
                            }}
                          />
                        ) : null}
                        <Shield className={`fallback-icon w-6 h-6 ${
                          product.vendor === 'CrowdStrike' ? 'text-red-500' : 
                          product.vendor === 'SentinelOne' ? 'text-purple-500' : 
                          isDark ? 'text-gray-400' : 'text-gray-600'
                        } ${product.logo ? 'hidden' : 'flex'}`} />
                      </div>
                      <div className="flex-1">
                        <h5 className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                          {product.displayName || product.name}
                        </h5>
                        <p className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                          {product.vendor} • Ready for deployment
                        </p>
                      </div>
                      <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Deployment Timeline */}
              <div>
                <h4 className={`font-semibold mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                  Deployment Timeline
                </h4>
                <div className="space-y-3">
                  {[
                    { step: 'Infrastructure Provisioning', time: '2-3 minutes', status: 'pending' },
                    { step: 'Security Tools Installation', time: '5-8 minutes', status: 'pending' },
                    { step: 'Network Configuration', time: '1-2 minutes', status: 'pending' },
                    { step: 'Final Validation & Testing', time: '2-3 minutes', status: 'pending' }
                  ].map((item, index) => (
                    <div key={index} className={`flex items-center gap-4 p-3 rounded-lg ${
                      isDark ? 'bg-gray-800' : 'bg-white'
                    } border ${isDark ? 'border-gray-600' : 'border-gray-200'}`}>
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center border-2 ${
                        item.status === 'completed' ? 'border-green-500 bg-green-500' :
                        item.status === 'running' ? 'border-blue-500 bg-blue-500' :
                        'border-gray-400'
                      }`}>
                        <span className={`text-xs font-bold ${
                          item.status === 'pending' ? (isDark ? 'text-gray-400' : 'text-gray-600') : 'text-white'
                        }`}>
                          {index + 1}
                        </span>
                      </div>
                      <div className="flex-1">
                        <p className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                          {item.step}
                        </p>
                        <p className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                          Estimated: {item.time}
                        </p>
                      </div>
                      <div className={`text-xs px-2 py-1 rounded ${
                        item.status === 'completed' ? 'bg-green-100 text-green-700' :
                        item.status === 'running' ? 'bg-blue-100 text-blue-700' :
                        isDark ? 'bg-gray-700 text-gray-400' : 'bg-gray-100 text-gray-600'
                      }`}>
                        {item.status === 'pending' ? 'Waiting' : item.status}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Terms and Deployment */}
              <div className={`p-4 rounded-lg border ${
                isDark ? 'border-gray-600 bg-gray-800' : 'border-gray-300 bg-blue-50'
              }`}>
                <div className="flex items-start gap-3">
                  <input
                    type="checkbox"
                    id="terms"
                    className="mt-1 rounded border-gray-300 text-blue-500 focus:ring-blue-500"
                  />
                  <div>
                    <label htmlFor="terms" className={`text-sm font-medium cursor-pointer ${
                      isDark ? 'text-white' : 'text-gray-900'
                    }`}>
                      I understand and agree to the lab terms
                    </label>
                    <p className={`text-xs mt-1 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                      This lab environment will be automatically destroyed after the session ends. 
                      All data will be permanently deleted for security purposes.
                    </p>
                  </div>
                </div>
              </div>

              {/* Cost Estimate */}
              <div className={`p-4 rounded-lg border-l-4 border-green-500 ${
                isDark ? 'bg-green-900/20' : 'bg-green-50'
              }`}>
                <h5 className={`font-medium mb-2 ${isDark ? 'text-green-200' : 'text-green-800'}`}>
                  Estimated Lab Cost: $0.00
                </h5>
                <p className={`text-sm ${isDark ? 'text-green-300' : 'text-green-700'}`}>
                  This lab session is included in your current plan. No additional charges will apply.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className={`px-6 py-4 border-t flex items-center justify-between ${isDark ? 'border-gray-700' : 'border-gray-200'}`}>
          <button 
            onClick={handleBack}
            disabled={currentStep === 1}
            className={`flex items-center gap-2 px-6 py-2 rounded-lg font-medium transition-colors ${
              currentStep === 1 
                ? 'text-gray-400 cursor-not-allowed'
                : isDark ? 'text-gray-300 hover:text-gray-200' : 'text-gray-600 hover:text-gray-700'
            }`}
          >
            <ChevronLeft className="w-4 h-4" />
            Back
          </button>
          
          <button 
            onClick={handleNext}
            disabled={isDeploying}
            className={`flex items-center gap-2 px-6 py-2 rounded-lg font-medium transition-colors ${
              isDeploying
                ? 'bg-gray-500 cursor-not-allowed text-white'
                : currentStep === 4
                ? 'bg-green-500 hover:bg-green-600 text-white'
                : 'bg-cyan-500 hover:bg-cyan-600 text-white'
            }`}
          >
            {isDeploying ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                Deploying...
              </>
            ) : currentStep === 4 ? (
              <>
                {editMode ? 'Update Lab' : 'Deploy Lab'}
                <ChevronRight className="w-4 h-4" />
              </>
            ) : (
              <>
                Next: {steps[currentStep]?.label}
                <ChevronRight className="w-4 h-4" />
              </>
            )}
          </button>
        </div>
      </div>

      {/* Product Metrics Dialog */}
      {showMetrics && selectedProductForMetrics && (
        <div className="fixed inset-0 bg-black bg-opacity-60 z-[80] flex items-center justify-center p-4">
          <div className={`relative w-full max-w-2xl rounded-2xl shadow-2xl overflow-hidden ${
            isDark ? 'bg-gray-800' : 'bg-white'
          } max-h-[90vh] overflow-y-auto`}>
            
            {/* Metrics Dialog Header */}
            <div className={`px-6 py-4 border-b ${isDark ? 'border-gray-700' : 'border-gray-200'}`}>
              <div className="flex items-center justify-between">
                <div>
                  <h3 className={`text-lg font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                    {selectedProductForMetrics.displayName || selectedProductForMetrics.name}
                  </h3>
                  <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                    AI-Powered Product Analysis
                  </p>
                </div>
                <button 
                  onClick={() => {
                    setShowMetrics(false);
                    setSelectedProductForMetrics(null);
                    setProductMetrics(null);
                  }}
                  className={`p-2 rounded-lg ${isDark ? 'hover:bg-gray-700' : 'hover:bg-gray-100'}`}
                >
                  <X className={`w-5 h-5 ${isDark ? 'text-gray-400' : 'text-gray-600'}`} />
                </button>
              </div>
            </div>

            {/* Metrics Content */}
            <div className="p-6">
              {loadingMetrics ? (
                <div className="flex items-center justify-center py-12">
                  <div className="w-8 h-8 border-2 border-cyan-500 border-t-transparent rounded-full animate-spin"></div>
                </div>
              ) : productMetrics ? (
                <div className="space-y-6">
                  {/* Main Metrics */}
                  <div className="grid grid-cols-2 gap-6">
                    {[
                      { label: 'Cost Efficiency', value: productMetrics.costEfficiency, color: 'green', breakdown: productMetrics.costBreakdown },
                      { label: 'Effectiveness', value: productMetrics.effectiveness, color: 'blue', breakdown: productMetrics.effectivenessBreakdown },
                      { label: 'Interoperability', value: productMetrics.interoperability, color: 'purple', breakdown: productMetrics.interoperabilityBreakdown },
                      { label: 'Scalability', value: productMetrics.scalability, color: 'orange', breakdown: productMetrics.scalabilityBreakdown }
                    ].map((metric, index) => (
                      <div key={index} className={`p-4 rounded-lg border ${isDark ? 'border-gray-700 bg-gray-700' : 'border-gray-200 bg-gray-50'}`}>
                        <div className="flex items-center justify-between mb-3">
                          <h4 className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                            {metric.label}
                          </h4>
                          <span className={`text-2xl font-bold text-${metric.color}-500`}>
                            {metric.value}%
                          </span>
                        </div>
                        
                        {/* Progress Bar with Segments */}
                        <div className={`w-full h-3 rounded-full overflow-hidden ${isDark ? 'bg-gray-600' : 'bg-gray-200'} mb-3`}>
                          <div className="h-full flex">
                            <div 
                              className={`bg-${metric.color}-500`}
                              style={{ width: `${Math.floor(metric.value * 0.4)}%` }}
                            ></div>
                            <div 
                              className={`bg-${metric.color}-400`}
                              style={{ width: `${Math.floor(metric.value * 0.35)}%` }}
                            ></div>
                            <div 
                              className={`bg-${metric.color}-300`}
                              style={{ width: `${Math.floor(metric.value * 0.25)}%` }}
                            ></div>
                          </div>
                        </div>
                        
                        {/* Breakdown */}
                        {metric.breakdown && (
                          <div className="space-y-1 text-xs">
                            {Object.entries(metric.breakdown).map(([key, value]) => (
                              <div key={key} className="flex justify-between">
                                <span className={`capitalize ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                                  {key.replace(/([A-Z])/g, ' $1').toLowerCase()}
                                </span>
                                <span className={`font-medium ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                                  {value}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                  
                  {/* AI Insights */}
                  <div className={`p-4 rounded-lg border-l-4 border-cyan-500 ${isDark ? 'bg-cyan-900/20' : 'bg-cyan-50'}`}>
                    <h4 className={`font-medium mb-2 ${isDark ? 'text-cyan-200' : 'text-cyan-800'}`}>
                      🧠 AI Insights
                    </h4>
                    <p className={`text-sm ${isDark ? 'text-cyan-300' : 'text-cyan-700'}`}>
                      This product shows strong effectiveness ({productMetrics.effectiveness}%) and good scalability ({productMetrics.scalability}%). 
                      Consider the cost-efficiency ratio ({productMetrics.costEfficiency}%) when planning your deployment.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="text-center py-12">
                  <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                    Unable to generate metrics for this product.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default LabConfigurationWizard;
