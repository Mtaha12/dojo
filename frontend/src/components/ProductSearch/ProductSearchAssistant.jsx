import React, { useState, useEffect, useRef } from 'react';
import { useTheme } from '../../contexts/ThemeContext';
import { showError, showSuccess, showInfo } from '../../utils/toast';
import ProductDetailsDialog from './ProductDetailsDialog';
import api from '../../utils/api';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

const ProductSearchAssistant = ({ activeSubTab = 'conversations', onAiResponse, aiResponseData, userProfile, setActiveSubTab, onProductSelect, selectedProducts = [] }) => {
  const { isDark } = useTheme();
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [conversation, setConversation] = useState([]);
  const [sessionId] = useState(() => `session_${Date.now()}`);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const chatEndRef = useRef(null);
  const fileInputRef = useRef(null);
  const [recommendedProducts, setRecommendedProducts] = useState([]);
  const [uploadedFiles, setUploadedFiles] = useState([]);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadedImages, setUploadedImages] = useState([]);

  // Scroll to bottom when conversation updates
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [conversation]);

  // Remove uploaded file
  const handleRemoveFile = (fileId) => {
    setUploadedFiles(prev => prev.filter(f => f.id !== fileId));
    showInfo('File removed from upload queue');
  };

  // Call new AI Chat API
  const callAiChat = async (userPrompt) => {
    setIsLoading(true);
    
    // Add user message immediately with images if any
    const userMessage = { 
      type: 'user', 
      content: userPrompt, 
      timestamp: new Date(),
      images: uploadedImages.length > 0 ? [...uploadedImages] : undefined
    };
    setConversation([...conversation, userMessage]);
    
    // Clear uploaded images after adding to message
    setUploadedImages([]);
    
    try {
      // Include uploaded file IDs if any
      const fileIds = uploadedFiles.map(f => f.id).filter(Boolean);
      
      const response = await api.post('/ai-chat/message', {
        message: userPrompt,
        userProfile,
        sessionId,
        fileIds: fileIds.length > 0 ? fileIds : undefined
      });
      
      // Clear uploaded files after sending
      if (fileIds.length > 0) {
        setUploadedFiles([]);
      }

      console.log('💬 AI Chat Response:', response.data);
      
      if (response.data.success) {
        const aiMessage = response.data.data.message;
        const products = response.data.data.products || [];
        const isProductsResponse = response.data.data.isProductsResponse || false;
        const formattedData = response.data.data.formattedData;

        console.log(`📦 Response Type: ${isProductsResponse ? 'PRODUCTS' : 'GENERAL MESSAGE'}`);
        console.log(`📦 Received ${products.length} products from Neo4j:`);
        products.forEach((p, idx) => {
          console.log(`  ${idx + 1}. ${p.name} (${p.vendor || p.category})`);
          console.log(`     Logo: ${p.logo || 'N/A'}`);
          console.log(`     Description: ${p.description?.substring(0, 50) || 'N/A'}...`);
        });

        // Add AI response to conversation (user message already added)
        const aiResponseMessage = { 
          type: 'ai', 
          content: aiMessage, 
          products: isProductsResponse ? products : [], // Only attach products if it's a product response
          isProductsResponse,
          timestamp: new Date(), 
          success: true 
        };
        setConversation([...conversation, userMessage, aiResponseMessage]);
        
        // ONLY update recommended products if this is a product recommendation response
        if (isProductsResponse && products.length > 0) {
          setRecommendedProducts(products);
          console.log(`✅ Updated recommendedProducts state with ${products.length} items`);
          
          // Pass formatted data to parent for Top Solutions and Full Comparison tabs
          if (onAiResponse && formattedData) {
            console.log('📤 Passing formattedData to parent component');
            console.log('   - Products in formattedData:', formattedData.display_information?.product_object?.products?.length || 0);
            onAiResponse(formattedData);
          }
          
          // Show success alert with product count
          showSuccess(`✅ ${products.length} product${products.length > 1 ? 's' : ''} found from Neo4j!`);
        } else {
          // General conversation - no products
          console.log('ℹ️ General conversation response - no products to display');
          // CLEAR recommended products state to prevent showing old products
          setRecommendedProducts([]);
          // Don't show any success alert for greetings
        }
      } else {
        throw new Error(response.data.message || 'Failed to get AI response');
      }
    } catch (error) {
      console.error('❌ AI Chat Error:', error);
      showError(error.response?.data?.message || 'Failed to process your message. Please try again.');
      
      // Add error message to conversation (user message already added)
      const errorMessage = { type: 'ai', content: 'I apologize, but I encountered an error processing your request. Please try again or rephrase your question.', timestamp: new Date(), success: false };
      setConversation([...conversation, userMessage, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = () => {
    if (!searchQuery.trim()) return;
    callAiChat(searchQuery);
    setSearchQuery('');
  };

  // Reset conversation
  const handleResetChat = async () => {
    try {
      await api.delete(`/ai-chat/reset/${sessionId}`);
      setConversation([]);
      setRecommendedProducts([]);
      setUploadedFiles([]);
      if (onAiResponse) {
        onAiResponse(null);
      }
      showSuccess('🔄 Chat reset successfully!');
    } catch (error) {
      console.error('❌ Error resetting chat:', error);
      showError('Failed to reset chat');
    }
  };

  // Handle file upload
  const handleFileUpload = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    // Validate file size (50MB max)
    const maxSize = 50 * 1024 * 1024;
    if (file.size > maxSize) {
      showError('File size must be less than 50MB');
      return;
    }

    // Validate file type
    const allowedTypes = [
      'image/png', 'image/jpeg', 'image/jpg', 'image/gif', 'image/webp',
      'application/pdf', 'text/plain', 'text/log', 'application/json'
    ];
    
    if (!allowedTypes.includes(file.type)) {
      showError('File type not supported. Allowed: images, PDF, text, logs, JSON');
      return;
    }

    setIsUploading(true);

    try {
      // Create FormData
      const formData = new FormData();
      formData.append('file', file);
      formData.append('sessionId', sessionId);
      formData.append('parse', 'true'); // Parse immediately

      console.log(`📤 Uploading file: ${file.name}`);

      // Upload file
      const response = await api.post('/files/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });

      if (response.data.success) {
        const fileData = response.data.data;
        
        // Add to uploaded files list
        setUploadedFiles(prev => [...prev, {
          ...fileData,
          name: fileData.fileName,
          id: fileData.fileId
        }]);
        
        // If it's an image, store preview for display in conversation
        if (file.type.startsWith('image/')) {
          const reader = new FileReader();
          reader.onloadend = () => {
            setUploadedImages(prev => [...prev, {
              name: file.name,
              url: reader.result
            }]);
          };
          reader.readAsDataURL(file);
        }
        
        showSuccess(`✅ ${file.name} uploaded`);
      }
    } catch (error) {
      console.error('❌ File upload error:', error);
      showError(error.response?.data?.message || 'Failed to upload file');
    } finally {
      setIsUploading(false);
      // Reset file input
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  // Removed checkParsingStatus - files are processed on backend, no need for polling

  // Handle compare products
  const handleCompareProducts = async () => {
    if (!recommendedProducts || recommendedProducts.length < 2) {
      showError('Need at least 2 products to compare');
      return;
    }

    try {
      setIsLoading(true);
      console.log('🔄 Comparing products:', recommendedProducts.slice(0, 5).map(p => p.name));
      
      const productNames = recommendedProducts.slice(0, 5).map(p => p.name);
      
      const response = await api.post('/ai-chat/compare', {
        productNames,
        userProfile: userProfile || {}
      });

      console.log('✅ Comparison response:', response.data);

      if (response.data && response.data.success) {
        // Add comparison to conversation
        const comparisonMessage = {
          type: 'ai',
          content: response.data.data.comparison || 'Comparison generated',
          products: response.data.data.products || [],
          timestamp: new Date(),
          success: true,
          isComparison: true
        };
        setConversation([...conversation, comparisonMessage]);
        showSuccess('📊 Comparison generated!');
      } else {
        throw new Error(response.data?.message || 'Failed to generate comparison');
      }
    } catch (error) {
      console.error('❌ Error comparing products:', error);
      console.error('Error details:', {
        message: error.message,
        response: error.response?.data,
        status: error.response?.status
      });
      
      const errorMessage = error.response?.data?.message || error.message || 'Failed to generate comparison';
      showError(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleViewDetails = (productItem) => {
    // Use actual Neo4j product data
    setSelectedProduct(productItem);
    setIsDialogOpen(true);
  };

  const handleSelectProduct = (productItem) => {
    // Add directly to global cart
    if (onProductSelect) {
      onProductSelect(productItem);
    }
  };
  
  // Check if product is already selected globally
  const isProductSelected = (product) => {
    return selectedProducts.some(p => 
      (p.product_id && p.product_id === product.product_id) || 
      (p.id && p.id === product.id) ||
      p.name === product.name
    );
  };

  const handleExportToCSV = () => {
    // Use recommended products if available, otherwise fall back to aiResponseData
    let productsToExport = [];
    
    if (recommendedProducts && recommendedProducts.length > 0) {
      productsToExport = recommendedProducts;
    } else if (aiResponseData?.display_information?.integrated_tools?.tool_names) {
      const tools = aiResponseData.display_information.integrated_tools.tool_names;
      productsToExport = tools.map(name => ({ name }));
    }
    
    if (productsToExport.length === 0) {
      showError('No product data available to export');
      return;
    }

    // Create CSV header
    const headers = ['Rank', 'Product Name', 'Vendor', 'Category', 'Compliance Standards', 'Key Features'];
    
    // Create CSV rows
    const rows = productsToExport.map((product, idx) => {
      const rank = idx + 1;
      const name = product.name || 'Unknown';
      const vendor = product.vendor || 'N/A';
      const category = product.category || 'Security Solution';
      const complianceList = (product.compliance_support || []).slice(0, 3).join('; ') || 'N/A';
      const featuresList = (product.key_features || product.strengths || []).slice(0, 3).join('; ') || 'N/A';
      
      return [rank, name, vendor, category, complianceList, featuresList];
    });

    // Combine headers and rows
    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
    ].join('\n');

    // Create blob and download
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    
    link.setAttribute('href', url);
    link.setAttribute('download', `product-recommendations-${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    showSuccess('Product data exported successfully!');
  };

  // Render Conversations Tab
  const renderConversationsTab = () => {
    const hasConversation = conversation.length > 0;

    return (
      <div>
        {/* Product Search Assistant Header with Reset Button */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center">
            <svg className="w-5 h-5 text-cyan-500 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
            </svg>
            <h3 className={`text-sm font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
              AI Product Search Assistant
            </h3>
          </div>
          {hasConversation && (
            <button
              onClick={handleResetChat}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                isDark 
                  ? 'bg-gray-700 hover:bg-gray-600 text-gray-300' 
                  : 'bg-gray-100 hover:bg-gray-200 text-gray-700'
              }`}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              Reset Chat
            </button>
          )}
        </div>

        {/* Conversation Area */}
        <div className={`${isDark ? 'bg-gray-800/50 border-gray-700' : 'bg-white border-gray-200'} rounded-xl border overflow-hidden mb-6`}>
          {hasConversation ? (
            <div className="p-6">
              {/* Conversation Messages */}
              <div className="space-y-4 max-h-96 overflow-y-auto">
                {conversation.map((message, idx) => (
                  <div key={idx} className={`${message.type === 'user' ? 'flex justify-end' : 'flex justify-start'}`}>
                    {message.type === 'user' ? (
                      <div className="flex flex-col items-end gap-2 max-w-2xl">
                        {/* Display uploaded images */}
                        {message.images && message.images.length > 0 && (
                          <div className="flex flex-wrap gap-2">
                            {message.images.map((img, imgIdx) => (
                              <div key={imgIdx} className="rounded-lg overflow-hidden shadow-md border-2 border-cyan-400">
                                <img 
                                  src={img.url} 
                                  alt={img.name}
                                  className="max-w-xs max-h-48 object-contain"
                                />
                              </div>
                            ))}
                          </div>
                        )}
                        {/* User message text */}
                        <div className={`${isDark ? 'bg-cyan-600' : 'bg-cyan-500'} rounded-lg px-4 py-2.5 shadow-md`}>
                          <p className="text-sm text-white">{message.content}</p>
                        </div>
                      </div>
                    ) : (
                      <div className="max-w-3xl w-full">
                        {message.success === false ? (
                          // Failed response - show error message
                          <div className={`${isDark ? 'bg-red-900/20 border-red-800' : 'bg-red-50 border-red-200'} rounded-lg p-4 border`}>
                            <div className="flex items-start gap-2">
                              <svg className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                              </svg>
                              <p className={`text-sm ${isDark ? 'text-red-300' : 'text-red-700'}`}>
                                {message.content}
                              </p>
                            </div>
                          </div>
                        ) : (
                          // Success response - show AI message with markdown formatting ONLY (no product cards)
                          <div className={`${isDark ? 'bg-gray-700' : 'bg-white'} rounded-lg p-4 shadow-md border ${isDark ? 'border-gray-600' : 'border-gray-200'}`}>
                            <div className="flex items-start gap-3">
                              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center flex-shrink-0">
                                <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                                </svg>
                              </div>
                              <div className="flex-1">
                                <ReactMarkdown 
                                  remarkPlugins={[remarkGfm]}
                                  className={`text-sm leading-relaxed ${isDark ? 'text-gray-200' : 'text-gray-800'} prose prose-sm max-w-none ${isDark ? 'prose-invert' : ''} prose-headings:font-bold prose-p:my-2 prose-ul:my-2 prose-li:my-1 prose-strong:text-cyan-500 prose-strong:font-semibold`}
                                  components={{
                                    // Custom rendering for better styling
                                    p: ({node, ...props}) => <p className="my-2" {...props} />,
                                    ul: ({node, ...props}) => <ul className="list-disc list-inside my-2 space-y-1" {...props} />,
                                    ol: ({node, ...props}) => <ol className="list-decimal list-inside my-2 space-y-1" {...props} />,
                                    li: ({node, ...props}) => <li className="ml-2" {...props} />,
                                    strong: ({node, ...props}) => <strong className="font-semibold text-cyan-500" {...props} />,
                                    em: ({node, ...props}) => <em className="italic" {...props} />,
                                    code: ({node, inline, ...props}) => 
                                      inline 
                                        ? <code className={`px-1.5 py-0.5 rounded ${isDark ? 'bg-gray-800 text-cyan-400' : 'bg-gray-100 text-cyan-600'} font-mono text-xs`} {...props} />
                                        : <code className={`block p-2 rounded ${isDark ? 'bg-gray-800' : 'bg-gray-100'} font-mono text-xs overflow-x-auto`} {...props} />
                                  }}
                                >
                                  {message.content}
                                </ReactMarkdown>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ))}
                
                {/* Thinking Bubble Animation - Shows while AI is loading */}
                {isLoading && (
                  <div className="flex justify-start">
                    <div className="max-w-3xl w-full">
                      <div className={`${isDark ? 'bg-gray-700' : 'bg-white'} rounded-lg p-4 shadow-md border ${isDark ? 'border-gray-600' : 'border-gray-200'}`}>
                        <div className="flex items-start gap-3">
                          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center flex-shrink-0">
                            <svg className="w-5 h-5 text-white animate-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                            </svg>
                          </div>
                          <div className="flex-1 flex items-center gap-2 py-2">
                            <div className="flex gap-1.5">
                              <div className={`w-2.5 h-2.5 rounded-full ${isDark ? 'bg-cyan-400' : 'bg-cyan-500'} animate-bounce`} style={{ animationDelay: '0ms' }}></div>
                              <div className={`w-2.5 h-2.5 rounded-full ${isDark ? 'bg-cyan-400' : 'bg-cyan-500'} animate-bounce`} style={{ animationDelay: '150ms' }}></div>
                              <div className={`w-2.5 h-2.5 rounded-full ${isDark ? 'bg-cyan-400' : 'bg-cyan-500'} animate-bounce`} style={{ animationDelay: '300ms' }}></div>
                            </div>
                            <span className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'} animate-pulse ml-2`}>
                              SamurAI is thinking...
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
                
                <div ref={chatEndRef} />
              </div>
            </div>
          ) : (
            /* Empty State */
            <div className="flex flex-col items-center justify-center p-16 text-center">
              <div className="w-32 h-32 mb-6 flex items-center justify-center">
                <img 
                  src={isDark ? '/productSearch/darkchat.png' : '/productSearch/lightchat.png'} 
                  alt="Chat Assistant" 
                  className="w-28 h-28 object-contain"
                />
              </div>

              <h2 className={`text-xl font-bold mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                Welcome to SamurAI Product Search
              </h2>
              <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                Your dedicated cybersecurity product assistant. Describe your security needs to get personalized recommendations!
              </p>
            </div>
          )}

          {/* Input Area */}
          <div className={`p-4 border-t ${isDark ? 'border-gray-700 bg-gray-800/30' : 'border-gray-200 bg-gray-50'}`}>
            {/* Hidden file input */}
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileUpload}
              accept="image/png,image/jpeg,image/jpg,image/gif,image/webp,application/pdf,text/plain,text/log,application/json"
              className="hidden"
            />
            
            <div className="flex items-center gap-3">
              {/* File upload button */}
              <button 
                onClick={() => fileInputRef.current?.click()}
                disabled={isUploading || isLoading}
                className={`flex-shrink-0 p-2 rounded-lg transition-all ${
                  isDark 
                    ? 'hover:bg-gray-700 text-gray-400 hover:text-cyan-400' 
                    : 'hover:bg-gray-200 text-gray-500 hover:text-cyan-500'
                } disabled:opacity-50`}
                title="Upload file (images, PDF, logs)"
              >
                {isUploading ? (
                  <div className="animate-spin rounded-full h-5 w-5 border-2 border-cyan-500 border-t-transparent"></div>
                ) : (
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
                  </svg>
                )}
              </button>
              
              {/* Text input */}
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="Hi SamurAI, I need endpoint protection for healthcare compliance..."
                disabled={isLoading || isUploading}
                className={`flex-1 px-4 py-3 rounded-xl text-sm ${
                  isDark 
                    ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400 focus:border-cyan-500' 
                    : 'bg-white border-gray-300 text-gray-900 placeholder-gray-500 focus:border-cyan-500'
                } border-2 focus:outline-none focus:ring-2 focus:ring-cyan-500/20 disabled:opacity-50`}
              />
              
              {/* Send button */}
              <button 
                onClick={handleSubmit}
                disabled={isLoading || !searchQuery.trim() || isUploading}
                className="flex-shrink-0 bg-cyan-500 hover:bg-cyan-600 disabled:bg-gray-400 text-white p-3 rounded-full transition-colors disabled:cursor-not-allowed"
              >
                {isLoading ? (
                  <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent"></div>
                ) : (
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z" />
                  </svg>
                )}
              </button>
            </div>
            
            {/* Show uploaded files */}
            {uploadedFiles.length > 0 && (
              <div className="mt-3 space-y-2">
                {uploadedFiles.map((file) => (
                  <div 
                    key={file.id}
                    className={`flex items-center justify-between px-3 py-2 rounded-lg ${
                      isDark ? 'bg-gray-700/50 border border-gray-600' : 'bg-cyan-50 border border-cyan-200'
                    }`}
                  >
                    <div className="flex items-center gap-2 flex-1 min-w-0">
                      <svg className="w-4 h-4 text-cyan-500 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                      </svg>
                      <span className={`text-xs font-medium truncate ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                        {file.name}
                      </span>
                      <span className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>
                        ({(file.fileSize / 1024).toFixed(1)} KB)
                      </span>
                    </div>
                    <button
                      onClick={() => handleRemoveFile(file.id)}
                      className={`ml-2 p-1 rounded hover:bg-red-500/20 transition-colors ${
                        isDark ? 'text-gray-400 hover:text-red-400' : 'text-gray-500 hover:text-red-500'
                      }`}
                      title="Remove file"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </div>
                ))}
              </div>
            )}

            {!hasConversation && (
              <div className={`flex items-center justify-center mt-3 px-4 py-2 rounded-lg ${isDark ? 'bg-gray-800/50' : 'bg-gray-100'}`}>
                <svg className={`w-4 h-4 mr-2 ${isDark ? 'text-gray-500' : 'text-gray-500'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                </svg>
                <span className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                  🔒 SamurAI specializes in cybersecurity product recommendations
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Recommended Products Section - Outside Chat Container */}
        {recommendedProducts.length > 0 && (
          <div className={`${isDark ? 'bg-gray-800/50 border-gray-700' : 'bg-white border-gray-200'} rounded-xl border p-6`}>
            <div className="flex items-center mb-4">
              <svg className="w-5 h-5 text-cyan-500 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <circle cx="12" cy="12" r="10" strokeWidth="2" />
                <circle cx="12" cy="12" r="6" strokeWidth="2" />
                <circle cx="12" cy="12" r="2" fill="currentColor" />
              </svg>
              <h4 className={`text-sm font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>Top Matches</h4>
            </div>

            <div className={`${isDark ? 'bg-gray-900/30' : 'bg-gray-50'} rounded-lg overflow-hidden`}>
              <table className="w-full">
                <thead className={`${isDark ? 'bg-gray-800/50' : 'bg-gray-100'}`}>
                  <tr>
                    <th className={`px-4 py-2 text-left text-xs font-medium ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>Solution</th>
                    <th className={`px-4 py-2 text-right text-xs font-medium ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>Match</th>
                  </tr>
                </thead>
                <tbody>
                  {recommendedProducts.slice(0, 5).map((product, idx) => (
                    <tr 
                      key={idx} 
                      className={`border-t ${isDark ? 'border-gray-800 hover:bg-gray-800/50' : 'border-gray-200 hover:bg-gray-50'} cursor-pointer transition-colors`}
                      onClick={() => {
                        setSelectedProduct(product);
                        setIsDialogOpen(true);
                      }}
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          {product.logo ? (
                            <img 
                              src={product.logo} 
                              alt={product.name} 
                              className="w-10 h-10 object-contain rounded-lg"
                              onError={(e) => {
                                e.target.style.display = 'none';
                                e.target.nextSibling.style.display = 'flex';
                              }}
                            />
                          ) : null}
                          <div className={`w-10 h-10 rounded-lg ${product.logo ? 'hidden' : 'flex'} items-center justify-center bg-gradient-to-br from-cyan-500 to-blue-600 text-white font-bold text-sm`}>
                            {product.name.charAt(0)}
                          </div>
                          <div>
                            <h5 className={`font-semibold text-sm ${isDark ? 'text-white' : 'text-gray-900'}`}>
                              {product.name}
                            </h5>
                            <p className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                              {product.vendor || product.category}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <span className="text-cyan-500 font-bold text-sm">#{ idx + 1}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-3 mt-4">
              <button 
                onClick={() => setActiveSubTab && setActiveSubTab('topSolutions')}
                className="flex-1 bg-cyan-500 hover:bg-cyan-600 text-white font-medium py-2 px-4 rounded-lg transition-colors flex items-center justify-center text-sm"
              >
                <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <circle cx="12" cy="12" r="10" strokeWidth="2" />
                  <circle cx="12" cy="12" r="6" strokeWidth="2" />
                  <circle cx="12" cy="12" r="2" fill="currentColor" />
                </svg>
                View Top Solutions
              </button>
              <button 
                onClick={() => setActiveSubTab && setActiveSubTab('fullComparison')}
                className={`flex-1 border-2 border-cyan-500 text-cyan-500 hover:bg-cyan-50 dark:hover:bg-cyan-900/20 font-medium py-2 px-4 rounded-lg transition-colors flex items-center justify-center text-sm`}
              >
                <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 10h16M4 14h16M4 18h16" />
                </svg>
                Full Details
              </button>
            </div>
          </div>
        )}
      </div>
    );
  };

  // Render Top Solutions Tab
  const renderTopSolutionsTab = () => {
    if (!aiResponseData) return <div className={`text-center py-12 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>No data available. Start a conversation to get recommendations.</div>;

    const products = aiResponseData.display_information?.product_object?.products || [];
    const tools = aiResponseData.display_information?.integrated_tools?.tool_names || [];
    const matchPercentage = aiResponseData.display_information?.confidence_score?.match_percentage || 95;
    const badges = aiResponseData.display_information?.compliance_information?.compliance_names || [];

    // Use products if available, otherwise fall back to tool names
    const displayItems = products.length > 0 ? products : tools.map(name => ({ name }));

    if (displayItems.length === 0) {
      return <div className={`text-center py-12 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>No recommendations available yet.</div>;
    }

    // Reorder for podium effect: [1st=center, 2nd=left, 3rd=right]
    const podiumOrder = [1, 0, 2]; // Display order: 2nd, 1st, 3rd

    return (
      <div>
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center">
            <svg className="w-6 h-6 text-cyan-500 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
            </svg>
            <h3 className={`text-xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>
              Top Recommended Solutions
            </h3>
          </div>
        </div>

        {/* Podium-Style Solutions Cards */}
        <div className="flex items-start justify-center gap-6 mb-12 px-12">
          {podiumOrder.slice(0, Math.min(3, displayItems.length)).map((originalIdx) => {
            const item = displayItems[originalIdx];
            if (!item) return null;
            
            const rank = originalIdx + 1;
            const isFirst = originalIdx === 0;
            
            return (
              <div 
                key={originalIdx} 
                className="relative flex flex-col items-center"
                style={{ 
                  marginTop: isFirst ? '0' : '120px' // Elevate 1st place significantly higher
                }}
              >
                {/* Ranking Badge */}
                <div className={`w-10 h-10 rounded-full flex items-center justify-center text-white text-lg font-bold mb-4 ${
                  isFirst ? 'bg-cyan-500 shadow-lg' : 'bg-cyan-400 shadow-md'
                }`}>
                  {rank}
                </div>

                {/* Card */}
                <div 
                  className={`relative w-64 ${isDark ? 'bg-gray-800/50 border-gray-700 hover:bg-gray-800' : 'bg-white border-gray-200 hover:bg-gray-50'} rounded-2xl border p-6 transition-all cursor-pointer`}
                  style={{ 
                    boxShadow: isFirst 
                      ? '0 20px 40px -10px rgba(0, 0, 0, 0.2), 0 15px 20px -10px rgba(0, 0, 0, 0.15)'
                      : '0 15px 30px -8px rgba(0, 0, 0, 0.15), 0 10px 15px -8px rgba(0, 0, 0, 0.1)'
                  }}
                  onClick={() => {
                    if (item.id || item.name) {
                      setSelectedProduct(item);
                      setIsDialogOpen(true);
                    }
                  }}
                >
                  {/* Logo */}
                  <div className="flex justify-center mb-4">
                    {item.logo ? (
                      <div className="w-16 h-16 rounded-xl flex items-center justify-center shadow-md">
                        <img 
                          src={item.logo}
                          alt={item.name}
                          className="w-full h-full object-contain rounded-xl"
                          onError={(e) => {
                            e.target.style.display = 'none';
                            e.target.nextSibling.style.display = 'flex';
                          }}
                        />
                        <div className="w-16 h-16 rounded-xl hidden items-center justify-center text-3xl">
                          {originalIdx === 0 ? '🛡️' : originalIdx === 1 ? '🟣' : '🔷'}
                        </div>
                      </div>
                    ) : (
                      <div className="w-16 h-16 rounded-xl flex items-center justify-center text-3xl">
                        {originalIdx === 0 ? '🛡️' : originalIdx === 1 ? '🟣' : '🔷'}
                      </div>
                    )}
                  </div>

                  {/* Solution Name */}
                  <h4 className={`text-center text-base font-bold mb-1 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                    {item.name}
                  </h4>
                  <p className={`text-center text-xs mb-4 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                    {item.vendor || item.category || 'Cybersecurity Solution'}
                  </p>

                  {/* Match Percentage */}
                  <div className="text-center mb-4">
                    <span className="text-3xl font-bold text-cyan-500">{item.matchScore || (matchPercentage - originalIdx)}%</span>
                  </div>

                  {/* Compliance Badges - use product-specific or global badges */}
                  {((item.compliance_support && item.compliance_support.length > 0) ? item.compliance_support : badges).length > 0 && (
                    <div className="flex flex-wrap justify-center gap-1.5 mb-4">
                      {((item.compliance_support && item.compliance_support.length > 0) ? item.compliance_support : badges).slice(0, 3).map((badge, i) => (
                        <span key={i} className={`px-2.5 py-0.5 rounded text-[10px] font-medium ${isDark ? 'bg-gray-700 text-gray-300' : 'bg-gray-100 text-gray-700'}`}>
                          {badge}
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Select Product Button */}
                  <button 
                    onClick={(e) => {
                      e.stopPropagation();
                      handleSelectProduct(item);
                    }}
                    disabled={isProductSelected(item)}
                    className={`w-full text-xs font-semibold py-2 rounded-lg transition-colors ${
                      isProductSelected(item)
                        ? 'bg-green-500 text-white cursor-not-allowed'
                        : 'bg-cyan-500 hover:bg-cyan-600 text-white'
                    }`}
                  >
                    {isProductSelected(item) ? '✓ Selected' : 'Select Product'}
                  </button>
                </div>

                {/* Shadow Platform at Bottom */}
                <div className="mt-6 w-full h-20 relative flex items-center justify-center">
                  <div 
                    className="rounded-full" 
                    style={{ 
                      width: isFirst ? '220px' : '200px',
                      height: isFirst ? '40px' : '35px',
                      background: isFirst
                        ? 'radial-gradient(ellipse at center, rgba(6, 182, 212, 0.25) 0%, rgba(6, 182, 212, 0.15) 30%, rgba(0, 0, 0, 0.1) 50%, transparent 80%)'
                        : 'radial-gradient(ellipse at center, rgba(6, 182, 212, 0.2) 0%, rgba(6, 182, 212, 0.1) 30%, rgba(0, 0, 0, 0.08) 50%, transparent 80%)',
                      filter: 'blur(12px)'
                    }}
                  ></div>
                </div>
              </div>
            );
          })}
        </div>

        {/* View Full Comparison and Export Buttons */}
        <div className="flex justify-center gap-4">
          <button 
            onClick={() => setActiveSubTab && setActiveSubTab('fullComparison')}
            className={`px-6 py-2 rounded-lg border-2 font-medium transition-colors ${isDark ? 'bg-gray-800 border-gray-700 text-white hover:bg-gray-700' : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-50'}`}
          >
            View Full Comparison
          </button>
          <button 
            onClick={handleExportToCSV}
            className={`inline-flex items-center px-6 py-2 rounded-lg text-sm font-medium border ${isDark ? 'bg-gray-800 border-gray-700 text-white hover:bg-gray-700' : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-50'} transition-colors`}
          >
            <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
            Export Results
          </button>
        </div>
      </div>
    );
  };

  // Render Full Comparison Tab
  const renderFullComparisonTab = () => {
    // Use recommended products from state if available, otherwise fall back to aiResponseData
    let displayItems = [];
    let matchPercentage = 95;
    let badges = [];

    if (recommendedProducts && recommendedProducts.length > 0) {
      // Use products from AI chat recommendations
      displayItems = recommendedProducts;
      console.log('📊 Full Comparison using recommendedProducts:', displayItems.length);
    } else if (aiResponseData) {
      // Fall back to aiResponseData
      const products = aiResponseData.display_information?.product_object?.products || [];
      const tools = aiResponseData.display_information?.integrated_tools?.tool_names || [];
      matchPercentage = aiResponseData.display_information?.confidence_score?.match_percentage || 95;
      badges = aiResponseData.display_information?.compliance_information?.compliance_names || [];
      
      // Use products if available, otherwise fall back to tool names
      displayItems = products.length > 0 ? products : tools.map(name => ({ name }));
      console.log('📊 Full Comparison using aiResponseData:', displayItems.length);
    }
    
    if (!displayItems || displayItems.length === 0) {
      return (
        <div className={`text-center py-12 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
          <svg className="w-16 h-16 mx-auto mb-4 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
          </svg>
          <p className="text-lg font-medium mb-2">No products to compare</p>
          <p className="text-sm">Start a conversation and get product recommendations to see the full comparison.</p>
        </div>
      );
    }

    return (
      <div>
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center">
            <svg className="w-6 h-6 text-cyan-500 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
            </svg>
            <h3 className={`text-xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>
              Business Solutions Recommendations
            </h3>
          </div>

          {/* Right Side: Export Button */}
          <div className="flex items-center gap-3">
            <button 
              onClick={handleExportToCSV}
              className={`inline-flex items-center px-4 py-2 rounded-lg text-sm font-medium border ${isDark ? 'bg-gray-800 border-gray-700 text-white hover:bg-gray-700' : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-50'} transition-colors`}
            >
              <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
              </svg>
              Export Results
            </button>
          </div>
        </div>

        {/* Subtitle */}
        <p className={`text-sm mb-6 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
          Tailored for Healthcare • Large Organization (500+ employees) • Cloud-First
        </p>

        {/* Table */}
        <div className={`${isDark ? 'bg-gray-800/50 border-gray-700' : 'bg-white border-gray-200'} rounded-2xl border overflow-hidden shadow-lg`}>
          <table className="w-full">
            <thead className={`${isDark ? 'bg-gray-700/30' : 'bg-gray-50'}`}>
              <tr className="border-b ${isDark ? 'border-gray-700' : 'border-gray-200'}">
                <th className={`px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
                  <input type="checkbox" className="w-4 h-4 rounded border-gray-300" />
                </th>
                <th className={`px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
                  Solution
                </th>
                <th className={`px-6 py-4 text-center text-xs font-semibold uppercase tracking-wider ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
                  Match Score
                </th>
                <th className={`px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
                  Use Cases
                </th>
                <th className={`px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
                  Tags
                </th>
                <th className={`px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
                  Deployment & Cost
                </th>
                <th className={`px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className={`${isDark ? 'divide-gray-700' : 'divide-gray-200'} divide-y`}>
              {displayItems.slice(0, 5).map((item, idx) => (
                <tr key={idx} className={`${isDark ? 'hover:bg-gray-700/20' : 'hover:bg-gray-50'} transition-colors cursor-pointer`}
                  onClick={() => {
                    if (item.id || item.name) {
                      setSelectedProduct(item);
                      setIsDialogOpen(true);
                    }
                  }}
                >
                  <td className="px-6 py-5">
                    <input 
                      type="checkbox" 
                      className="w-4 h-4 rounded border-gray-300" 
                      onClick={(e) => e.stopPropagation()}
                    />
                  </td>
                  <td className="px-6 py-5">
                    <div className="flex items-center gap-4">
                      {item.logo ? (
                        <div className="w-12 h-12 rounded-xl flex items-center justify-center shadow-md">
                          <img 
                            src={item.logo}
                            alt={item.name}
                            className="w-full h-full object-contain rounded-xl"
                            onError={(e) => {
                              e.target.style.display = 'none';
                              e.target.nextSibling.style.display = 'flex';
                            }}
                          />
                          <div className="w-12 h-12 rounded-xl hidden items-center justify-center bg-gradient-to-br from-cyan-500 to-blue-600 text-white font-bold">
                            {item.name.charAt(0)}
                          </div>
                        </div>
                      ) : (
                        <div className="w-12 h-12 rounded-xl flex items-center justify-center bg-gradient-to-br from-cyan-500 to-blue-600 text-white font-bold">
                          {item.name.charAt(0)}
                        </div>
                      )}
                      <div>
                        <h4 className={`font-bold text-sm ${isDark ? 'text-white' : 'text-gray-900'}`}>{item.name}</h4>
                        <p className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                          {item.vendor || item.category || 'Cybersecurity Solution'}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-5 text-center">
                    <div className="inline-block">
                      <span className="text-3xl font-bold text-cyan-500">{item.matchScore || matchPercentage - idx}%</span>
                    </div>
                  </td>
                  <td className="px-6 py-5">
                    <div className={`text-xs space-y-1.5 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                      {((item.use_cases || []).slice(0, 4)).map((useCase, i) => (
                        <div key={i} className="flex items-start">
                          <span className="mr-2">•</span>
                          <span>{useCase}</span>
                        </div>
                      ))}
                      {(item.use_cases || []).length > 4 && (
                        <div className="text-cyan-500 font-medium cursor-pointer hover:underline">
                          +{(item.use_cases || []).length - 4} more use cases
                        </div>
                      )}
                      {(!item.use_cases || item.use_cases.length === 0) && (
                        <span className={`text-xs italic ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>No use cases listed</span>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-5">
                    <div className="flex flex-wrap gap-1.5">
                      {((item.tags || []).slice(0, 5)).map((tag, i) => (
                        <span key={i} className={`px-2.5 py-1 rounded-full text-xs font-medium ${isDark ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30' : 'bg-cyan-50 text-cyan-700 border border-cyan-200'}`}>
                          #{tag}
                        </span>
                      ))}
                      {(!item.tags || item.tags.length === 0) && (
                        <span className={`text-xs italic ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>No tags</span>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-5">
                    <div className={`text-xs space-y-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                      {item.deployment_type && (
                        <div className="flex flex-col">
                          <span className={`text-[10px] uppercase font-semibold ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>Deployment</span>
                          <span className="font-medium">{item.deployment_type}</span>
                        </div>
                      )}
                      {item.cost_tier && (
                        <div className="flex flex-col">
                          <span className={`text-[10px] uppercase font-semibold ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>Cost Tier</span>
                          <span className="font-medium">{item.cost_tier}</span>
                        </div>
                      )}
                      {item.pricing_model && (
                        <div className="flex flex-col">
                          <span className={`text-[10px] uppercase font-semibold ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>Pricing</span>
                          <span className="font-medium">{item.pricing_model}</span>
                        </div>
                      )}
                      {!item.deployment_type && !item.cost_tier && !item.pricing_model && (
                        <span className={`text-xs italic ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>No data available</span>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-5">
                    <div className="flex flex-col gap-2">
                      <button 
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedProduct(item);
                          setIsDialogOpen(true);
                        }}
                        className={`px-4 py-2 text-xs font-medium rounded-lg border-2 flex items-center justify-center ${isDark ? 'border-gray-600 text-gray-300 hover:bg-gray-700' : 'border-gray-300 text-gray-700 hover:bg-gray-50'} transition-colors`}
                      >
                        <svg className="w-4 h-4 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                        </svg>
                        View Details
                      </button>
                      <button className="px-4 py-2 text-xs font-semibold rounded-lg bg-gray-900 text-white hover:bg-gray-800 transition-colors flex items-center justify-center">
                        <svg className="w-4 h-4 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 15a4 4 0 004 4h9a5 5 0 10-.1-9.999 5.002 5.002 0 10-9.78 2.096A4.001 4.001 0 003 15z" />
                        </svg>
                        Cloud Demo
                      </button>
                      <button 
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSelectProduct(item);
                        }}
                        disabled={isProductSelected(item)}
                        className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors ${
                          isProductSelected(item)
                            ? 'bg-green-500 text-white cursor-not-allowed'
                            : 'bg-cyan-500 text-white hover:bg-cyan-600'
                        }`}
                      >
                        {isProductSelected(item) ? '✓ Selected' : 'Select Product'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  return (
    <>
      <div>
        {activeSubTab === 'conversations' && renderConversationsTab()}
        {activeSubTab === 'topSolutions' && renderTopSolutionsTab()}
        {activeSubTab === 'fullComparison' && renderFullComparisonTab()}
      </div>
      
      {/* Product Details Dialog */}
      <ProductDetailsDialog 
        isOpen={isDialogOpen}
        onClose={() => setIsDialogOpen(false)}
        product={selectedProduct}
        aiData={aiResponseData}
        onSelectProduct={() => {
          if (selectedProduct) {
            handleSelectProduct(selectedProduct);
          }
        }}
      />

    </>
  );
};

export default ProductSearchAssistant;
