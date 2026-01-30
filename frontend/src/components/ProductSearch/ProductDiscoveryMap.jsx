import React, { useEffect, useState } from 'react';
import { useTheme } from '../../contexts/ThemeContext';
import { showSuccess, showError } from '../../utils/toast';
import api from '../../utils/api';

const ProductDiscoveryMap = ({ userProfile, onProductSelect, selectedProducts = [] }) => {
  const { isDark } = useTheme();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [selectedSubcategory, setSelectedSubcategory] = useState(null);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [categoryData, setCategoryData] = useState({});
  const [categoryIndex, setCategoryIndex] = useState(0);
  const [scrollRef, setScrollRef] = useState(null);

  // Scroll handlers for mindmap navigation
  const scrollMindmapUp = () => {
    if (scrollRef) {
      scrollRef.scrollBy({ left: -800, behavior: 'smooth' });
    }
  };

  const scrollMindmapDown = () => {
    if (scrollRef) {
      scrollRef.scrollBy({ left: 800, behavior: 'smooth' });
    }
  };

  // Fetch products and organize by category
  const fetchProducts = async () => {
    setIsLoading(true);
    setError(null);
    
    try {
      const response = await api.post('/products/search', {
        query: '',
        limit: 100
      });

      if (response.data.status === 'success' && response.data.data?.products) {
        const allProducts = response.data.data.products.filter(p => p.name && p.category);
        
        // Organize by category and subcategory
        const organized = {};
        const uniqueCategories = new Set();
        
        // Client's exact 14-category hierarchy with precise subcategory names
        const categoryHierarchy = {
          'Identity & Access Management (IAM)': {
            'Human Identities': ['Identity and Access Management'],
            'Machine & Workload Identities': ['Container Security', 'Kubernetes Security'],
            'Authentication & MFA': ['Multi-Factor Authentication'],
            'Access Governance & Lifecycle Automation': ['Identity Governance'],
            'Privileged Access Management (PAM)': ['Privileged Access Management']
          },
          'Endpoint Security': {
            'Endpoint Protection Platforms (EPP)': ['Antivirus', 'Malware Identification'],
            'Endpoint Detection & Response (EDR)': ['SIEM & Endpoint Security', 'Host-based Intrusion Detection System (HIDS)'],
            'Mobile Endpoint Security': ['Mobile Security'],
            'Endpoint Privilege Management': ['Endpoint Protection'],
            'Endpoint Configuration & Hardening': ['Configuration Management']
          },
          'Network Security': {
            'Firewalls & NGFW': ['Next-Generation Firewall', 'Firewall & Router', 'Web Application Firewall (WAF)'],
            'Network Detection & Response (NDR)': ['Network Security Monitoring', 'Intrusion Detection System (IDS/IPS)', 'SIEM & Network Security Monitoring', 'AI-Driven Network Security & WiFi Management'],
            'Network Access Control (NAC)': ['Network Access Control'],
            'Secure Remote Access (VPN / ZTNA)': ['VPN'],
            'Network Segmentation & Microsegmentation': ['Intrusion Prevention']
          },
          'Cloud Security': {
            'Cloud Security Posture Management (CSPM)': ['Cloud Security'],
            'Cloud Workload Protection (CWPP)': ['Container Security', 'Container Vulnerability Scanner'],
            'Cloud Infrastructure Entitlement Management (CIEM)': ['Cloud Access Management'],
            'Cloud Network Security': ['Cloud Firewall'],
            'Cloud Detection & Response (CDR)': ['Cloud SIEM']
          },
          'Application Security': {
            'Static Application Security Testing (SAST)': ['Static Code Analysis'],
            'Dynamic Application Security Testing (DAST)': ['Web Application Security'],
            'Software Composition Analysis (SCA)': ['Open Source Security'],
            'Application Runtime Protection (RASP)': ['Runtime Application Security'],
            'API Security': ['API Security']
          },
          'Data Security': {
            'Data Loss Prevention (DLP)': ['Data Loss Prevention'],
            'Data Discovery & Classification': ['Data Discovery'],
            'Database Security': ['Database Security'],
            'Encryption & Key Management': ['Encryption'],
            'Data Security Posture Management (DSPM)': ['Data Governance']
          },
          'Email & Collaboration Security': {
            'Email Threat Protection': ['Email Security'],
            'Phishing & Social Engineering Defense': ['Phishing Protection'],
            'Collaboration Platform Security': ['Collaboration Security'],
            'Business Email Compromise (BEC) Protection': ['Email Security'],
            'Email Monitoring & Analysis': ['Email Security']
          },
          'Security Operations (SecOps)': {
            'Security Information & Event Management (SIEM)': ['SIEM & Log Management'],
            'Security Orchestration, Automation & Response (SOAR)': ['Security Orchestration'],
            'Extended Detection & Response (XDR)': ['Extended Detection and Response (XDR)'],
            'Threat Intelligence Platforms': ['Threat Intelligence Platform'],
            'Security Analytics & Detection Engineering': ['Security Analytics']
          },
          'Threat & Vulnerability Management': {
            'Vulnerability Scanning': ['Vulnerability Scanner', 'Web Server Scanner', 'Network Scanner', 'Container Vulnerability Scanner'],
            'Patch & Remediation Management': ['Patch Management'],
            'Exposure Management': ['Attack Surface Management'],
            'Attack Surface Management': ['External Attack Surface Management'],
            'Continuous Security Validation': ['Penetration Testing', 'Penetration Testing Distribution']
          },
          'Infrastructure & Platform Security': {
            'Server & OS Security': ['Server Security'],
            'Container & Kubernetes Security': ['Container Security', 'Kubernetes Security'],
            'Configuration & Posture Management': ['Configuration Management'],
            'Firmware & Hardware Root of Trust': ['Hardware Security'],
            'Infrastructure Integrity Monitoring': ['Infrastructure Monitoring']
          },
          'DevSecOps & Software Supply Chain Security': {
            'CI/CD Pipeline Security': ['CI/CD Security'],
            'Secrets Management': ['Secrets Management'],
            'Artifact & Build Integrity': ['Build Security'],
            'Dependency & Supply Chain Risk': ['Supply Chain Security'],
            'Infrastructure as Code (IaC) Security': ['IaC Security']
          },
          'Incident Response, Recovery & Forensics': {
            'Incident Response Platforms': ['Incident Response Platform'],
            'Digital Forensics & Investigation': ['Digital Forensics and Incident Response (DFIR)'],
            'Breach Impact & Exposure Analysis': ['Breach Analysis'],
            'Backup Security & Recovery': ['Backup Security'],
            'Ransomware Detection & Recovery': ['Ransomware Protection']
          },
          'Fraud, Abuse & Automated Threat Defense': {
            'Account Takeover Protection': ['Account Protection'],
            'Bot Management': ['Bot Management'],
            'Fraud Detection & Behavioral Analytics': ['Fraud Detection'],
            'Deception Technologies': ['Deception Technology'],
            'Brand & Domain Abuse Protection': ['Brand Protection']
          },
          'Secure Access Service Edge (SASE / SSE)': {
            'Zero Trust Network Access (ZTNA)': ['Zero Trust Network Access'],
            'Secure Web Gateway (SWG)': ['Secure Web Gateway'],
            'Cloud Access Security Broker (CASB)': ['Cloud Access Security Broker'],
            'Firewall-as-a-Service (FWaaS)': ['Firewall-as-a-Service'],
            'Data Protection as a Service': ['Data Protection Service']
          }
        };
        
        // Create mapping from product categories to hierarchy
        const categoryToHierarchy = {};
        Object.entries(categoryHierarchy).forEach(([mainCat, subCats]) => {
          Object.entries(subCats).forEach(([subCat, productCats]) => {
            productCats.forEach(productCat => {
              categoryToHierarchy[productCat] = {
                mainCategory: mainCat,
                subCategory: subCat
              };
            });
          });
        });
        
        // Client's exact product name mapping (Neo4j name → Client display name)
        const productNameMapping = {
          // Identity & Access Management (IAM)
          'Okta': 'Okta Workforce Identity Cloud',
          'Microsoft Entra ID': 'Microsoft Entra ID (Azure AD)',
          'Ping Identity': 'Ping Identity PingOne Workforce',
          'HashiCorp Vault': 'HashiCorp Vault',
          'CyberArk': 'CyberArk Workload Identity Manager',
          'AWS IAM': 'AWS IAM Roles Anywhere',
          
          // Endpoint Security
          'Microsoft Defender': 'Microsoft Defender for Endpoint',
          'Trend Micro': 'Trend Micro Apex One',
          'Sophos': 'Sophos Intercept X',
          'CrowdStrike': 'CrowdStrike Falcon Insight',
          'SentinelOne': 'SentinelOne Singularity EDR',
          'VMware Carbon Black': 'VMware Carbon Black EDR',
          
          // Network Security
          'Palo Alto': 'Palo Alto Networks NGFW',
          'Fortinet': 'Fortinet FortiGate',
          'Check Point': 'Check Point Quantum Security Gateway',
          'ExtraHop': 'ExtraHop Reveal(x)',
          'Darktrace': 'Darktrace Network Detection & Response',
          'Vectra': 'Vectra AI Detect',
          
          // Cloud Security
          'Wiz': 'Wiz Cloud Security Platform',
          'Prisma Cloud': 'Palo Alto Prisma Cloud',
          'Microsoft Defender for Cloud': 'Microsoft Defender for Cloud',
          'Aqua Security': 'Aqua Security Aqua Platform',
          
          // Security Operations
          'Splunk': 'Splunk Enterprise Security',
          'Microsoft Sentinel': 'Microsoft Sentinel',
          'IBM QRadar': 'IBM QRadar',
          'Cortex XSOAR': 'Palo Alto Cortex XSOAR',
          
          // Threat & Vulnerability Management
          'Tenable': 'Tenable Nessus',
          'Qualys': 'Qualys VMDR',
          'Rapid7': 'Rapid7 InsightVM',
          'Nessus': 'Tenable Nessus',
          
          // Add more mappings as needed based on actual Neo4j product names
        };
        
        // Function to get display name for product
        const getProductDisplayName = (product) => {
          // First try exact name mapping
          if (productNameMapping[product.name]) {
            return productNameMapping[product.name];
          }
          
          // Try partial matching for common vendors
          const name = product.name.toLowerCase();
          for (const [neoName, clientName] of Object.entries(productNameMapping)) {
            if (name.includes(neoName.toLowerCase()) || neoName.toLowerCase().includes(name)) {
              return clientName;
            }
          }
          
          // Fallback to original name with proper formatting
          return product.name;
        };
        
        // Organize products using the new hierarchy
        allProducts.forEach(product => {
          const productCategory = product.category || 'Other';
          const hierarchy = categoryToHierarchy[productCategory];
          
          if (hierarchy) {
            const { mainCategory, subCategory } = hierarchy;
            
            uniqueCategories.add(mainCategory);
            
            if (!organized[mainCategory]) {
              organized[mainCategory] = {};
            }
            if (!organized[mainCategory][subCategory]) {
              organized[mainCategory][subCategory] = [];
            }
            // Add display name to product
            const productWithDisplayName = {
              ...product,
              displayName: getProductDisplayName(product)
            };
            organized[mainCategory][subCategory].push(productWithDisplayName);
          } else {
            // Fallback for unmapped products
            const fallbackCategory = 'Other Security Tools';
            const fallbackSubCategory = product.vendor || 'Miscellaneous';
            
            uniqueCategories.add(fallbackCategory);
            
            if (!organized[fallbackCategory]) {
              organized[fallbackCategory] = {};
            }
            if (!organized[fallbackCategory][fallbackSubCategory]) {
              organized[fallbackCategory][fallbackSubCategory] = [];
            }
            // Add display name to product
            const productWithDisplayName = {
              ...product,
              displayName: getProductDisplayName(product)
            };
            organized[fallbackCategory][fallbackSubCategory].push(productWithDisplayName);
            // console.log('⚠️ Unmapped product:', product.name, 'Category:', product.category);
          }
        });
        
        // Limit to top 3 products per subcategory as requested by client
        Object.keys(organized).forEach(mainCat => {
          Object.keys(organized[mainCat]).forEach(subCat => {
            organized[mainCat][subCat] = organized[mainCat][subCat].slice(0, 3);
          });
        });
        
        // Debug: Check actual product categories from database
        const actualCategories = [...new Set(allProducts.map(p => p.category))];
        const mappedProducts = allProducts.filter(p => categoryToHierarchy[p.category]);
        const unmappedProducts = allProducts.filter(p => !categoryToHierarchy[p.category]);
        
        console.log('📊 Organized data:', organized);
        console.log('📂 Final Categories (' + Array.from(uniqueCategories).length + '):', Array.from(uniqueCategories));
        console.log('📦 Total products:', allProducts.length);
        console.log('🎯 Actual product categories from Neo4j (' + actualCategories.length + '):', actualCategories);
        console.log('✅ Mapped products:', mappedProducts.length, '/', allProducts.length);
        console.log('❌ Unmapped products:', unmappedProducts.length);
        if (unmappedProducts.length > 0) {
          console.log('🔍 Unmapped product categories:', [...new Set(unmappedProducts.map(p => p.category))]);
          console.log('📋 Sample unmapped products:', unmappedProducts.slice(0, 5).map(p => ({name: p.name, category: p.category})));
        }
        console.log('🎯 Client expects 14 categories, we have:', Array.from(uniqueCategories).length);
        
        setProducts(allProducts);
        setCategoryData(organized);
        const categoriesArray = Array.from(uniqueCategories);
        setCategories(categoriesArray);
        
        // Auto-select first category with first subcategory and first product
        if (categoriesArray.length > 0) {
          // Select the centered one (index 1) if available, otherwise first one
          const categoryToSelect = categoriesArray.length >= 2 ? categoriesArray[1] : categoriesArray[0];
          setCategoryIndex(0); // Start showing from first category
          
          // Use handleCategoryClick to auto-select subcategory and product
          setTimeout(() => {
            handleCategoryClick(categoryToSelect);
          }, 100);
        }
        
        showSuccess(`Loaded ${allProducts.length} products in ${uniqueCategories.size} categories`);
      }
    } catch (error) {
      console.error('❌ Error fetching products:', error);
      setError('Failed to load products');
      showError('Failed to load products');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  // Handlers
  const handleCategoryClick = (category) => {
    setSelectedCategory(category);
    
    // Auto-select first subcategory and first product
    const subcategories = categoryData[category] ? Object.keys(categoryData[category]) : [];
    if (subcategories.length > 0) {
      const firstSubcategory = subcategories[0];
      setSelectedSubcategory(firstSubcategory);
      
      // Auto-select first product in first subcategory
      const productsInSubcat = categoryData[category][firstSubcategory];
      if (productsInSubcat && productsInSubcat.length > 0) {
        setSelectedProduct(productsInSubcat[0]);
      } else {
        setSelectedProduct(null);
      }
    } else {
      setSelectedSubcategory(null);
      setSelectedProduct(null);
    }
    
    // Auto-center the clicked category
    const categoryGlobalIndex = categories.indexOf(category);
    if (categoryGlobalIndex !== -1) {
      // Try to position clicked category in the middle (index 1 of visible 3)
      let newIndex = categoryGlobalIndex - 1;
      // Ensure we don't go below 0
      newIndex = Math.max(0, newIndex);
      // Ensure we don't exceed the limit (should show at least 3 or remaining)
      newIndex = Math.min(newIndex, Math.max(0, categories.length - 3));
      setCategoryIndex(newIndex);
    }
  };
  
  const scrollCategoryUp = () => {
    if (categoryIndex > 0) {
      const newIndex = categoryIndex - 1;
      setCategoryIndex(newIndex);
      // Auto-select the centered category (middle position = index 1)
      // For 3+ categories: centered is at [newIndex + 1]
      // For <3 categories: centered is at [newIndex] or [0]
      const centeredCategory = categories.length >= 3 
        ? categories[newIndex + 1] 
        : categories[Math.min(newIndex, categories.length - 1)];
      if (centeredCategory) {
        handleCategoryClick(centeredCategory);
      }
    }
  };
  
  const scrollCategoryDown = () => {
    if (categoryIndex < categories.length - 1) {
      const newIndex = categoryIndex + 1;
      setCategoryIndex(newIndex);
      // Auto-select the centered category (middle position = index 1)
      // For 3+ categories: centered is at [newIndex + 1]
      // For <3 categories: centered is at [newIndex] or last index
      const centeredCategory = categories.length >= 3
        ? categories[newIndex + 1]
        : categories[Math.min(newIndex, categories.length - 1)];
      if (centeredCategory) {
        handleCategoryClick(centeredCategory);
      }
    }
  };

  const handleSubcategoryClick = (subcategory) => {
    setSelectedSubcategory(subcategory);
    
    // Auto-select first product in the subcategory
    const productsInSubcat = categoryData[selectedCategory]?.[subcategory];
    if (productsInSubcat && productsInSubcat.length > 0) {
      setSelectedProduct(productsInSubcat[0]);
    } else {
      setSelectedProduct(null);
    }
  };

  const handleProductClick = (product) => {
    setSelectedProduct(product);
  };

  const handleAddToCart = (product) => {
    if (onProductSelect) {
      onProductSelect(product);
    }
  };

  const isInCart = (product) => {
    return selectedProducts.some(p => 
      (p.product_id && p.product_id === product.product_id) ||
      (p.id && p.id === product.id) ||
      p.name === product.name
    );
  };

  // Get subcategories for selected category
  const getSubcategories = () => {
    if (!selectedCategory || !categoryData[selectedCategory]) return [];
    return Object.keys(categoryData[selectedCategory]);
  };

  // Get products for selected subcategory
  const getProducts = () => {
    if (!selectedCategory || !selectedSubcategory || !categoryData[selectedCategory]?.[selectedSubcategory]) return [];
    return categoryData[selectedCategory][selectedSubcategory];
  };

  return (
    <div className="space-y-4">
      {/* Custom Scrollbar Styles & Enhanced Animations */}
      <style>{`
        .mind-map-scroll {
          scrollbar-width: thin;
          scrollbar-color: rgba(34, 211, 238, 0.7) rgba(15, 23, 42, 0.5);
        }
        
        .mind-map-scroll::-webkit-scrollbar {
          width: 6px;
          height: 8px;
        }
        .mind-map-scroll::-webkit-scrollbar-track {
          background: rgba(15, 23, 42, 0.6);
          border-radius: 8px;
          margin: 8px;
          border: 1px solid rgba(34, 211, 238, 0.2);
        }
        .mind-map-scroll::-webkit-scrollbar-thumb {
          background: linear-gradient(180deg, rgba(34, 211, 238, 0.8), rgba(139, 92, 246, 0.8));
          border-radius: 8px;
          border: 1px solid rgba(34, 211, 238, 0.4);
          box-shadow: 0 0 10px rgba(34, 211, 238, 0.4);
        }
        .mind-map-scroll::-webkit-scrollbar-thumb:hover {
          background: linear-gradient(180deg, rgba(34, 211, 238, 1), rgba(139, 92, 246, 1));
          box-shadow: 0 0 15px rgba(34, 211, 238, 0.7), 0 0 25px rgba(34, 211, 238, 0.4);
        }
        .mind-map-scroll::-webkit-scrollbar-corner {
          background: rgba(15, 23, 42, 0.3);
        }
        
        @keyframes floatingParticles {
          0%, 100% { transform: translateY(0) rotate(0deg); opacity: 0.3; }
          50% { transform: translateY(-20px) rotate(180deg); opacity: 0.6; }
        }
        
        @keyframes ripple {
          0% { transform: scale(1); opacity: 0.4; }
          100% { transform: scale(2.5); opacity: 0; }
        }
        
        @keyframes float {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-8px); }
        }
        
        @keyframes slideUp {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
        
        @keyframes slideRight {
          from { opacity: 0; transform: translateX(-30px) scale(0.95); }
          to { opacity: 1; transform: translateX(0) scale(1); }
        }
        
        @keyframes slideLeft {
          from { opacity: 0; transform: translateX(30px) scale(0.95); }
          to { opacity: 1; transform: translateX(0) scale(1); }
        }
        
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        
        @keyframes pulseGlow {
          0%, 100% { box-shadow: 0 0 15px rgba(34, 211, 238, 0.3), 0 0 30px rgba(34, 211, 238, 0.1); }
          50% { box-shadow: 0 0 25px rgba(34, 211, 238, 0.5), 0 0 50px rgba(34, 211, 238, 0.2); }
        }
        
        @keyframes shimmer {
          0% { background-position: -200% 0; }
          100% { background-position: 200% 0; }
        }
        
        @keyframes borderGlow {
          0%, 100% { border-color: rgba(34, 211, 238, 0.3); }
          50% { border-color: rgba(34, 211, 238, 0.7); }
        }
        
        @keyframes gradientFlow {
          0% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
          100% { background-position: 0% 50%; }
        }
        
        @keyframes dash {
          to { stroke-dashoffset: -20; }
        }
        
        @keyframes mindmapZoom {
          0%, 100% { transform: scale(1); opacity: 0.8; }
          50% { transform: scale(1.01); opacity: 0.85; }
        }
        
        @keyframes mindmapPulse {
          0%, 100% { filter: brightness(1.4) contrast(1.3) saturate(1.2) drop-shadow(0 0 40px rgba(6, 182, 212, 0.3)); }
          50% { filter: brightness(1.45) contrast(1.35) saturate(1.25) drop-shadow(0 0 50px rgba(6, 182, 212, 0.4)); }
        }
        
        @keyframes shimmerGlow {
          0% { box-shadow: 0 0 20px rgba(34, 211, 238, 0.2); }
          50% { box-shadow: 0 0 40px rgba(34, 211, 238, 0.4), 0 0 60px rgba(139, 92, 246, 0.3); }
          100% { box-shadow: 0 0 20px rgba(34, 211, 238, 0.2); }
        }
        
        .mindmap-bg {
          animation: mindmapZoom 12s ease-in-out infinite, mindmapPulse 8s ease-in-out infinite;
          transition: all 0.5s ease;
        }
        
        .animate-slide-up {
          animation: slideUp 0.5s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
        
        .animate-slide-right {
          animation: slideRight 0.5s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
        
        .animate-slide-left {
          animation: slideLeft 0.5s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
        
        .animate-fade-in {
          animation: fadeIn 0.4s ease-out forwards;
        }
        
        .animate-float {
          animation: float 3s ease-in-out infinite;
        }
        
        .animate-pulse-glow {
          animation: pulseGlow 2.5s ease-in-out infinite;
        }
        
        .animate-border-glow {
          animation: borderGlow 2s ease-in-out infinite;
        }
        
        .gradient-flow {
          background-size: 300% 300%;
          animation: gradientFlow 8s ease infinite;
        }
        
        .glass-card {
          background: rgba(15, 23, 42, 0.85);
          backdrop-filter: blur(16px);
          border: 1px solid rgba(255, 255, 255, 0.12);
          box-shadow: 0 4px 16px rgba(0, 0, 0, 0.3);
        }
        
        .glass-card-active {
          background: linear-gradient(135deg, rgba(34, 211, 238, 0.25), rgba(139, 92, 246, 0.25));
          backdrop-filter: blur(16px);
          border: 2px solid rgba(34, 211, 238, 0.5);
          box-shadow: 0 8px 24px rgba(34, 211, 238, 0.3);
        }
        
        .hexagon-shape {
          clip-path: polygon(50% 0%, 100% 25%, 100% 75%, 50% 100%, 0% 75%, 0% 25%);
        }
        
        .connection-line {
          stroke-dasharray: 8 4;
          animation: dash 1s linear infinite;
        }
      `}</style>
      
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className={`text-xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>
            Product Discovery Mind Map
          </h3>
          <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
            Interactive product discovery - Categories → Subcategories → Products
          </p>
        </div>
      </div>

      {/* Mind Map Container */}
      <div className="bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 gradient-flow rounded-3xl p-4 lg:p-8 min-h-[600px] lg:min-h-[750px] relative overflow-hidden shadow-[0_20px_60px_-15px_rgba(0,0,0,0.5)] border border-slate-700/50 animate-border-glow">
        
        {/* Custom Left Scroll Indicator Overlay */}
        <div className="absolute left-4 top-1/2 -translate-y-1/2 z-50 pointer-events-none">
          <div className="w-2 h-32 bg-gradient-to-b from-cyan-500/40 via-cyan-500/60 to-cyan-500/40 rounded-full blur-sm animate-pulse" style={{ animationDuration: '3s' }}></div>
          <div className="absolute inset-0 w-2 h-32 bg-gradient-to-b from-cyan-400/30 via-violet-500/30 to-cyan-400/30 rounded-full animate-pulse" style={{ animationDuration: '4s', animationDelay: '0.5s' }}></div>
        </div>
        
        {/* Beautiful Up/Down Navigation Arrows - Positioned 17% from scroll bar */}
        <div className="absolute left-[17%] top-0 bottom-0 z-50 flex flex-col justify-center items-center gap-3 pointer-events-none">
          {/* Up Arrow Button */}
          <button
            onClick={scrollMindmapUp}
            className="pointer-events-auto group relative w-8 h-8 lg:w-9 lg:h-9 rounded-lg bg-gradient-to-br from-cyan-500/30 to-blue-600/30 backdrop-blur-lg border-2 border-cyan-400/40 hover:border-cyan-300/70 transition-all duration-300 hover:scale-110 hover:shadow-xl hover:shadow-cyan-500/50 active:scale-95 flex items-center justify-center"
          >
            {/* Glow effect */}
            <div className="absolute inset-0 rounded-lg bg-gradient-to-br from-cyan-400/20 to-violet-500/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300 blur-md"></div>
            
            {/* Arrow Icon */}
            <svg className="w-4 h-4 lg:w-5 lg:h-5 text-cyan-300 group-hover:text-cyan-100 transition-colors duration-300 relative z-10" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 15l7-7 7 7" />
            </svg>
            
            {/* Ripple effect on hover */}
            <div className="absolute inset-0 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity duration-300">
              <div className="absolute inset-0 rounded-xl border-2 border-cyan-400/50 animate-ping" style={{ animationDuration: '2s' }}></div>
            </div>
          </button>
          
          {/* Decorative Separator Line */}
          <div className="flex flex-col items-center gap-1 my-1">
            <div className="w-0.5 h-4 bg-gradient-to-b from-cyan-400/60 to-transparent rounded-full"></div>
            <div className="w-1.5 h-1.5 rounded-full bg-cyan-400/60 shadow-lg shadow-cyan-500/50 animate-pulse" style={{ animationDuration: '2s' }}></div>
            <div className="w-0.5 h-4 bg-gradient-to-b from-transparent to-cyan-400/60 rounded-full"></div>
          </div>
          
          {/* Down Arrow Button */}
          <button
            onClick={scrollMindmapDown}
            className="pointer-events-auto group relative w-8 h-8 lg:w-9 lg:h-9 rounded-lg bg-gradient-to-br from-cyan-500/30 to-blue-600/30 backdrop-blur-lg border-2 border-cyan-400/40 hover:border-cyan-300/70 transition-all duration-300 hover:scale-110 hover:shadow-xl hover:shadow-cyan-500/50 active:scale-95 flex items-center justify-center"
          >
            {/* Glow effect */}
            <div className="absolute inset-0 rounded-lg bg-gradient-to-br from-cyan-400/20 to-violet-500/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300 blur-md"></div>
            
            {/* Arrow Icon */}
            <svg className="w-4 h-4 lg:w-5 lg:h-5 text-cyan-300 group-hover:text-cyan-100 transition-colors duration-300 relative z-10" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M19 9l-7 7-7-7" />
            </svg>
            
            {/* Ripple effect on hover */}
            <div className="absolute inset-0 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity duration-300">
              <div className="absolute inset-0 rounded-xl border-2 border-cyan-400/50 animate-ping" style={{ animationDuration: '2s' }}></div>
            </div>
          </button>
        </div>
        
        {/* Floating Add to Cart Button - Top Right Corner */}
        {selectedProduct && (
          <div className="absolute top-6 right-6 z-[100] animate-slide-left">
            <button
              onClick={() => handleAddToCart(selectedProduct)}
              disabled={isInCart(selectedProduct)}
              className={`group relative px-5 py-3 lg:px-6 lg:py-3.5 rounded-xl font-bold text-sm lg:text-base transition-all duration-300 flex items-center gap-2.5 shadow-2xl ${
                isInCart(selectedProduct)
                  ? 'bg-gradient-to-r from-emerald-500/95 to-emerald-600/95 text-white border-2 border-emerald-400/80 cursor-default backdrop-blur-xl shadow-emerald-500/50'
                  : 'bg-gradient-to-r from-cyan-500 via-blue-500 to-blue-600 hover:from-cyan-400 hover:via-blue-400 hover:to-blue-500 text-white border-2 border-cyan-300/60 hover:border-cyan-200/80 hover:scale-105 active:scale-95 backdrop-blur-xl shadow-cyan-500/60 hover:shadow-cyan-400/80'
              }`}
            >
              {/* Glow effect */}
              {!isInCart(selectedProduct) && (
                <div className="absolute inset-0 rounded-xl bg-gradient-to-r from-cyan-300/40 to-blue-400/40 opacity-0 group-hover:opacity-100 transition-opacity duration-300 blur-xl"></div>
              )}
              
              {/* Icon */}
              {isInCart(selectedProduct) ? (
                <svg className="w-5 h-5 lg:w-6 lg:h-6 relative z-10" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                </svg>
              ) : (
                <svg className="w-5 h-5 lg:w-6 lg:h-6 relative z-10" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
              )}
              
              {/* Text */}
              <span className="relative z-10 font-bold tracking-wide">
                {isInCart(selectedProduct) ? '✓ Added to Cart' : '+ Add to Cart'}
              </span>
              
              {/* Ripple effect on hover */}
              {!isInCart(selectedProduct) && (
                <div className="absolute inset-0 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                  <div className="absolute inset-0 rounded-xl border-2 border-cyan-300/60 animate-ping" style={{ animationDuration: '2s' }}></div>
                </div>
              )}
            </button>
            
            {/* Product name badge below button - More visible */}
            <div className="mt-2.5 bg-slate-800/95 backdrop-blur-xl border-2 border-cyan-400/50 rounded-lg px-4 py-2 shadow-xl shadow-cyan-500/30">
              <p className="text-cyan-200 text-sm font-semibold text-center line-clamp-1">
                {selectedProduct.displayName || selectedProduct.name}
              </p>
            </div>
          </div>
        )}
        
        {/* Scrollable Mind Map Gallery Background */}
        <div 
          ref={setScrollRef}
          className="absolute inset-0 z-0 overflow-x-auto overflow-y-hidden mind-map-scroll"
        >
          <div className="flex items-center justify-center min-w-full h-full">
            {/* Mind Map Image - Complete View with Enhanced Beautification */}
            <div 
              className="relative flex-shrink-0 w-full h-full mindmap-bg"
              style={{
                backgroundImage: 'url(/images/mindmap1.png)',
                backgroundSize: 'contain',
                backgroundPosition: 'center',
                backgroundRepeat: 'no-repeat',
                opacity: 0.8,
                filter: 'brightness(1.4) contrast(1.3) saturate(1.2) drop-shadow(0 0 40px rgba(6, 182, 212, 0.3))'
              }}
            >
              {/* Enhanced gradient overlay for depth with glow effect */}
              <div className="absolute inset-0 bg-gradient-to-br from-slate-900/15 via-transparent to-slate-900/15 pointer-events-none"></div>
              <div className="absolute inset-0 bg-gradient-to-tr from-cyan-500/5 via-transparent to-violet-500/8 pointer-events-none"></div>
              <div className="absolute inset-0 bg-radial-gradient from-transparent via-transparent to-slate-900/10 pointer-events-none"></div>
              
              {/* Decorative corner accents */}
              <div className="absolute top-4 left-4 w-16 h-16 border-l-2 border-t-2 border-cyan-400/30 rounded-tl-xl"></div>
              <div className="absolute top-4 right-4 w-16 h-16 border-r-2 border-t-2 border-violet-400/30 rounded-tr-xl"></div>
              <div className="absolute bottom-4 left-4 w-16 h-16 border-l-2 border-b-2 border-emerald-400/30 rounded-bl-xl"></div>
              <div className="absolute bottom-4 right-4 w-16 h-16 border-r-2 border-b-2 border-pink-400/30 rounded-br-xl"></div>
            </div>
            
            {/* Placeholder for additional mindmap images - ready for future additions */}
            {/* Add more mindmap divs here with ml-8 spacing */}
          </div>
        </div>
        
        {/* Loading State */}
        {isLoading && (
          <div className="absolute inset-0 flex items-center justify-center z-50 bg-black/60 backdrop-blur-md">
            <div className="text-center">
              <div className="w-16 h-16 border-4 border-cyan-500 border-t-transparent rounded-full mx-auto mb-4 animate-spin" />
              <p className="text-white font-semibold">Loading Mind Map...</p>
            </div>
          </div>
        )}

        {/* Error State */}
        {!isLoading && error && (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="text-center">
              <p className="text-red-400 mb-4">{error}</p>
              <button
                onClick={fetchProducts}
                className="px-6 py-2 bg-cyan-500 hover:bg-cyan-600 text-white rounded-lg font-medium"
              >
                Try Again
              </button>
            </div>
          </div>
        )}

        {/* Mind Map Network */}
        {!isLoading && !error && products.length > 0 && (
          <div className="relative h-[700px] z-20">
            
            {/* Animated Background - Enhanced & Visible */}
            <div className="absolute inset-0 overflow-hidden pointer-events-none z-5">
              {/* Enhanced gradient orbs with better visibility */}
              <div className="absolute -top-20 -left-20 w-[500px] h-[500px] bg-cyan-500/15 rounded-full blur-[100px] animate-pulse" style={{ animationDuration: '6s' }}></div>
              <div className="absolute -bottom-32 -right-32 w-[600px] h-[600px] bg-violet-500/15 rounded-full blur-[120px] animate-pulse" style={{ animationDuration: '8s', animationDelay: '2s' }}></div>
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[400px] h-[400px] bg-emerald-500/12 rounded-full blur-[80px] animate-pulse" style={{ animationDuration: '10s', animationDelay: '4s' }}></div>
              <div className="absolute top-0 right-0 w-[300px] h-[300px] bg-pink-500/12 rounded-full blur-[90px] animate-pulse" style={{ animationDuration: '7s', animationDelay: '1s' }}></div>
              
              {/* Subtle grid pattern */}
              <div className="absolute inset-0 opacity-[0.03]" style={{
                backgroundImage: `
                  linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px),
                  linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)
                `,
                backgroundSize: '60px 60px'
              }}></div>
              
              {/* Enhanced floating particles with variety */}
              <div className="absolute top-20 left-[15%] w-2 h-2 bg-cyan-400/50 rounded-full animate-float" style={{ animationDelay: '0s', animationDuration: '3s' }}></div>
              <div className="absolute top-40 right-[25%] w-1.5 h-1.5 bg-violet-400/50 rounded-full animate-float" style={{ animationDelay: '1s', animationDuration: '4s' }}></div>
              <div className="absolute bottom-32 left-[40%] w-2 h-2 bg-emerald-400/40 rounded-full animate-float" style={{ animationDelay: '2s', animationDuration: '3.5s' }}></div>
              <div className="absolute top-[60%] right-[35%] w-1 h-1 bg-pink-400/50 rounded-full animate-float" style={{ animationDelay: '0.5s', animationDuration: '4.5s' }}></div>
              <div className="absolute top-[30%] left-[50%] w-1.5 h-1.5 bg-yellow-400/40 rounded-full animate-float" style={{ animationDelay: '1.5s', animationDuration: '3.8s' }}></div>
              <div className="absolute bottom-[25%] right-[15%] w-1 h-1 bg-blue-400/45 rounded-full animate-float" style={{ animationDelay: '2.5s', animationDuration: '4.2s' }}></div>
            </div>

            {/* SVG Connection Lines - Animated & Modern */}
            <svg className="absolute inset-0 w-full h-full pointer-events-none z-10">
              <defs>
                <linearGradient id="lineGradient1" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.8" />
                  <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0.4" />
                </linearGradient>
                <linearGradient id="lineGradient2" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#8b5cf6" stopOpacity="0.6" />
                  <stop offset="100%" stopColor="#22d3ee" stopOpacity="0.3" />
                </linearGradient>
                <filter id="glow">
                  <feGaussianBlur stdDeviation="2" result="coloredBlur"/>
                  <feMerge>
                    <feMergeNode in="coloredBlur"/>
                    <feMergeNode in="SourceGraphic"/>
                  </feMerge>
                </filter>
              </defs>
              
              {/* Lines from selected category to its subcategories */}
              {selectedCategory && (() => {
                const subcats = getSubcategories();
                const numSubcats = subcats.length;
                const selectedIndexInVisible = categories.slice(categoryIndex, categoryIndex + 3).indexOf(selectedCategory);
                
                // Category Y position based on which of 3 visible hexagons is selected
                let catY = 50;
                if (selectedIndexInVisible === 0) catY = 30;
                else if (selectedIndexInVisible === 1) catY = 50;
                else if (selectedIndexInVisible === 2) catY = 70;
                
                // Calculate subcategory Y positions - guaranteed middle line for 3 items
                const getSubcatY = (index) => {
                  if (numSubcats === 1) return 50;
                  if (numSubcats === 2) return index === 0 ? 30 : 70;
                  if (numSubcats === 3) {
                    // Explicit positioning to ensure middle line shows
                    if (index === 0) return 20;
                    if (index === 1) return 50; // This is the middle line that keeps disappearing
                    if (index === 2) return 80;
                  }
                  if (numSubcats === 4) return 15 + (index * 23);
                  if (numSubcats === 5) return 10 + (index * 20);
                  // For many subcategories, distribute across full height
                  const spacing = 80 / (numSubcats - 1);
                  return 10 + (index * spacing);
                };
                
                return subcats.map((sub, idx) => {
                  const subcatY = getSubcatY(idx);
                  
                  return (
                    <g key={`cat-line-${selectedCategory}-${idx}`}>
                      {/* Triple-layer rendering - guaranteed visibility for ALL positions */}
                      <line
                        x1="17%" y1={`${catY}%`}
                        x2="22%" y2={`${subcatY}%`}
                        stroke="url(#lineGradient1)"
                        strokeWidth="3"
                        className="connection-line"
                        filter="url(#glow)"
                        opacity="1"
                      />
                      <line
                        x1="17%" y1={`${catY}%`}
                        x2="22%" y2={`${subcatY}%`}
                        stroke="url(#lineGradient1)"
                        strokeWidth="2"
                        className="connection-line"
                        filter="url(#glow)"
                        opacity="0.9"
                      />
                      <line
                        x1="17%" y1={`${catY}%`}
                        x2="22%" y2={`${subcatY}%`}
                        stroke="url(#lineGradient1)"
                        strokeWidth="1.5"
                        className="connection-line"
                        filter="url(#glow)"
                        opacity="0.8"
                      />
                      <circle 
                        cx="22%" 
                        cy={`${subcatY}%`} 
                        r="3" 
                        fill="#22d3ee" 
                        opacity="0.8" 
                      />
                    </g>
                  );
                });
                
                return lines;
              })()}
              
              {/* Horizontal lines from subcategories to products - GUARANTEED VISIBLE */}
              {selectedCategory && (() => {
                const subcats = getSubcategories();
                const numSubcats = subcats.length;
                
                // Use exact same calculation to ensure alignment
                const getSubcatY = (index) => {
                  if (numSubcats === 1) return 50;
                  if (numSubcats === 2) return index === 0 ? 30 : 70;
                  if (numSubcats === 3) {
                    if (index === 0) return 20;
                    if (index === 1) return 50;
                    if (index === 2) return 80;
                  }
                  if (numSubcats === 4) return 15 + (index * 23);
                  if (numSubcats === 5) return 10 + (index * 20);
                  const spacing = 80 / (numSubcats - 1);
                  return 10 + (index * spacing);
                };
                
                // Create horizontal lines for each subcategory with products
                const lines = [];
                subcats.forEach((subcategory, subcatIdx) => {
                  const subcatY = getSubcatY(subcatIdx);
                  const products = categoryData[selectedCategory] && categoryData[selectedCategory][subcategory] 
                    ? categoryData[selectedCategory][subcategory].slice(0, 3) 
                    : [];
                  
                  // Only create line if there are products
                  if (products.length > 0) {
                    lines.push(
                      <g key={`horizontal-line-${subcatIdx}-${subcatY}`}>
                        {/* FORCE VISIBLE - Simple solid line */}
                        <line
                          x1="44%" 
                          y1={`${subcatY}%`}
                          x2="47%" 
                          y2={`${subcatY}%`}
                          stroke="#00d4ff"
                          strokeWidth="3"
                          opacity="1"
                        />
                        {/* Animated dashed line overlay */}
                        <line
                          x1="44%" 
                          y1={`${subcatY}%`}
                          x2="47%" 
                          y2={`${subcatY}%`}
                          stroke="url(#lineGradient2)"
                          strokeWidth="2"
                          strokeDasharray="5,3"
                          className="connection-line"
                          filter="url(#glow)"
                          opacity="0.8"
                        />
                        {/* Connection point */}
                        <circle 
                          cx="47%" 
                          cy={`${subcatY}%`} 
                          r="2.5" 
                          fill="#00d4ff" 
                          opacity="0.9" 
                        />
                      </g>
                    );
                  }
                });
                
                return lines;
              })()}
            </svg>

            {/* LEFT - Categories (Hexagons - 3 Visible with Scroll Buttons) */}
            <div className="absolute left-4 lg:left-8 top-1/2 transform -translate-y-1/2 z-40">
              {/* Scroll Up Button */}
              <button
                onClick={scrollCategoryUp}
                disabled={categoryIndex === 0}
                className={`w-full py-3 mb-4 rounded-xl flex items-center justify-center transition-all duration-300 ${
                  categoryIndex === 0
                    ? 'opacity-20 cursor-not-allowed'
                    : 'hover:bg-white/5 hover:scale-110 active:scale-95'
                }`}
              >
                <svg className="w-6 h-6 text-cyan-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
                </svg>
              </button>
              
              <div className="space-y-4 lg:space-y-5">
              {categories.slice(categoryIndex, categoryIndex + 3).map((category, idx) => (
                <div
                  key={category}
                  onClick={() => handleCategoryClick(category)}
                  className={`relative cursor-pointer transition-all duration-500 animate-slide-right ${
                    selectedCategory === category 
                      ? 'scale-110 z-10' 
                      : 'scale-90 opacity-50 hover:opacity-80 hover:scale-95'
                  }`}
                  style={{ animationDelay: `${idx * 100}ms` }}
                >
                  {/* Enhanced glow effect for selected */}
                  {selectedCategory === category && (
                    <>
                      <div className="absolute inset-0 hexagon-shape bg-cyan-500/40 blur-xl animate-pulse"></div>
                      <div className="absolute inset-0 hexagon-shape bg-cyan-400/20 blur-2xl animate-pulse" style={{ animationDelay: '0.5s' }}></div>
                    </>
                  )}
                  
                  <div 
                    className={`w-28 h-28 lg:w-36 lg:h-36 flex items-center justify-center hexagon-shape relative transition-all duration-500 backdrop-blur-md ${
                      selectedCategory === category 
                        ? 'bg-gradient-to-br from-cyan-400 via-teal-500 to-emerald-600 shadow-2xl shadow-cyan-500/60 animate-pulse-glow' 
                        : 'bg-gradient-to-br from-slate-800/95 to-slate-900/95 hover:from-cyan-600/40 hover:to-violet-600/40 hover:shadow-xl hover:shadow-cyan-500/30 border-2 border-slate-600/70'
                    }`}
                  >
                    {/* Inner border effect */}
                    <div className={`absolute inset-[3px] hexagon-shape ${
                      selectedCategory === category 
                        ? 'bg-gradient-to-br from-cyan-500/20 to-transparent' 
                        : 'bg-slate-800/50'
                    }`}></div>
                    
                    <div className="relative text-center px-3 lg:px-4 z-10">
                      <div className={`font-bold text-xs lg:text-sm leading-tight tracking-wide ${
                        selectedCategory === category ? 'text-white' : 'text-slate-200'
                      }`}>
                        {category}
                      </div>
                      <div className={`text-[10px] lg:text-xs mt-1.5 font-medium ${
                        selectedCategory === category ? 'text-cyan-100' : 'text-slate-400'
                      }`}>
                        {Object.keys(categoryData[category] || {}).length} subcategories
                      </div>
                    </div>
                  </div>
                </div>
              ))}
              </div>
              
              {/* Scroll Down Button */}
              <button
                onClick={scrollCategoryDown}
                disabled={categoryIndex >= categories.length - 3}
                className={`w-full py-3 mt-4 rounded-xl flex items-center justify-center transition-all duration-300 ${
                  categoryIndex >= categories.length - 3
                    ? 'opacity-20 cursor-not-allowed'
                    : 'hover:bg-white/5 hover:scale-110 active:scale-95'
                }`}
              >
                <svg className="w-6 h-6 text-cyan-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </button>
            </div>

            {/* CENTER - Subcategories */}
            {selectedCategory && (
              <div className="absolute left-[22%] lg:left-[24%] top-0 bottom-0 z-40 w-[220px]">
                {getSubcategories().map((subcategory, subIdx) => {
                  const products = categoryData[selectedCategory][subcategory] || [];
                  const numSubcats = getSubcategories().length;
                  
                  // Calculate exact position to match SVG coordinates
                  const getTopPosition = () => {
                    if (numSubcats === 1) return '50%'; // Center
                    if (numSubcats === 2) return subIdx === 0 ? '30%' : '70%';
                    if (numSubcats === 3) {
                      if (subIdx === 0) return '20%';
                      if (subIdx === 1) return '50%'; // Middle position
                      if (subIdx === 2) return '80%';
                    }
                    if (numSubcats === 4) return `${15 + (subIdx * 23)}%`;
                    if (numSubcats === 5) return `${10 + (subIdx * 20)}%`;
                    const spacing = 80 / (numSubcats - 1);
                    return `${10 + (subIdx * spacing)}%`;
                  };
                  
                  return (
                    <div
                      key={subcategory}
                      onClick={() => handleSubcategoryClick(subcategory)}
                      className={`absolute cursor-pointer transition-all duration-500 ease-out rounded-xl px-4 py-3 w-[200px] lg:w-[220px] transform -translate-y-1/2 backdrop-blur-lg ${
                        selectedSubcategory === subcategory
                          ? 'glass-card-active shadow-xl shadow-cyan-500/40 scale-105 animate-pulse-glow border-2 border-cyan-400/50'
                          : 'glass-card hover:bg-gradient-to-br hover:from-slate-700/70 hover:to-slate-600/70 hover:scale-[1.03] hover:border-cyan-500/40 hover:shadow-lg hover:shadow-cyan-500/20'
                      }`}
                      style={{ 
                        top: getTopPosition(),
                        animationDelay: `${subIdx * 60}ms`
                      }}
                    >
                        {/* Subcategory Name */}
                        <div className={`text-sm font-semibold leading-tight mb-2 ${
                          selectedSubcategory === subcategory ? 'text-cyan-100' : 'text-slate-200'
                        }`}>
                          {subcategory}
                        </div>
                        
                        {/* Product Count Badge */}
                        <div className="flex items-center gap-2">
                          <span className={`text-xs px-2.5 py-1 rounded-full ${
                            selectedSubcategory === subcategory 
                              ? 'bg-cyan-500/30 text-cyan-200 border border-cyan-400/30' 
                              : 'bg-slate-700/80 text-slate-400'
                          }`}>
                            {Math.min(products.length, 3)} products
                          </span>
                        </div>
                      </div>
                    );
                  })}
              </div>
            )}

            {/* CENTER RIGHT - Products (Vertical Layout) */}
            {selectedCategory && (
              <div className="absolute left-[47%] lg:left-[49%] top-0 bottom-0 z-40 w-[200px]">
                {getSubcategories().map((subcategory, subcatIdx) => {
                  const products = categoryData[selectedCategory][subcategory] || [];
                  const topProducts = products.slice(0, 3);
                  const numSubcats = getSubcategories().length;
                  
                  // Calculate exact position to match subcategory (same as SVG coordinates)
                  const getSubcategoryTopPosition = () => {
                    if (numSubcats === 1) return '50%';
                    if (numSubcats === 2) return subcatIdx === 0 ? '30%' : '70%';
                    if (numSubcats === 3) {
                      if (subcatIdx === 0) return '20%';
                      if (subcatIdx === 1) return '50%';
                      if (subcatIdx === 2) return '80%';
                    }
                    if (numSubcats === 4) return `${15 + (subcatIdx * 23)}%`;
                    if (numSubcats === 5) return `${10 + (subcatIdx * 20)}%`;
                    const spacing = 80 / (numSubcats - 1);
                    return `${10 + (subcatIdx * spacing)}%`;
                  };
                  
                  const subcategoryTop = getSubcategoryTopPosition();
                  
                  return (
                    <div key={subcategory} className="absolute w-full" style={{ top: subcategoryTop, transform: 'translateY(-50%)' }}>
                      <div className="flex flex-col items-center space-y-2">
                        {/* Products arranged vertically and centered for each subcategory */}
                        {topProducts.map((product, pIdx) => (
                          <div
                            key={product.id}
                            onClick={() => handleProductClick(product)}
                            className={`cursor-pointer transition-all duration-500 ease-out rounded-xl px-3 py-2.5 w-[180px] lg:w-[200px] backdrop-blur-lg ${
                              selectedProduct?.id === product.id
                                ? 'bg-gradient-to-r from-cyan-500/40 to-blue-500/40 border-2 border-cyan-400/70 shadow-xl shadow-cyan-500/40 scale-110 animate-pulse-glow'
                                : 'glass-card hover:bg-gradient-to-br hover:from-slate-700/70 hover:to-slate-600/70 hover:scale-[1.05] hover:border-cyan-500/50 hover:shadow-lg hover:shadow-cyan-500/25'
                            }`}
                            style={{ animationDelay: `${(subcatIdx * 3 + pIdx) * 50}ms` }}
                          >
                            <div className="flex items-center gap-3">
                              {/* Product Logo */}
                              <div className={`flex-shrink-0 w-8 h-8 rounded-lg flex items-center justify-center transition-all duration-300 ${
                                selectedProduct?.id === product.id ? 'bg-cyan-400/20 border border-cyan-400/30' : 'bg-slate-700/60'
                              }`}>
                                {product.logo ? (
                                  <img 
                                    src={product.logo} 
                                    alt={product.displayName || product.name}
                                    className="w-6 h-6 object-contain"
                                    onError={(e) => {
                                      e.target.style.display = 'none';
                                      if (e.target.nextSibling) e.target.nextSibling.style.display = 'flex';
                                    }}
                                  />
                                ) : null}
                                {/* Fallback Icon */}
                                <div className={product.logo ? 'hidden' : 'flex'} style={{ display: product.logo ? 'none' : 'flex' }}>
                                  <svg className="w-5 h-5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                                  </svg>
                                </div>
                              </div>
                              
                              {/* Product Name */}
                              <div className="flex-1 min-w-0">
                                <div className={`text-xs font-medium leading-tight line-clamp-2 ${
                                  selectedProduct?.id === product.id ? 'text-cyan-100' : 'text-slate-300'
                                }`}>
                                  {product.displayName || product.name}
                                </div>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}


            {/* RIGHT - Product Details Panel */}
            {selectedProduct && (
              <div className="absolute right-3 lg:right-6 top-6 bottom-6 z-50 w-[300px] lg:w-[340px] bg-slate-900/98 backdrop-blur-xl rounded-2xl border-2 border-cyan-500/30 overflow-hidden flex flex-col shadow-[0_30px_60px_-15px_rgba(6,182,212,0.3)] animate-slide-left">
                {/* Product Header */}
                <div className="p-5 border-b border-slate-700/50 bg-gradient-to-br from-slate-800/50 to-slate-900/50">
                  {/* Logo Container - key forces re-render on product change */}
                  <div className="flex justify-center mb-4" key={`logo-${selectedProduct.id || selectedProduct.name}`}>
                    <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-slate-700/50 to-slate-800/50 border border-slate-600/30 flex items-center justify-center p-3">
                      {selectedProduct.logo ? (
                        <img 
                          key={selectedProduct.logo}
                          src={selectedProduct.logo} 
                          alt={selectedProduct.displayName || selectedProduct.name}
                          className="w-full h-full object-contain"
                          onError={(e) => {
                            e.target.style.display = 'none';
                            if (e.target.nextSibling) e.target.nextSibling.style.display = 'block';
                          }}
                        />
                      ) : null}
                      {/* Fallback icon - shown when no logo or logo fails to load */}
                      <svg 
                        className={`w-10 h-10 text-slate-400 ${selectedProduct.logo ? 'hidden' : ''}`} 
                        fill="none" 
                        stroke="currentColor" 
                        viewBox="0 0 24 24"
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                      </svg>
                    </div>
                  </div>
                  
                  {/* Name - Use client's display name */}
                  <h4 className="text-white font-bold text-base text-center mb-1.5 leading-tight">{selectedProduct.displayName || selectedProduct.name}</h4>
                  
                  {/* Category Badge */}
                  <div className="flex justify-center mb-2">
                    <span className="text-xs px-3 py-1 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                      {selectedProduct.category}
                    </span>
                  </div>
                  
                  {/* Vendor */}
                  {selectedProduct.vendor && (
                    <p className="text-slate-400 text-xs text-center">
                      by <span className="text-slate-300">{selectedProduct.vendor}</span>
                    </p>
                  )}
                  
                  {/* Description */}
                  {selectedProduct.short_description && (
                    <p className="text-slate-400 text-xs mt-4 leading-relaxed text-center">
                      {selectedProduct.short_description}
                    </p>
                  )}
                </div>
                
                {/* Scrollable Content */}
                <div className="flex-1 overflow-y-auto p-5 space-y-5 mind-map-scroll">
                  {(() => {
                    // Helper function to convert string/array to array
                    const toArray = (data) => {
                      if (Array.isArray(data)) return data;
                      if (typeof data === 'string' && data.length > 0) {
                        return data.split(',').map(item => item.trim()).filter(item => item.length > 0);
                      }
                      return [];
                    };
                    
                    // Map Neo4j fields to display fields
                    const features = toArray(selectedProduct.key_features || selectedProduct.strengths);
                    const analytics = toArray(selectedProduct.analytics_capabilities || selectedProduct.use_cases);
                    const integrations = toArray(selectedProduct.integrations || selectedProduct.alternatives);
                    
                    console.log('📦 Selected Product Full Data:', selectedProduct);
                    console.log('📦 Processed Features (from strengths):', features);
                    console.log('📦 Processed Analytics (from use_cases):', analytics);
                    console.log('📦 Processed Integrations (from alternatives):', integrations);
                    
                    return null;
                  })()}
                  
                  {/* Features/Strengths Section */}
                  {(() => {
                    const features = Array.isArray(selectedProduct.key_features) 
                      ? selectedProduct.key_features 
                      : Array.isArray(selectedProduct.strengths)
                        ? selectedProduct.strengths
                        : typeof selectedProduct.key_features === 'string' 
                          ? selectedProduct.key_features.split(',').map(item => item.trim()).filter(item => item.length > 0)
                          : typeof selectedProduct.strengths === 'string'
                            ? selectedProduct.strengths.split(',').map(item => item.trim()).filter(item => item.length > 0)
                            : [];
                    return features.length > 0 ? (
                      <div className="bg-slate-800/40 rounded-xl p-4 border border-slate-700/50">
                        <div className="flex items-center gap-2 mb-3">
                          <div className="w-2 h-2 bg-cyan-400 rounded-full"></div>
                          <h5 className="text-cyan-400 font-semibold text-xs uppercase tracking-wide">Features ({features.length})</h5>
                        </div>
                        <ul className="space-y-2 ml-4">
                          {features.map((feature, idx) => (
                            <li key={idx} className="text-slate-300 text-xs leading-relaxed flex items-start gap-2">
                              <span className="text-cyan-500 mt-1">•</span>
                              <span>{feature}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ) : null;
                  })()}
                  
                  {/* Analytics/Use Cases Section */}
                  {(() => {
                    const analytics = Array.isArray(selectedProduct.analytics_capabilities) 
                      ? selectedProduct.analytics_capabilities 
                      : Array.isArray(selectedProduct.use_cases)
                        ? selectedProduct.use_cases
                        : typeof selectedProduct.analytics_capabilities === 'string' 
                          ? selectedProduct.analytics_capabilities.split(',').map(item => item.trim()).filter(item => item.length > 0)
                          : typeof selectedProduct.use_cases === 'string'
                            ? selectedProduct.use_cases.split(',').map(item => item.trim()).filter(item => item.length > 0)
                            : [];
                    return analytics.length > 0 ? (
                      <div className="bg-slate-800/40 rounded-xl p-4 border border-slate-700/50">
                        <div className="flex items-center gap-2 mb-3">
                          <div className="w-2 h-2 bg-violet-400 rounded-full"></div>
                          <h5 className="text-violet-400 font-semibold text-xs uppercase tracking-wide">Use Cases ({analytics.length})</h5>
                        </div>
                        <ul className="space-y-2 ml-4">
                          {analytics.map((capability, idx) => (
                            <li key={idx} className="text-slate-300 text-xs leading-relaxed flex items-start gap-2">
                              <span className="text-violet-400 mt-1">•</span>
                              <span>{capability}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ) : null;
                  })()}
                  
                  {/* Integrations/Alternatives Section */}
                  {(() => {
                    const integrations = Array.isArray(selectedProduct.integrations) 
                      ? selectedProduct.integrations 
                      : Array.isArray(selectedProduct.alternatives)
                        ? selectedProduct.alternatives
                        : typeof selectedProduct.integrations === 'string' 
                          ? selectedProduct.integrations.split(',').map(item => item.trim()).filter(item => item.length > 0)
                          : typeof selectedProduct.alternatives === 'string'
                            ? selectedProduct.alternatives.split(',').map(item => item.trim()).filter(item => item.length > 0)
                            : [];
                    return integrations.length > 0 ? (
                      <div className="bg-slate-800/40 rounded-xl p-4 border border-slate-700/50">
                        <div className="flex items-center gap-2 mb-3">
                          <div className="w-2 h-2 bg-emerald-400 rounded-full"></div>
                          <h5 className="text-emerald-400 font-semibold text-xs uppercase tracking-wide">Alternatives ({integrations.length})</h5>
                        </div>
                        <ul className="space-y-2 ml-4">
                          {integrations.map((integration, idx) => (
                            <li key={idx} className="text-slate-300 text-xs leading-relaxed flex items-start gap-2">
                              <span className="text-emerald-400 mt-1">•</span>
                              <span>{integration}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ) : null;
                  })()}
                  
                  {/* Weaknesses Section */}
                  {(() => {
                    const weaknesses = Array.isArray(selectedProduct.weaknesses) 
                      ? selectedProduct.weaknesses 
                      : typeof selectedProduct.weaknesses === 'string'
                        ? selectedProduct.weaknesses.split(',').map(item => item.trim()).filter(item => item.length > 0)
                        : [];
                    return weaknesses.length > 0 ? (
                      <div className="bg-amber-500/5 rounded-xl p-4 border border-amber-500/20">
                        <div className="flex items-center gap-2 mb-3">
                          <div className="w-2 h-2 bg-amber-400 rounded-full"></div>
                          <h5 className="text-amber-400 font-semibold text-xs uppercase tracking-wide">Considerations ({weaknesses.length})</h5>
                        </div>
                        <ul className="space-y-2 ml-4">
                          {weaknesses.map((weakness, idx) => (
                            <li key={idx} className="text-slate-300 text-xs leading-relaxed flex items-start gap-2">
                              <span className="text-amber-400 mt-1">•</span>
                              <span>{weakness}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ) : null;
                  })()}
                  
                  {/* Deployment Type */}
                  {selectedProduct.deployment_type && (
                    <div className="bg-slate-800/40 rounded-xl p-4 border border-slate-700/50">
                      <div className="flex items-center gap-2 mb-2">
                        <div className="w-2 h-2 bg-purple-400 rounded-full"></div>
                        <h5 className="text-purple-400 font-semibold text-xs uppercase tracking-wide">Deployment</h5>
                      </div>
                      <p className="text-slate-300 text-xs ml-4">{selectedProduct.deployment_type}</p>
                    </div>
                  )}
                  
                  {/* Additional Info */}
                  {(selectedProduct.pricing_tier || selectedProduct.license_type || selectedProduct.match_score) && (
                    <div className="bg-slate-800/40 rounded-xl p-4 border border-slate-700/50 space-y-3">
                      {selectedProduct.pricing_tier && (
                        <div className="flex justify-between items-center">
                          <span className="text-slate-500 text-xs">Pricing Tier</span>
                          <span className="text-slate-200 text-xs font-medium px-2 py-0.5 bg-slate-700/50 rounded-lg">{selectedProduct.pricing_tier}</span>
                        </div>
                      )}
                      {selectedProduct.license_type && (
                        <div className="flex justify-between items-center">
                          <span className="text-slate-500 text-xs">License</span>
                          <span className="text-slate-200 text-xs font-medium px-2 py-0.5 bg-slate-700/50 rounded-lg">{selectedProduct.license_type}</span>
                        </div>
                      )}
                      {selectedProduct.match_score && (
                        <div className="flex justify-between items-center">
                          <span className="text-slate-500 text-xs">Match Score</span>
                          <span className="text-cyan-400 text-xs font-bold px-2 py-0.5 bg-cyan-500/20 rounded-lg">{selectedProduct.match_score}%</span>
                        </div>
                      )}
                    </div>
                  )}
                  
                  {/* Empty State - if no detailed data available */}
                  {(() => {
                    const features = Array.isArray(selectedProduct.key_features) ? selectedProduct.key_features : 
                      Array.isArray(selectedProduct.strengths) ? selectedProduct.strengths :
                      typeof selectedProduct.key_features === 'string' ? selectedProduct.key_features.split(',').filter(x => x.trim()) : 
                      typeof selectedProduct.strengths === 'string' ? selectedProduct.strengths.split(',').filter(x => x.trim()) : [];
                    const analytics = Array.isArray(selectedProduct.analytics_capabilities) ? selectedProduct.analytics_capabilities : 
                      Array.isArray(selectedProduct.use_cases) ? selectedProduct.use_cases :
                      typeof selectedProduct.analytics_capabilities === 'string' ? selectedProduct.analytics_capabilities.split(',').filter(x => x.trim()) : 
                      typeof selectedProduct.use_cases === 'string' ? selectedProduct.use_cases.split(',').filter(x => x.trim()) : [];
                    const integrations = Array.isArray(selectedProduct.integrations) ? selectedProduct.integrations : 
                      Array.isArray(selectedProduct.alternatives) ? selectedProduct.alternatives :
                      typeof selectedProduct.integrations === 'string' ? selectedProduct.integrations.split(',').filter(x => x.trim()) : 
                      typeof selectedProduct.alternatives === 'string' ? selectedProduct.alternatives.split(',').filter(x => x.trim()) : [];
                    
                    const hasNoData = features.length === 0 && analytics.length === 0 && integrations.length === 0 && !selectedProduct.deployment_type;
                    
                    return hasNoData ? (
                      <div className="text-center py-10">
                        <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-slate-800/50 flex items-center justify-center">
                          <svg className="w-8 h-8 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                          </svg>
                        </div>
                        <p className="text-slate-500 text-sm">No detailed info available</p>
                      </div>
                    ) : null;
                  })()}
                </div>
                
                {/* Footer with Add to Cart */}
                <div className="p-5 border-t border-slate-700/50 bg-slate-900/80">
                  <button
                    onClick={() => handleAddToCart(selectedProduct)}
                    disabled={isInCart(selectedProduct)}
                    className={`w-full py-3 rounded-xl font-semibold text-sm transition-all duration-300 flex items-center justify-center gap-2 ${
                      isInCart(selectedProduct)
                        ? 'bg-emerald-500/25 text-emerald-300 border-2 border-emerald-500/40 cursor-default shadow-lg shadow-emerald-500/20'
                        : 'bg-gradient-to-r from-cyan-500 via-blue-500 to-blue-600 hover:from-cyan-400 hover:via-blue-400 hover:to-blue-500 text-white shadow-xl shadow-cyan-500/30 hover:shadow-cyan-500/50 hover:scale-[1.03] active:scale-[0.98] border border-cyan-400/20'
                    }`}
                  >
                    {isInCart(selectedProduct) ? (
                      <>
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                        Added to Cart
                      </>
                    ) : (
                      <>
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                        </svg>
                        Add to Cart
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default ProductDiscoveryMap;
