import React from 'react';
import { useTheme } from '../../contexts/ThemeContext';
import { X } from 'lucide-react';

const SelectedProductsStack = ({ selectedProducts, onRemove, onSubmit, onReset }) => {
  const { isDark } = useTheme();

  // Export products to CSV
  const handleExportCSV = () => {
    if (selectedProducts.length === 0) return;

    // Define CSV headers
    const headers = [
      'Product Name',
      'Vendor',
      'Category',
      'Description',
      'Cost Tier',
      'Deployment Type',
      'Strengths',
      'Use Cases',
      'Alternatives',
      'Weaknesses',
      'Ideal For',
      'Supported Platforms',
      'Official Website'
    ];

    // Convert products to CSV rows
    const rows = selectedProducts.map(product => [
      product.name || '',
      product.vendor || '',
      product.category || '',
      (product.short_description || '').replace(/"/g, '""'),
      product.cost_tier || '',
      product.deployment_type || '',
      Array.isArray(product.strengths) ? product.strengths.join('; ') : '',
      Array.isArray(product.use_cases) ? product.use_cases.join('; ') : '',
      Array.isArray(product.alternatives) ? product.alternatives.join('; ') : '',
      Array.isArray(product.weaknesses) ? product.weaknesses.join('; ') : '',
      Array.isArray(product.ideal_for) ? product.ideal_for.join('; ') : '',
      Array.isArray(product.supported_platforms) ? product.supported_platforms.join('; ') : '',
      product.official_website || ''
    ]);

    // Build CSV content
    const csvContent = [
      headers.map(h => `"${h}"`).join(','),
      ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
    ].join('\n');

    // Create and download file
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `samurai-products-${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (selectedProducts.length === 0) return null;

  return (
    <div className={`fixed bottom-0 left-0 right-0 z-40 ${
      isDark ? 'bg-gray-900 border-gray-700' : 'bg-white border-gray-200'
    } border-t shadow-lg`}>
      <div className="max-w-7xl mx-auto px-6 py-2">
        {/* Compact Single Row */}
        <div className="flex items-center justify-between gap-4">
          {/* Product Info */}
          <div className="flex items-center gap-3 flex-1 min-w-0">
            {selectedProducts.map((product, index) => (
              <div key={product.product_id || index} className="flex items-center gap-3 flex-1 min-w-0">
                {/* Logo */}
                {product.logo ? (
                  <img 
                    src={product.logo} 
                    alt={product.name}
                    className="w-10 h-10 object-contain rounded-lg flex-shrink-0"
                    onError={(e) => { e.target.style.display = 'none'; }}
                  />
                ) : (
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${
                    isDark ? 'bg-gray-700' : 'bg-gray-200'
                  }`}>
                    <span className="text-cyan-500 text-lg font-bold">
                      {product.name?.charAt(0)}
                    </span>
                  </div>
                )}

                {/* Details */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <h4 className={`font-semibold text-sm truncate ${
                      isDark ? 'text-white' : 'text-gray-900'
                    }`}>
                      {product.name}
                    </h4>
                    {/* AWS Config Badge */}
                    {product.aws_config && (
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium flex-shrink-0 ${
                        product.aws_config.service_type === 'ec2' 
                          ? 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400'
                          : product.aws_config.service_type === 'eks'
                          ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400'
                          : 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400'
                      }`}>
                        {product.aws_config.service_type?.toUpperCase()}
                      </span>
                    )}
                  </div>
                  <p className={`text-xs truncate ${
                    isDark ? 'text-gray-400' : 'text-gray-600'
                  }`}>
                    {product.vendor || product.category}
                  </p>
                </div>

                {/* Remove Button */}
                <button
                  onClick={() => onRemove(product)}
                  className="w-7 h-7 rounded-full bg-red-500 hover:bg-red-600 flex items-center justify-center transition-colors flex-shrink-0"
                >
                  <X className="w-4 h-4 text-white" />
                </button>
              </div>
            ))}
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2 flex-shrink-0">
            {/* Export CSV Button */}
            <button
              onClick={handleExportCSV}
              disabled={selectedProducts.length === 0}
              className={`px-4 py-2 rounded-lg font-semibold transition-all flex items-center gap-2 ${
                isDark 
                  ? 'bg-green-900/30 hover:bg-green-900/50 text-green-400 border border-green-800' 
                  : 'bg-green-50 hover:bg-green-100 text-green-600 border border-green-200'
              } ${selectedProducts.length === 0 ? 'opacity-50 cursor-not-allowed' : ''}`}
              title="Export selected products to CSV"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              <span className="hidden sm:inline">Export</span>
            </button>
            
            {/* Reset Cart Button */}
            {onReset && (
              <button
                onClick={onReset}
                className={`px-4 py-2 rounded-lg font-semibold transition-all flex items-center gap-2 ${
                  isDark 
                    ? 'bg-red-900/30 hover:bg-red-900/50 text-red-400 border border-red-800' 
                    : 'bg-red-50 hover:bg-red-100 text-red-600 border border-red-200'
                }`}
                title="Clear all products from cart"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
                <span className="hidden sm:inline">Reset</span>
              </button>
            )}
            
            {/* Submit Button */}
            <button
              onClick={onSubmit}
              disabled={selectedProducts.length === 0}
              className={`px-5 py-2 rounded-lg font-semibold transition-all flex items-center gap-2 ${
                selectedProducts.length > 0
                  ? 'bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-600 hover:to-blue-700 text-white shadow-lg hover:shadow-xl'
                  : 'bg-gray-300 text-gray-500 cursor-not-allowed'
              }`}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span className="hidden sm:inline">Submit ({selectedProducts.length})</span>
              <span className="sm:hidden">Submit</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SelectedProductsStack;
