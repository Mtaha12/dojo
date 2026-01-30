import React, { useState } from 'react';
import { useTheme } from '../../contexts/ThemeContext';
import { X, DollarSign, TrendingUp, Zap, BarChart3, Info } from 'lucide-react';

const ProductMetricsDialog = ({ isOpen, onClose, product, metrics }) => {
  const { isDark } = useTheme();

  if (!isOpen || !product) return null;

  // Default metrics if not provided by AI
  const defaultMetrics = {
    totalCostOwnership: { value: 78, breakdown: { initial: 35, maintenance: 25, training: 18 } },
    effectiveness: { value: 85, breakdown: { detectionRate: 35, responseTime: 28, accuracy: 17 } },
    interoperability: { value: 72, breakdown: { detectionRate: 35, responseTime: 28, accuracy: 17 } },
    scalability: { value: 80, breakdown: { detectionRate: 35, responseTime: 28, accuracy: 17 } }
  };

  const displayMetrics = metrics || defaultMetrics;

  const MetricCircle = ({ value, color = "cyan" }) => {
    const circumference = 2 * Math.PI * 45; // radius = 45
    const strokeDasharray = circumference;
    const strokeDashoffset = circumference - (value / 100) * circumference;

    const colors = {
      cyan: { stroke: "#22d3ee", bg: "bg-cyan-500" },
      blue: { stroke: "#3b82f6", bg: "bg-blue-500" },
      purple: { stroke: "#8b5cf6", bg: "bg-purple-500" },
      orange: { stroke: "#f97316", bg: "bg-orange-500" }
    };

    return (
      <div className="relative w-32 h-32">
        <svg className="w-32 h-32 transform -rotate-90" viewBox="0 0 100 100">
          {/* Background circle */}
          <circle
            cx="50"
            cy="50"
            r="45"
            stroke={isDark ? "#374151" : "#e5e7eb"}
            strokeWidth="8"
            fill="none"
          />
          {/* Progress circle */}
          <circle
            cx="50"
            cy="50"
            r="45"
            stroke={colors[color].stroke}
            strokeWidth="8"
            fill="none"
            strokeDasharray={strokeDasharray}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            className="transition-all duration-1000 ease-out"
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>
            {value}<span className="text-sm">/100</span>
          </span>
        </div>
      </div>
    );
  };

  const MetricBreakdown = ({ breakdown, color }) => {
    const colors = {
      cyan: "bg-cyan-500",
      blue: "bg-blue-500", 
      purple: "bg-purple-500",
      orange: "bg-orange-500"
    };

    return (
      <div className="space-y-2">
        {Object.entries(breakdown).map(([key, value], index) => (
          <div key={key} className="flex items-center justify-between text-sm">
            <div className="flex items-center gap-2">
              <div className={`w-3 h-3 rounded-full ${colors[color]}`} />
              <span className={`capitalize ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                {key.replace(/([A-Z])/g, ' $1').trim()}
              </span>
            </div>
            <span className={`font-medium ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
              ({value}%)
            </span>
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-60 z-[70] flex items-center justify-center p-4">
      <div className={`relative w-full max-w-6xl rounded-2xl shadow-2xl overflow-hidden ${
        isDark ? 'bg-gray-800' : 'bg-white'
      }`} style={{ maxHeight: '90vh' }}>
        
        {/* Header */}
        <div className={`px-6 py-4 border-b ${isDark ? 'border-gray-700' : 'border-gray-200'}`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className={`w-16 h-16 rounded-xl flex items-center justify-center ${
                isDark ? 'bg-red-900/30' : 'bg-red-100'
              }`}>
                <img 
                  src={product.logo} 
                  alt={product.name}
                  className="w-10 h-10 object-contain"
                  onError={(e) => { 
                    e.target.style.display = 'none'; 
                    e.target.nextElementSibling.style.display = 'flex';
                  }}
                />
                <div className="w-10 h-10 bg-red-500 rounded-lg flex items-center justify-center text-white font-bold" style={{display: 'none'}}>
                  {product.name?.charAt(0)}
                </div>
              </div>
              <div>
                <h2 className={`text-xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                  {product.displayName || product.name}
                </h2>
                <div className="flex items-center gap-2 mt-1">
                  <span className="px-2 py-1 bg-blue-100 text-blue-800 text-xs font-medium rounded">
                    Based on industry data
                  </span>
                  <span className="px-2 py-1 bg-yellow-100 text-yellow-800 text-xs font-medium rounded">
                    Seamless Integration
                  </span>
                  <span className="px-2 py-1 bg-green-100 text-green-800 text-xs font-medium rounded">
                    Auto - Remediation
                  </span>
                </div>
                <p className={`text-sm mt-2 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                  {product.vendor} • {product.category || 'Endpoint Detection'} • Pre-lab Estimate
                </p>
              </div>
            </div>
            <button 
              onClick={onClose}
              className={`p-2 rounded-lg hover:bg-gray-100 ${isDark ? 'hover:bg-gray-700' : ''}`}
            >
              <X className={`w-5 h-5 ${isDark ? 'text-gray-400' : 'text-gray-600'}`} />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="p-6">
          {/* Expected Performance Metrics Header */}
          <div className="flex items-center gap-2 mb-6">
            <BarChart3 className="w-6 h-6 text-cyan-500" />
            <h3 className={`text-lg font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
              Expected Performance Metrics
            </h3>
            <Zap className="w-4 h-4 text-cyan-500" />
          </div>

          {/* Metrics Grid */}
          <div className="grid grid-cols-4 gap-8 mb-8">
            {/* Total Cost of Ownership */}
            <div className="text-center">
              <div className="flex items-center justify-center gap-2 mb-3">
                <DollarSign className="w-5 h-5 text-cyan-500" />
                <h4 className={`font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                  Total Cost of Ownership
                </h4>
              </div>
              <p className={`text-xs mb-4 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                Annual investment breakdown
              </p>
              <div className="flex justify-center mb-4">
                <MetricCircle value={displayMetrics.totalCostOwnership.value} color="cyan" />
              </div>
              <MetricBreakdown 
                breakdown={displayMetrics.totalCostOwnership.breakdown} 
                color="cyan" 
              />
            </div>

            {/* Effectiveness */}
            <div className="text-center">
              <div className="flex items-center justify-center gap-2 mb-3">
                <TrendingUp className="w-5 h-5 text-blue-500" />
                <h4 className={`font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                  Effectiveness
                </h4>
              </div>
              <p className={`text-xs mb-4 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                Detection & response metrics
              </p>
              <div className="flex justify-center mb-4">
                <MetricCircle value={displayMetrics.effectiveness.value} color="blue" />
              </div>
              <MetricBreakdown 
                breakdown={displayMetrics.effectiveness.breakdown} 
                color="blue" 
              />
            </div>

            {/* Interoperability */}
            <div className="text-center">
              <div className="flex items-center justify-center gap-2 mb-3">
                <Zap className="w-5 h-5 text-purple-500" />
                <h4 className={`font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                  Interoperability
                </h4>
              </div>
              <p className={`text-xs mb-4 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                Integration capabilities
              </p>
              <div className="flex justify-center mb-4">
                <MetricCircle value={displayMetrics.interoperability.value} color="purple" />
              </div>
              <MetricBreakdown 
                breakdown={displayMetrics.interoperability.breakdown} 
                color="purple" 
              />
            </div>

            {/* Scalability */}
            <div className="text-center">
              <div className="flex items-center justify-center gap-2 mb-3">
                <BarChart3 className="w-5 h-5 text-orange-500" />
                <h4 className={`font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                  Scalability
                </h4>
              </div>
              <p className={`text-xs mb-4 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                Growth & performance
              </p>
              <div className="flex justify-center mb-4">
                <MetricCircle value={displayMetrics.scalability.value} color="orange" />
              </div>
              <MetricBreakdown 
                breakdown={displayMetrics.scalability.breakdown} 
                color="orange" 
              />
            </div>
          </div>

          {/* Info Banner */}
          <div className={`p-4 rounded-xl border ${
            isDark ? 'border-cyan-700/50 bg-cyan-900/20' : 'border-cyan-300 bg-cyan-50'
          }`}>
            <div className="flex items-start gap-3">
              <Info className={`w-5 h-5 flex-shrink-0 mt-0.5 ${
                isDark ? 'text-cyan-400' : 'text-cyan-600'
              }`} />
              <div className="text-sm">
                <p className={`${isDark ? 'text-cyan-300' : 'text-cyan-800'}`}>
                  These metrics represent expected performance based on industry benchmarks and vendor specifications. 
                  Actual results will be measured during lab execution and compared in the Analytics section.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProductMetricsDialog;
