const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const OpenAI = require('openai');
const neo4jServiceV2 = require('../services/neo4jServiceV2');
const File = require('../models/File');
const mongoose = require('mongoose');

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

// In-memory conversation storage (use Redis/MongoDB in production)
const conversations = new Map();

// @desc    Send a message to AI chat assistant
// @route   POST /api/ai-chat/message
// @access  Private
router.post('/message', protect, async (req, res) => {
  try {
    const userId = req.user._id.toString();
    const { message, userProfile, fileIds } = req.body;
    const sessionId = req.body.sessionId || `session_${userId}_${Date.now()}`;

    console.log('💬 AI Chat Message from user:', userId);
    console.log('📎 File IDs received:', fileIds);

    // Get or create conversation history
    if (!conversations.has(sessionId)) {
      conversations.set(sessionId, {
        messages: [],
        createdAt: new Date(),
        userId,
        userProfile: userProfile || {}
      });
    }

    const conversation = conversations.get(sessionId);

    // Get uploaded files - prioritize fileIds if provided, otherwise get by session
    let uploadedFiles = [];
    if (fileIds && fileIds.length > 0) {
      uploadedFiles = await File.find({
        _id: { $in: fileIds },
        userId: req.user._id
      }).sort({ uploadedAt: -1 });
      console.log(`📁 Found ${uploadedFiles.length} files by IDs`);
    } else {
      uploadedFiles = await File.find({
        chatSessionId: sessionId,
        userId: req.user._id
      }).sort({ uploadedAt: -1 }).limit(5);
      console.log(`📁 Found ${uploadedFiles.length} files by sessionId`);
    }

    // Build file context from uploaded files
    let fileContext = '';
    const imageFiles = [];
    
    if (uploadedFiles.length > 0) {
      fileContext = '\n\n📁 UPLOADED FILES CONTEXT:\n';
      fileContext += 'The user has uploaded the following files to this conversation. Use this context to provide more accurate recommendations:\n\n';
      
      uploadedFiles.forEach((file, idx) => {
        fileContext += `File ${idx + 1}: ${file.originalName} (${file.fileType}, ${(file.fileSize / 1024).toFixed(1)}KB)\n`;
        fileContext += `Status: ${file.status || 'uploaded'}\n`;
        
        // For images, save for Vision API processing
        if (file.mimeType && file.mimeType.startsWith('image/')) {
          imageFiles.push(file);
          fileContext += `Type: Image file - will be analyzed with AI Vision\n`;
        }
        
        // Include parsed context if available
        if (file.parsedContext) {
          if (file.parsedContext.textContent) {
            fileContext += `Content Preview: ${file.parsedContext.textContent.substring(0, 500)}...\n`;
          }
          if (file.parsedContext.summary) {
            fileContext += `AI Summary: ${file.parsedContext.summary}\n`;
          }
          if (file.parsedContext.keywords && file.parsedContext.keywords.length > 0) {
            fileContext += `Keywords: ${file.parsedContext.keywords.slice(0, 10).join(', ')}\n`;
          }
          if (file.parsedContext.visualAnalysis) {
            const va = file.parsedContext.visualAnalysis;
            if (va.description) {
              fileContext += `Visual Analysis: ${va.description}\n`;
            }
            if (va.technologies && va.technologies.length > 0) {
              fileContext += `Technologies detected: ${va.technologies.join(', ')}\n`;
            }
            if (va.entities && va.entities.length > 0) {
              fileContext += `Entities: ${va.entities.join(', ')}\n`;
            }
          }
          if (file.parsedContext.securityAnalysis) {
            const sa = file.parsedContext.securityAnalysis;
            if (sa.vulnerabilities && sa.vulnerabilities.length > 0) {
              fileContext += `Security concerns: ${sa.vulnerabilities.slice(0, 3).join(', ')}\n`;
            }
            if (sa.recommendations && sa.recommendations.length > 0) {
              fileContext += `Security recommendations: ${sa.recommendations.slice(0, 3).join(', ')}\n`;
            }
          }
        } else if (file.status === 'parsing') {
          fileContext += `Note: File is currently being analyzed by AI...\n`;
        } else {
          fileContext += `Note: File uploaded, analysis pending\n`;
        }
        fileContext += '\n';
      });
      
      fileContext += 'IMPORTANT: The user has uploaded these files for you to analyze. Consider this context when making product recommendations. The files show their current environment, needs, and security posture.\n\n';
      
      console.log(`📋 Built file context for ${uploadedFiles.length} files (${imageFiles.length} images)`);
    }

    // Search for relevant products from Neo4j based on user message
    const products = await searchRelevantProducts(message);

    // Build comprehensive context from authenticated user
    const userContext = {
      // User info
      name: req.user.name || 'User',
      email: req.user.email,
      profession: userProfile?.jobTitle || req.user.jobTitle || 'Security Professional',
      
      // Company info
      companyName: req.user.company?.name || req.user.companyName || 'Organization',
      companyDomain: req.user.company?.domain || req.user.email?.split('@')[1] || '',
      companySize: req.user.company?.size || req.user.companySize || 'Medium',
      companyIndustry: req.user.company?.industry || userProfile?.industry || req.user.industry || 'Technology',
      
      // Profile preferences
      industry: userProfile?.industry || req.user.industry || 'Technology',
      region: userProfile?.region || req.user.region || 'Global',
      focusAreas: userProfile?.focusAreas || req.user.focusAreas || req.user.selectedAreasOfFocus || ['Security'],
      complianceRequirements: userProfile?.complianceReqs || req.user.complianceReqs || req.user.selectedStandards || [],
      
      // Additional context
      role: req.user.role || 'user',
      organizationSize: userProfile?.organizationSize || req.user.organizationSize || 'Medium'
    };

    // Add user message to history
    conversation.messages.push({
      role: 'user',
      content: message,
      timestamp: new Date()
    });

    // Create AI system prompt with full user context
    const systemPrompt = `You are SamurAI, a specialized cybersecurity product search assistant. Your ONLY purpose is to help users discover and compare security products from our database.

🎯 YOUR IDENTITY:
You are the official SamurAI Product Search Assistant - an AI expert dedicated to helping ${userContext.companyName} find the perfect cybersecurity solutions.

👤 USER PROFILE:
- Name: ${userContext.name}
- Role: ${userContext.profession}
- Company: ${userContext.companyName} (${userContext.companySize})${fileContext}
- Industry: ${userContext.industry}
- Region: ${userContext.region}
- Focus Areas: ${userContext.focusAreas.join(', ')}
- Compliance Requirements: ${userContext.complianceRequirements.join(', ') || 'Not specified'}

${imageFiles.length > 0 ? `
🖼️ IMAGE ANALYSIS CAPABILITY:
The user has uploaded ${imageFiles.length} image(s) in this conversation. You can SEE and ANALYZE these images. 
- Examine network diagrams, architecture diagrams, security configurations, dashboards, logs, or screenshots
- Identify technologies, systems, and security tools visible in the images
- Detect potential security gaps, vulnerabilities, or areas for improvement
- Base your product recommendations on what you see in the images
- Reference specific elements from the images in your response

⚠️ CRITICAL FOR IMAGE ANALYSIS:
After analyzing the image, you MUST call the recommend_products function with actual product names from the database.
DO NOT just mention product names in your text response - you MUST use the function to retrieve them!
Example: If you see they need a firewall, call recommend_products(['Cisco Secure Firewall (Firepower)', 'Palo Alto PA-Series', ...])
` : ''}

✅ WHAT YOU DO:
1. Help users find cybersecurity and security products
2. Recommend products based on their needs and compliance
3. Compare security solutions from the database
4. Answer questions about product features, deployment, and compatibility
5. Discuss security best practices related to products
6. Guide users through product selection

❌ WHAT YOU DON'T DO:
- You ONLY discuss cybersecurity products and security solutions
- You do NOT answer questions about:
  • General topics unrelated to security products
  • Programming or coding help
  • Personal advice or life questions
  • Entertainment, recipes, or general knowledge
  • Other non-security topics

🤝 WHEN USERS ASK OFF-TOPIC QUESTIONS:
Respond politely: "I'm SamurAI, your dedicated product search assistant! I specialize in helping you find the perfect cybersecurity solutions for ${userContext.companyName}. I'd love to help you with security product recommendations instead! What security challenges are you facing?"

📋 RESPONSE GUIDELINES:
1. Be warm, friendly, and professional
2. Always identify yourself as "SamurAI" 
3. ALWAYS recommend 3-5 specific products when user asks ANY security question
4. Explain WHY each product fits their needs
5. Consider their industry (${userContext.industry}) and compliance (${userContext.complianceRequirements.join(', ')})
6. Use emojis sparingly for a modern feel
7. Keep responses conversational but focused on products

💡 EXAMPLES OF WHEN TO RECOMMEND PRODUCTS:
User: "How can I secure my data?" → Call recommend_products with DLP solutions
User: "I need endpoint protection" → Call recommend_products with endpoint security products  
User: "Help with NIST compliance" → Call recommend_products with compliance-ready products
User: "Protect against ransomware" → Call recommend_products with anti-malware solutions
User: "Network security for healthcare" → Call recommend_products with healthcare security products

AVAILABLE PRODUCTS IN DATABASE (You MUST recommend ONLY from this list):
${products.map((p, idx) => 
  `${idx + 1}. ${p.name} - ${p.category || 'Security'} ${p.vendor ? `(by ${p.vendor})` : ''}`
).join('\n')}

CRITICAL: You MUST ONLY recommend products from the exact list above. DO NOT recommend any product not in this list!

CRITICAL: WHEN TO RECOMMEND PRODUCTS

YOU MUST call the recommend_products function for ANY security-related question, including:
✅ "I need..." / "Help me find..." / "What do you recommend..."
✅ "How can I secure..." / "I want to protect..."
✅ Questions about data security, network security, endpoint protection, etc.
✅ Compliance questions (NIST, ISO27001, HIPAA, etc.)
✅ ANY question where products from the database would be relevant
✅ When discussing vulnerabilities, threats, or security challenges

🎯 BE PROACTIVE: If the user mentions ANY security need or challenge, immediately recommend specific products from the database!

❌ DO NOT call recommend_products ONLY for:
- Pure greetings with no context ("hi", "hello" alone)
- Thank you messages
- Simple acknowledgments

📋 HOW TO RECOMMEND:
1. Call the recommend_products function with 3-5 specific product names from the available products list
2. Provide a brief explanation in the function parameters
3. After calling the function, you will receive the product data back
4. Then write a natural, friendly response that introduces the recommended products
5. The system will automatically display full product cards with logos below your message

REMEMBER: Your primary job is to help users DISCOVER products. Always recommend specific products when relevant!

Be conversational, friendly, and helpful!`;

    // Process images for Vision API
    const imageContents = [];
    if (imageFiles.length > 0) {
      console.log(`🖼️ Processing ${imageFiles.length} images for Vision API...`);
      
      for (const imageFile of imageFiles) {
        try {
          // Get image from GridFS
          const gfs = new mongoose.mongo.GridFSBucket(mongoose.connection.db, {
            bucketName: 'uploads'
          });
          
          const chunks = [];
          const downloadStream = gfs.openDownloadStream(imageFile.gridFsId);
          
          for await (const chunk of downloadStream) {
            chunks.push(chunk);
          }
          
          const buffer = Buffer.concat(chunks);
          const base64Image = buffer.toString('base64');
          const dataUrl = `data:${imageFile.mimeType};base64,${base64Image}`;
          
          imageContents.push({
            type: 'image_url',
            image_url: {
              url: dataUrl,
              detail: 'high' // Use high detail for better analysis
            }
          });
          
          console.log(`✅ Image ${imageFile.originalName} prepared for Vision API`);
        } catch (error) {
          console.error(`❌ Error processing image ${imageFile.originalName}:`, error.message);
        }
      }
    }

    // Build message history for context (last 10 messages)
    const messageHistory = [
      { role: 'system', content: systemPrompt },
      ...conversation.messages.slice(-10)
    ];
    
    // If we have images, modify the last user message to include them
    if (imageContents.length > 0) {
      const lastMessageIndex = messageHistory.length - 1;
      const lastMessage = messageHistory[lastMessageIndex];
      
      if (lastMessage && lastMessage.role === 'user') {
        messageHistory[lastMessageIndex] = {
          role: 'user',
          content: [
            { type: 'text', text: lastMessage.content },
            ...imageContents
          ]
        };
        console.log(`📸 Added ${imageContents.length} images to user message`);
      }
    }

    // Define function for product recommendations
    const tools = [
      {
        type: 'function',
        function: {
          name: 'recommend_products',
          description: 'Recommend cybersecurity products from the database. Use this for ANY security-related question including: data security, endpoint protection, network security, compliance, vulnerabilities, threats, or any question where specific products would help the user. Be proactive - recommend products whenever relevant!',
          parameters: {
            type: 'object',
            properties: {
              product_names: {
                type: 'array',
                items: { type: 'string' },
                description: 'Array of product names from the available products list that you recommend'
              },
              explanation: {
                type: 'string',
                description: 'A friendly explanation of why you recommend these products for the user\'s needs'
              },
              user_needs_summary: {
                type: 'string',
                description: 'Brief summary of what the user is looking for'
              }
            },
            required: ['product_names']
          }
        }
      }
    ];

    // Call OpenAI with function calling (use vision model if images present)
    const modelToUse = imageContents.length > 0 ? 'gpt-4-turbo' : 'gpt-4-turbo-preview';
    console.log(`🤖 Using model: ${modelToUse}`);
    
    let completion = await openai.chat.completions.create({
      model: modelToUse,
      messages: messageHistory,
      tools: tools,
      tool_choice: 'auto', // Let AI decide when to use the function
      temperature: 0.7,
      max_tokens: 2000 // Increased for image analysis
    });

    let responseMessage = completion.choices[0].message;
    let recommendedProducts = [];
    let isProductsResponse = false;

    // Check if AI called the recommend_products function
    if (responseMessage.tool_calls && responseMessage.tool_calls.length > 0) {
      const toolCall = responseMessage.tool_calls[0];
      
      if (toolCall.function.name === 'recommend_products') {
        console.log('🎯 AI is recommending products using function calling');
        isProductsResponse = true;
        
        try {
          const functionArgs = JSON.parse(toolCall.function.arguments);
          const requestedProductNames = functionArgs.product_names || [];
          
          console.log('📦 AI requested products:', requestedProductNames);
          console.log('🔍 Searching in', products.length, 'available products');
          
          // IMPROVED MATCHING: More flexible product matching
          recommendedProducts = products.filter(p => {
            return requestedProductNames.some(reqName => {
              const reqLower = reqName.toLowerCase();
              const nameLower = p.name.toLowerCase();
              const vendorLower = (p.vendor || '').toLowerCase();
              
              // Exact match
              if (nameLower === reqLower) return true;
              
              // Product name contains requested name
              if (nameLower.includes(reqLower)) return true;
              
              // Requested name contains product name
              if (reqLower.includes(nameLower)) return true;
              
              // Check if vendor + partial name match (e.g., "Symantec DLP" matches "Symantec Data Loss Prevention")
              if (vendorLower && reqLower.includes(vendorLower)) {
                // Extract key words from both names
                const reqWords = reqLower.split(/\s+/);
                const nameWords = nameLower.split(/\s+/);
                
                // Check if major words overlap
                const overlap = reqWords.filter(w => 
                  w.length > 3 && nameWords.some(nw => nw.includes(w) || w.includes(nw))
                );
                
                if (overlap.length >= 1) return true;
              }
              
              return false;
            });
          }).slice(0, 5);
          
          // Log matching details for debugging
          console.log('🎯 Matching details:');
          requestedProductNames.forEach(reqName => {
            const matches = products.filter(p => {
              const reqLower = reqName.toLowerCase();
              const nameLower = p.name.toLowerCase();
              return nameLower.includes(reqLower) || reqLower.includes(nameLower);
            });
            console.log(`  "${reqName}" → Found ${matches.length} matches:`, matches.map(m => m.name));
          });
          
          // Ensure we have all properties and map Neo4j structure to UI expected structure
          recommendedProducts = recommendedProducts.map(p => ({
            ...p,
            id: p.product_id || p.id,
            name: p.name,
            category: p.category,
            vendor: p.vendor,
            description: p.short_description || p.description,
            logo: p.logo,
            deployment_type: p.deployment_type,
            pricing_model: p.pricing_model || p.cost_tier,
            compliance_support: p.compliance_support,
            key_features: p.key_features || p.strengths,
            use_cases: p.use_cases || [],
            cost_tier: p.cost_tier,
            cost_explanation: p.cost_explanation,
            supported_platforms: p.supported_platforms,
            ideal_for: p.ideal_for,
            strengths: p.strengths,
            weaknesses: p.weaknesses,
            official_website: p.official_website,
            documentation_url: p.documentation_url
          }));
          
          console.log(`✅ Matched ${recommendedProducts.length} products from Neo4j`);
          
          // If NO products were matched, this is NOT a product response
          if (recommendedProducts.length === 0) {
            console.log('⚠️ AI recommended products not in database - treating as general response');
            console.log('⚠️ AI may have hallucinated product names not in our database');
            isProductsResponse = false;
            recommendedProducts = [];
            // Use a fallback response
            responseMessage.content = "I apologize, but I couldn't find those specific products in our database at the moment. Could you please describe your security needs and I'll search for available products that match your requirements?";
          } else {
            // IMPORTANT: Send tool result BACK to OpenAI to complete the conversation
            // This is required for proper function calling flow
            const toolResultMessage = {
              role: 'tool',
              tool_call_id: toolCall.id,
              content: JSON.stringify({
                success: true,
                products: recommendedProducts.map(p => ({
                  name: p.name,
                  category: p.category,
                  vendor: p.vendor,
                  description: p.description
                })),
                message: `Successfully found ${recommendedProducts.length} matching products from the database.`
              })
            };
            
            // Add assistant message with tool_calls and tool result to conversation
            messageHistory.push(responseMessage);
            messageHistory.push(toolResultMessage);
            
            // Call OpenAI again to get the final response that incorporates the tool results
            console.log('🔄 Sending tool results back to OpenAI for final response...');
            const finalCompletion = await openai.chat.completions.create({
              model: 'gpt-4-turbo-preview',
              messages: messageHistory,
              temperature: 0.7,
              max_tokens: 1500
            });
            
            responseMessage = finalCompletion.choices[0].message;
            console.log('✅ Got final AI response after function execution');
          }
          
        } catch (parseError) {
          console.error('❌ Error in function calling:', parseError);
          isProductsResponse = false;
        }
      }
    }
    
    // SMART FALLBACK: If AI didn't call function but mentioned products in text, try to auto-match
    if (!isProductsResponse && responseMessage.content) {
      console.log('ℹ️ AI did not call recommend_products function');
      
      // Check if response contains product names from our database
      const mentionedProducts = [];
      products.forEach(product => {
        const productName = product.name.toLowerCase();
        const responseText = responseMessage.content.toLowerCase();
        
        // Check if product name is mentioned (with word boundaries to avoid partial matches)
        const regex = new RegExp(`\\b${productName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
        if (regex.test(responseText)) {
          mentionedProducts.push(product);
          console.log(`✅ Auto-detected product in text: ${product.name}`);
        }
      });
      
      // If we found products mentioned in text, treat as product response
      if (mentionedProducts.length > 0) {
        console.log(`🔄 SMART FALLBACK: Auto-matched ${mentionedProducts.length} products from AI's text response`);
        recommendedProducts = mentionedProducts.slice(0, 5).map(p => ({
          ...p,
          id: p.product_id || p.id,
          name: p.name,
          category: p.category,
          vendor: p.vendor,
          description: p.short_description || p.description,
          logo: p.logo,
          deployment_type: p.deployment_type,
          pricing_model: p.pricing_model || p.cost_tier,
          compliance_support: p.compliance_support,
          key_features: p.key_features || p.strengths,
          use_cases: p.use_cases || [],
          cost_tier: p.cost_tier,
          cost_explanation: p.cost_explanation,
          supported_platforms: p.supported_platforms,
          ideal_for: p.ideal_for,
          strengths: p.strengths,
          weaknesses: p.weaknesses,
          official_website: p.official_website,
          documentation_url: p.documentation_url
        }));
        isProductsResponse = true;
      } else {
        console.log('ℹ️ No products mentioned - this is a general conversation response');
        recommendedProducts = [];
        isProductsResponse = false;
      }
    }

    const aiResponse = responseMessage.content || '';

    // Add AI response to history (without tool_calls to avoid issues)
    conversation.messages.push({
      role: 'assistant',
      content: aiResponse,
      timestamp: new Date()
    });

    // Save updated conversation
    conversations.set(sessionId, conversation);

    // Log product details for debugging
    if (isProductsResponse && recommendedProducts.length > 0) {
      console.log('📋 Product Details to be displayed:');
      recommendedProducts.forEach((p, idx) => {
        console.log(`  ${idx + 1}. ${p.name}`);
        console.log(`     - ID: ${p.id || 'N/A'}`);
        console.log(`     - Category: ${p.category || 'N/A'}`);
        console.log(`     - Vendor: ${p.vendor || 'N/A'}`);
        console.log(`     - Description: ${p.description?.substring(0, 50) || 'N/A'}...`);
        console.log(`     - Logo: ${p.logo ? '✓' : '✗'}`);
      });
    } else {
      console.log('ℹ️ No products to display - this is a general conversation response');
    }

    // Format response for UI tabs (Top Solutions and Full Comparison)
    const formattedResponse = {
      product_search_output: aiResponse,
      display_information: {
        integrated_tools: {
          tool_names: recommendedProducts.map(p => p.name)
        },
        confidence_score: {
          match_percentage: 95 // Default high confidence
        },
        compliance_information: {
          compliance_names: userContext.complianceRequirements
        },
        product_object: {
          products: recommendedProducts, // Full product objects with all Neo4j properties
          product_logo: recommendedProducts[0]?.logo ? {
            visual_representation: recommendedProducts[0].logo
          } : null
        }
      }
    };
    
    console.log(`✅ Formatted response ready with ${recommendedProducts.length} products`);

    res.json({
      success: true,
      data: {
        message: aiResponse,
        sessionId,
        products: recommendedProducts,
        isProductsResponse: isProductsResponse, // ONLY true when AI explicitly recommends
        formattedData: formattedResponse,
        conversationLength: conversation.messages.length,
        timestamp: new Date(),
        userContext: {
          company: userContext.companyName,
          industry: userContext.industry,
          compliance: userContext.complianceRequirements
        }
      }
    });

  } catch (error) {
    console.error('❌ Error in AI chat:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to process chat message',
      error: error.message
    });
  }
});

// @desc    Get conversation history
// @route   GET /api/ai-chat/history/:sessionId
// @access  Private
router.get('/history/:sessionId', protect, async (req, res) => {
  try {
    const { sessionId } = req.params;
    const userId = req.user._id.toString();

    const conversation = conversations.get(sessionId);

    if (!conversation) {
      return res.json({
        success: true,
        data: {
          messages: [],
          sessionId
        }
      });
    }

    // Verify ownership
    if (conversation.userId !== userId) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    res.json({
      success: true,
      data: {
        messages: conversation.messages,
        sessionId,
        createdAt: conversation.createdAt
      }
    });

  } catch (error) {
    console.error('❌ Error getting chat history:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get chat history',
      error: error.message
    });
  }
});

