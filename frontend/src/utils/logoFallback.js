/**
 * Logo Fallback Utility
 * Provides fallback handling for broken product logos
 */

/**
 * Generate placeholder logo with product initial
 */
export const getPlaceholderLogo = (productName, isDark = false) => {
  if (!productName) return null;
  
  const initial = productName.charAt(0).toUpperCase();
  const colors = [
    { light: 'from-cyan-500 to-blue-600', dark: 'from-cyan-600 to-blue-700' },
    { light: 'from-purple-500 to-pink-600', dark: 'from-purple-600 to-pink-700' },
    { light: 'from-green-500 to-teal-600', dark: 'from-green-600 to-teal-700' },
    { light: 'from-orange-500 to-red-600', dark: 'from-orange-600 to-red-700' },
    { light: 'from-indigo-500 to-purple-600', dark: 'from-indigo-600 to-purple-700' },
  ];
  
  // Use character code to consistently pick same color for same product
  const colorIndex = productName.charCodeAt(0) % colors.length;
  const gradient = isDark ? colors[colorIndex].dark : colors[colorIndex].light;
  
  return {
    type: 'placeholder',
    initial,
    gradient,
    productName
  };
};

/**
 * Handle logo error - replace with placeholder
 */
export const handleLogoError = (event, productName, isDark = false) => {
  const img = event.target;
  const placeholder = getPlaceholderLogo(productName, isDark);
  
  // Hide broken image
  img.style.display = 'none';
  
  // Show or create placeholder div
  const parent = img.parentElement;
  let placeholderDiv = parent.querySelector('.logo-placeholder');
  
  if (!placeholderDiv) {
    placeholderDiv = document.createElement('div');
    placeholderDiv.className = `logo-placeholder w-full h-full rounded-lg bg-gradient-to-br ${placeholder.gradient} flex items-center justify-center text-white font-bold text-2xl`;
    placeholderDiv.textContent = placeholder.initial;
    placeholderDiv.title = productName;
    parent.appendChild(placeholderDiv);
  }
  
  placeholderDiv.style.display = 'flex';
};

/**
 * Check if logo URL is valid
 */
export const isValidLogoUrl = (url) => {
  if (!url) return false;
  
  // Check if it's a valid URL format
  try {
    new URL(url);
    return true;
  } catch {
    // Check if it's a relative path
    if (url.startsWith('/') || url.startsWith('./')) {
      return true;
    }
    return false;
  }
};

/**
 * Get logo sources with fallbacks
 */
export const getLogoSources = (product) => {
  const sources = [];
  
  // Primary logo
  if (product.logo && isValidLogoUrl(product.logo)) {
    sources.push(product.logo);
  }
  
  // Alternative logo fields
  if (product.logoUrl && isValidLogoUrl(product.logoUrl)) {
    sources.push(product.logoUrl);
  }
  
  if (product.image && isValidLogoUrl(product.image)) {
    sources.push(product.image);
  }
  
  // Placeholder as last resort
  sources.push('placeholder');
  
  return sources;
};

/**
 * Track broken logos for reporting
 */
const brokenLogos = new Set();

export const reportBrokenLogo = (productName, logoUrl) => {
  const key = `${productName}::${logoUrl}`;
  brokenLogos.add(key);
  
  // Log for debugging
  console.warn(`🖼️ Broken logo detected: ${productName} - ${logoUrl}`);
  
  // Store in localStorage for later analysis
  try {
    const existing = JSON.parse(localStorage.getItem('brokenLogos') || '[]');
    if (!existing.some(item => item.key === key)) {
      existing.push({
        key,
        productName,
        logoUrl,
        timestamp: new Date().toISOString()
      });
      localStorage.setItem('brokenLogos', JSON.stringify(existing));
    }
  } catch (error) {
    console.error('Failed to store broken logo report:', error);
  }
};

/**
 * Get broken logos report
 */
export const getBrokenLogosReport = () => {
  try {
    return JSON.parse(localStorage.getItem('brokenLogos') || '[]');
  } catch {
    return [];
  }
};

/**
 * Clear broken logos report
 */
export const clearBrokenLogosReport = () => {
  localStorage.removeItem('brokenLogos');
  brokenLogos.clear();
};

export default {
  getPlaceholderLogo,
  handleLogoError,
  isValidLogoUrl,
  getLogoSources,
  reportBrokenLogo,
  getBrokenLogosReport,
  clearBrokenLogosReport
};
