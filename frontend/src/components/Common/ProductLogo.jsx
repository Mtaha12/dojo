/**
 * ProductLogo Component
 * Displays product logo with automatic fallback to placeholder
 */

import React, { useState } from 'react';
import { useTheme } from '../../contexts/ThemeContext';
import { getPlaceholderLogo, reportBrokenLogo } from '../../utils/logoFallback';

const ProductLogo = ({ 
  product, 
  size = 'md', 
  className = '',
  showPlaceholder = true 
}) => {
  const { isDark } = useTheme();
  const [hasError, setHasError] = useState(false);
  
  // Size classes
  const sizeClasses = {
    xs: 'w-6 h-6 text-xs',
    sm: 'w-8 h-8 text-sm',
    md: 'w-10 h-10 text-base',
    lg: 'w-12 h-12 text-lg',
    xl: 'w-16 h-16 text-xl',
    '2xl': 'w-20 h-20 text-2xl'
  };
  
  const sizeClass = sizeClasses[size] || sizeClasses.md;
  
  const handleError = () => {
    if (product.logo) {
      reportBrokenLogo(product.name, product.logo);
    }
    setHasError(true);
  };
  
  // Get placeholder info
  const placeholder = getPlaceholderLogo(product.name, isDark);
  
  // If error or no logo, show placeholder
  if (hasError || !product.logo) {
    if (!showPlaceholder) return null;
    
    return (
      <div 
        className={`${sizeClass} rounded-lg bg-gradient-to-br ${placeholder.gradient} flex items-center justify-center text-white font-bold ${className}`}
        title={product.name}
      >
        {placeholder.initial}
      </div>
    );
  }
  
  // Show image with fallback
  return (
    <div className={`${sizeClass} relative ${className}`}>
      <img
        src={product.logo}
        alt={product.name}
        className="w-full h-full object-contain rounded-lg"
        onError={handleError}
        loading="lazy"
      />
    </div>
  );
};

export default ProductLogo;