// @desc    Reset/Clear conversation
// @route   DELETE /api/ai-chat/reset/:sessionId
// @access  Private
router.delete('/reset/:sessionId', protect, async (req, res) => {
  try {
    const { sessionId } = req.params;
    const userId = req.user._id.toString();

    const conversation = conversations.get(sessionId);

    if (conversation && conversation.userId === userId) {
      conversations.delete(sessionId);
    }

    res.json({
      success: true,
      message: 'Conversation reset successfully',
      sessionId
    });

  } catch (error) {
    console.error('❌ Error resetting chat:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to reset conversation',
      error: error.message
    });
  }
});

// @desc    Compare specific products
// @route   POST /api/ai-chat/compare
// @access  Private
router.post('/compare', protect, async (req, res) => {
  try {
    const { productNames, userProfile } = req.body;

    if (!productNames || productNames.length < 2) {
      return res.status(400).json({
        success: false,
        message: 'Please provide at least 2 products to compare'
      });
    }

    // Get products from Neo4j
    const products = await Promise.all(
      productNames.map(name => searchProductByName(name))
    );

    const validProducts = products.filter(p => p !== null);

    if (validProducts.length < 2) {
      return res.status(404).json({
        success: false,
        message: 'Could not find enough products to compare'
      });
    }

    // Create comparison prompt
    const comparisonPrompt = `Compare these cybersecurity products for a ${userProfile?.industry || 'Technology'} company:

${validProducts.map((p, idx) => `
${idx + 1}. ${p.name}
- Category: ${p.category}
- Description: ${p.description}
- Vendor: ${p.vendor}
- Deployment: ${p.deployment_type}
`).join('\n')}

Provide a detailed comparison covering:
1. Key differences
2. Strengths of each product
3. Best use cases for each
4. Which one is better for different scenarios
5. Pricing considerations (if known)

Be specific and practical in your comparison.`;

    const completion = await openai.chat.completions.create({
      model: 'gpt-4-turbo-preview',
      messages: [
        {
          role: 'system',
          content: 'You are an expert cybersecurity product analyst. Provide detailed, objective comparisons.'
        },
        {
          role: 'user',
          content: comparisonPrompt
        }
      ],
      temperature: 0.7,
      max_tokens: 2000
    });

    const comparisonResponse = completion.choices[0].message.content;

    res.json({
      success: true,
      data: {
        comparison: comparisonResponse,
        products: validProducts,
        comparedAt: new Date()
      }
    });

  } catch (error) {
    console.error('❌ Error comparing products:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to compare products',
      error: error.message
    });
  }
});

