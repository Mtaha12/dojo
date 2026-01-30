import React from 'react';
import { useTheme } from '../../contexts/ThemeContext';
import { X, Shield, Activity, Target, Calendar, Clock, Cpu, HardDrive, Monitor } from 'lucide-react';

const LabDetailsDialog = ({ isOpen, onClose, lab }) => {
  const { isDark } = useTheme();

  if (!isOpen || !lab) return null;

  const getStatusColor = (status) => {
    switch (status) {
      case 'running': return 'text-green-500 bg-green-100';
      case 'deploying': return 'text-blue-500 bg-blue-100';
      case 'completed': return 'text-gray-500 bg-gray-100';
      case 'failed': return 'text-red-500 bg-red-100';
      default: return 'text-yellow-500 bg-yellow-100';
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-60 z-[80] flex items-center justify-center p-4">
      <div className={`relative w-full max-w-2xl rounded-2xl shadow-2xl overflow-hidden ${
        isDark ? 'bg-gray-800' : 'bg-white'
      } max-h-[90vh] overflow-y-auto`}>
        
        {/* Header */}
        <div className={`px-6 py-4 border-b ${isDark ? 'border-gray-700 bg-gray-900' : 'border-gray-200 bg-gray-50'}`}>
          <div className="flex items-center justify-between">
            <div>
              <h2 className={`text-xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                {lab.name}
              </h2>
              <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                Lab Configuration Details
              </p>
            </div>
            <button 
              onClick={onClose}
              className={`p-2 rounded-lg ${isDark ? 'hover:bg-gray-700' : 'hover:bg-gray-100'}`}
            >
              <X className={`w-5 h-5 ${isDark ? 'text-gray-400' : 'text-gray-600'}`} />
            </button>
          </div>
        </div>

        {/* Content - Scrollable */}
        <div className="p-6 space-y-6">
          {/* Description */}
          {lab.description && (
            <div>
              <h3 className={`text-lg font-semibold mb-3 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                Description
              </h3>
              <p className={`text-sm ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                {lab.description}
              </p>
            </div>
          )}

          {/* Status and Timeline */}
          <div className="grid grid-cols-2 gap-6">
            <div>
              <h4 className={`font-semibold mb-3 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                Status
              </h4>
              <div className="space-y-2">
                <div className={`inline-flex px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(lab.status)}`}>
                  {lab.status?.charAt(0).toUpperCase() + lab.status?.slice(1)}
                </div>
                {lab.session?.startedAt && (
                  <p className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                    Started: {new Date(lab.session.startedAt).toLocaleDateString()}
                  </p>
                )}
                {lab.timeRemaining && (
                  <p className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                    Time Remaining: {lab.timeRemaining} minutes
                  </p>
                )}
              </div>
            </div>
            
            <div>
              <h4 className={`font-semibold mb-3 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                Timeline
              </h4>
              <div className="space-y-2 text-sm">
                <div className={`flex items-center gap-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                  <Calendar className="w-4 h-4" />
                  Created: {new Date(lab.createdAt).toLocaleDateString()}
                </div>
                {lab.totalDuration && (
                  <div className={`flex items-center gap-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                    <Clock className="w-4 h-4" />
                    Duration: {lab.totalDuration} minutes
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Product Testing */}
          <div>
            <h4 className={`font-semibold mb-3 ${isDark ? 'text-white' : 'text-gray-900'}`}>
              Product Tested
            </h4>
            <div className="space-y-3">
              {lab.products?.map((product, index) => (
                <div key={index} className={`flex items-center gap-3 p-3 rounded-lg border ${
                  isDark ? 'border-gray-700 bg-gray-700' : 'border-gray-200 bg-gray-50'
                }`}>
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                    product.vendor === 'CrowdStrike' ? 'bg-red-100' : 
                    product.vendor === 'SentinelOne' ? 'bg-purple-100' : 'bg-cyan-100'
                  }`}>
                    {product.logo ? (
                      <img 
                        src={product.logo} 
                        alt={product.name}
                        className="w-6 h-6 object-contain"
                        onError={(e) => {
                          e.target.style.display = 'none';
                          e.target.nextSibling.style.display = 'block';
                        }}
                      />
                    ) : null}
                    <Shield className={`w-5 h-5 ${
                      product.vendor === 'CrowdStrike' ? 'text-red-500' : 
                      product.vendor === 'SentinelOne' ? 'text-purple-500' : 'text-cyan-500'
                    } ${product.logo ? 'hidden' : ''}`} />
                  </div>
                  <div className="flex-1">
                    <h5 className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                      {product.displayName || product.name}
                    </h5>
                    <p className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                      {product.vendor} • {product.category?.split('(')[0].trim() || 'Security Tool'}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Last Deployment Result */}
          {lab.results && (
            <div>
              <h4 className={`font-semibold mb-3 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                Last Deployment Result
              </h4>
              <div className="grid grid-cols-2 gap-6">
                {/* Results Metrics */}
                <div className="space-y-3">
                  {[
                    { label: 'Detection', value: '90%', color: 'bg-blue-500' },
                    { label: 'Response', value: '85%', color: 'bg-purple-500' }, 
                    { label: 'Accuracy', value: '96%', color: 'bg-orange-500' },
                    { label: 'Coverage', value: '82%', color: 'bg-green-500' }
                  ].map((metric, index) => (
                    <div key={index} className="flex items-center justify-between">
                      <span className={`text-sm ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                        {metric.label}
                      </span>
                      <div className="flex items-center gap-2">
                        <div className={`w-16 h-2 rounded-full ${isDark ? 'bg-gray-700' : 'bg-gray-200'}`}>
                          <div 
                            className={`h-full rounded-full ${metric.color}`}
                            style={{ width: metric.value }}
                          ></div>
                        </div>
                        <span className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                          {metric.value}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>

                <div>
                  <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                    Overall completion: {lab.results.completionPercentage || 88}%
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Selected Scenarios */}
          {lab.scenarios && lab.scenarios.length > 0 && (
            <div>
              <h4 className={`font-semibold mb-3 ${isDark ? 'text-white' : 'text-gray-900'} flex items-center gap-2`}>
                <Target className="w-5 h-5" />
                Selected Scenarios ({lab.scenarios.length})
              </h4>
              <div className="space-y-2">
                {lab.scenarios.map((scenario, index) => (
                  <div key={index} className="flex items-center gap-2">
                    <input 
                      type="radio" 
                      checked={index === 0} 
                      readOnly
                      className="text-cyan-500" 
                    />
                    <span className={`text-sm ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                      {scenario.name || scenario}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Success Criteria */}
          <div>
            <h4 className={`font-semibold mb-3 ${isDark ? 'text-white' : 'text-gray-900'}`}>
              Success Criteria
            </h4>
            <div className="space-y-2">
              {[
                'Endpoint detection speed and accuracy',
                'Validate SIEM alert correlation',
                'Zero false negatives on critical alerts'
              ].map((criteria, index) => (
                <div key={index} className="flex items-center gap-2">
                  <input type="checkbox" defaultChecked className="text-cyan-500 rounded" />
                  <span className={`text-sm ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                    {criteria}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Infrastructure Topology */}
          <div>
            <h4 className={`font-semibold mb-3 ${isDark ? 'text-white' : 'text-gray-900'}`}>
              Infrastructure Topology
            </h4>
            <div className={`p-4 rounded-lg border ${isDark ? 'border-gray-700 bg-gray-700' : 'border-gray-200 bg-gray-50'}`}>
              {/* Mini topology diagram */}
              <div className="relative h-32 bg-gradient-to-br from-blue-50 to-purple-50 rounded-lg p-4 mb-4">
                <div className="absolute top-2 left-2 w-6 h-6 bg-green-400 rounded"></div>
                <div className="absolute top-2 right-2 w-6 h-6 bg-red-400 rounded"></div>
                <div className="absolute bottom-2 left-1/2 transform -translate-x-1/2 w-8 h-8 bg-blue-500 rounded flex items-center justify-center">
                  <Monitor className="w-4 h-4 text-white" />
                </div>
                <div className="absolute top-1/2 left-1/4 transform -translate-y-1/2 w-6 h-6 bg-purple-500 rounded"></div>
                <div className="absolute top-1/2 right-1/4 transform -translate-y-1/2 w-6 h-6 bg-orange-500 rounded"></div>
              </div>
              
              <div className="grid grid-cols-3 gap-4 text-xs">
                <div className={`text-center ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
                  <Cpu className="w-4 h-4 mx-auto mb-1" />
                  <div>4 Network Segments</div>
                </div>
                <div className={`text-center ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
                  <HardDrive className="w-4 h-4 mx-auto mb-1" />
                  <div>2 Security Products</div>
                </div>
                <div className={`text-center ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
                  <Monitor className="w-4 h-4 mx-auto mb-1" />
                  <div>3 Target Systems</div>
                </div>
              </div>
            </div>
            
            <div className="mt-2 text-right">
              <button className={`text-sm font-medium ${isDark ? 'text-cyan-400 hover:text-cyan-300' : 'text-cyan-600 hover:text-cyan-500'}`}>
                🔍 Expand
              </button>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className={`px-6 py-4 border-t ${isDark ? 'border-gray-700 bg-gray-900' : 'border-gray-200 bg-gray-50'}`}>
          <div className="flex justify-end gap-3">
            <button 
              onClick={onClose}
              className={`px-4 py-2 rounded-lg font-medium ${
                isDark ? 'text-gray-300 hover:bg-gray-700' : 'text-gray-700 hover:bg-gray-100'
              }`}
            >
              Close
            </button>
            <button className="px-4 py-2 bg-cyan-500 hover:bg-cyan-600 text-white rounded-lg font-medium">
              ⚙️ Edit Configuration
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LabDetailsDialog;