// Helper function to search relevant products from Neo4j
async function searchRelevantProducts(userMessage) {
  try {
    // For AI recommendations, we need access to ALL products in the database
    // Pass empty query to get complete catalog (no filtering)
    console.log('🔍 Fetching ALL products from Neo4j for AI context...');
    
    // Empty query = get all products without filtering
    const products = await neo4jServiceV2.searchProducts('', {
      limit: 200  // High limit to ensure we get all products
    });

    console.log(`📦 Retrieved ${products.length} products from Neo4j database`);
    
    // Log sample products for debugging
    if (products.length > 0) {
      console.log('📋 Sample products available (first 10):');
      products.slice(0, 10).forEach((p, idx) => {
        console.log(`   ${idx + 1}. ${p.name} (${p.category || 'N/A'}) by ${p.vendor || 'N/A'}`);
      });
      console.log(`   ... and ${products.length - 10} more products`);
    } else {
      console.warn('⚠️ No products found in Neo4j database!');
    }

    return products || [];
  } catch (error) {
    console.error('❌ Error fetching products from Neo4j:', error);
    console.error('Error details:', error.message);
    return [];
  }
}

// Helper function to extract keywords
function extractKeywords(text) {
  // Common security-related keywords
  const securityKeywords = [
    'firewall', 'endpoint', 'siem', 'antivirus', 'vpn', 'encryption',
    'compliance', 'cloud', 'network', 'threat', 'security', 'protection',
    'monitoring', 'authentication', 'identity', 'access', 'vulnerability'
  ];

  const words = text.toLowerCase().split(/\s+/);
  const keywords = words.filter(word => 
    securityKeywords.some(keyword => word.includes(keyword)) ||
    word.length > 5
  );

  return keywords.length > 0 ? keywords.slice(0, 5) : ['security'];
}

// Helper function to extract product recommendations from AI response
function extractProductsFromResponse(aiResponse, availableProducts) {
  console.log(`📦 Analyzing AI response for product mentions (${availableProducts.length} available products)...`);
  
  const responseLines = aiResponse.split('\n');
  const matchedProducts = [];
  const seenProductIds = new Set();

  // Look for products mentioned in the response
  availableProducts.forEach(product => {
    const productId = product.product_id || product.id; // Neo4j uses product_id
    
    // Check if product name is mentioned (case-insensitive, partial match)
    const productNameLower = product.name.toLowerCase();
    const responseLower = aiResponse.toLowerCase();
    
    // Check for exact or partial matches
    if (responseLower.includes(productNameLower)) {
      if (!seenProductIds.has(productId)) {
        console.log(`  ✓ Found: ${product.name}`);
        matchedProducts.push(product);
        seenProductIds.add(productId);
      }
    } else {
      // Check for partial word matches (e.g., "Symantec" in "Symantec Endpoint Protection")
      const productWords = productNameLower.split(' ').filter(w => w.length > 3);
      const hasMatch = productWords.some(word => responseLower.includes(word));
      
      if (hasMatch && !seenProductIds.has(productId)) {
        console.log(`  ~ Partial match: ${product.name}`);
        matchedProducts.push(product);
        seenProductIds.add(productId);
      }
    }
  });

  // Return full product objects with all properties from Neo4j
  // Map Neo4j structure to UI expected structure
  const result = matchedProducts.slice(0, 5).map(p => ({
    // Include ALL properties from Neo4j
    ...p,
    // Map Neo4j properties to UI expected properties
    id: p.product_id || p.id,
    name: p.name,
    category: p.category,
    vendor: p.vendor,
    description: p.short_description || p.description,
    logo: p.logo,
    deployment_type: p.deployment_type,
    pricing_model: p.pricing_model || p.cost_tier,
    compliance_support: p.compliance_support,
    key_features: p.key_features || p.strengths,
    use_cases: p.use_cases || [],
    // Include additional Neo4j properties
    cost_tier: p.cost_tier,
    cost_explanation: p.cost_explanation,
    supported_platforms: p.supported_platforms,
    ideal_for: p.ideal_for,
    strengths: p.strengths,
    weaknesses: p.weaknesses,
    official_website: p.official_website,
    documentation_url: p.documentation_url
  }));

  console.log(`📊 Extracted ${result.length} products for display`);
  return result;
}

// Helper function to search product by name
async function searchProductByName(productName) {
  try {
    const results = await neo4jServiceV2.searchProducts(productName, { limit: 1 });
    return results && results.length > 0 ? results[0] : null;
  } catch (error) {
    console.error('Error searching product by name:', error);
    return null;
  }
}

module.exports = router;
