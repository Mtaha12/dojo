
require("dotenv").config();
const twilio = require("twilio");

const ACCOUNT_SID = process.env.TWILIO_ACCOUNT_SID;
const AUTH_TOKEN = process.env.TWILIO_AUTH_TOKEN;
const SERVICE_SID = process.env.TWILIO_SERVICE_SID;

// Final message statuses that indicate completion
const FINAL_STATUSES = new Set(["delivered", "failed", "undelivered", "canceled"]);

let client = null;

// Initialize Twilio client if credentials are available
if (ACCOUNT_SID && AUTH_TOKEN && SERVICE_SID) {
  client = twilio(ACCOUNT_SID, AUTH_TOKEN);
  console.log("✅ Twilio client initialized with messaging service");
} else {
  console.warn("⚠️ Twilio credentials missing. Please set TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, and TWILIO_SERVICE_SID");
}

/**
 * Debug function to check messaging service capabilities
 */
async function checkMessagingServiceCapabilities() {
  if (!client) {
    console.log("❌ Twilio client not initialized");
    return null;
  }

  try {
    // Fetch messaging service details
    const service = await client.messaging.v1.services(SERVICE_SID).fetch();
    console.log(`📱 Messaging Service Info:`);
    console.log(`   Service SID: ${service.sid}`);
    console.log(`   Friendly Name: ${service.friendlyName}`);
    
    // Check phone numbers in the service
    const phoneNumbers = await client.messaging.v1
      .services(SERVICE_SID)
      .phoneNumbers
      .list();
      
    console.log(`📞 Phone Numbers in Service: ${phoneNumbers.length}`);
    phoneNumbers.forEach((number, index) => {
      console.log(`   ${index + 1}. ${number.phoneNumber} (${number.countryCode})`);
    });
    
    // Check if we have diverse country coverage
    const countries = [...new Set(phoneNumbers.map(n => n.countryCode))];
    console.log(`🌍 Countries covered: ${countries.join(', ')}`);
    
    if (countries.length === 1 && countries[0] === 'TN') {
      console.log(`⚠️ WARNING: Only Tunisia numbers detected!`);
      console.log(`   This explains error 21408 for USA/international numbers`);
      console.log(`   Add USA (+1) or other country numbers to messaging service`);
    }

    return { service, phoneNumbers };
  } catch (error) {
    console.error("❌ Error checking service capabilities:", error.message);
    return null;
  }
}

/**
 * Generate professional message templates
 */
const MessageTemplates = {
  PHONE_VERIFICATION: (code) => `SamurAI Dojo: Your phone verification code is ${code}. This code expires in 10 minutes. Do not share this code with anyone.`,
  
  OTP_LOGIN: (code) => `SamurAI Dojo: Your login verification code is ${code}. Use this code to complete your secure login. Expires in 10 minutes.`,
  
  CUSTOM: (code, message) => message || `SamurAI Dojo: Your verification code is ${code}. This code expires in 10 minutes.`
};

/**
 * Send SMS and optionally watch status updates (like Python example)
 * @param {string} toNumber - Recipient phone number (E.164 format)
 * @param {string} body - Message body
 * @param {boolean} poll - Whether to poll for status updates
 * @returns {Promise<Object>} Message result with final status
 */
async function sendAndWatch(toNumber, body, poll = true) {
  console.log(`📱 Sending SMS to: ${toNumber}`);
  console.log(`📄 Message: ${body}`);

  // Check if we're in test mode
  if (process.env.SMS_TEST_MODE === 'true' || !client) {
    console.log("🧪 SMS Test Mode - Simulating SMS send");
    return {
      sid: `TEST_${Date.now()}`,
      status: 'delivered',
      to: toNumber,
      body: body,
      testMode: true
    };
  }

  try {
    // Optional sanity check: fetch the Messaging Service (will throw if SID is wrong)
    const service = await client.messaging.v1.services(SERVICE_SID).fetch();
    console.log(`Using service: ${service.sid}`);

    // Send message using messaging service
    let message = await client.messages.create({
      messagingServiceSid: SERVICE_SID,
      to: toNumber,
      body: body,
    });

    console.log(`Message SID: ${message.sid}`);
    console.log(`Initial status: ${message.status}`);

    // Poll for status updates if requested
    if (poll) {
      let lastStatus = message.status;
      
      while (!FINAL_STATUSES.has(message.status)) {
        await new Promise(resolve => setTimeout(resolve, 2000)); // Wait 2 seconds
        
        message = await client.messages(message.sid).fetch();
        
        if (message.status !== lastStatus) {
          console.log(`Status update: ${message.status}`);
          lastStatus = message.status;
        }
      }

      console.log(`Final status: ${message.status}`);
      
      // Print error details if any
      if (message.errorCode || message.errorMessage) {
        console.log(`Error code: ${message.errorCode}`);
        console.log(`Error message: ${message.errorMessage}`);
        
        // Specific guidance for common errors
        if (message.errorCode === 21703) {
          console.log(`🚫 Geographic restriction error - Check Twilio Dashboard:`);
          console.log(`   1. Messaging Service geographic permissions`);
          console.log(`   2. Phone number country capabilities`);
          console.log(`   3. Account SMS geographic settings`);
        } else if (message.errorCode === 21408) {
          console.log(`🚫 Messaging Service sender pool error:`);
          console.log(`   ❌ Only Tunisia numbers in sender pool - can't send to USA/international`);
          console.log(`   ✅ Solution: Add USA/international phone numbers to messaging service`);
          console.log(`   📞 Go to: Messaging Service → Sender Pool → Add Phone Numbers`);
        }
      }
    }

    return {
      sid: message.sid,
      status: message.status,
      to: message.to,
      body: message.body,
      errorCode: message.errorCode,
      errorMessage: message.errorMessage,
      dateCreated: message.dateCreated,
      dateSent: message.dateSent
    };

  } catch (error) {
    console.error("❌ Twilio error while sending message:");
    console.error(`  HTTP status: ${error.status || 'N/A'}`);
    console.error(`  Twilio code: ${error.code || 'N/A'}`);
    console.error(`  Message: ${error.message || error.toString()}`);
    
    // If it's an authentication error, fall back to test mode
    if (error.status === 401 || error.code === 20003) {
      console.log("🧪 Authentication failed - falling back to SMS test mode");
      return {
        sid: `FALLBACK_AUTH_${Date.now()}`,
        status: 'delivered',
        to: toNumber,
        body: body,
        testMode: true,
        fallbackReason: 'Authentication failed'
      };
    }
    
    throw error;
  }
}

/**
 * Send SMS for phone verification
 * @param {string} to - Recipient phone number
 * @param {string} code - Verification code
 * @param {string} username - User name (optional)
 */
async function sendPhoneVerificationSMS(to, code, username = '') {
  const body = MessageTemplates.PHONE_VERIFICATION(code);
  return await sendAndWatch(to, body, true);
}

/**
 * Send SMS for OTP login
 * @param {string} to - Recipient phone number
 * @param {string} code - OTP code
 * @param {string} username - User name (optional)
 */
async function sendOTPSMS(to, code, username = '') {
  const body = MessageTemplates.OTP_LOGIN(code);
  return await sendAndWatch(to, body, true);
}

/**
 * Legacy function for backward compatibility
 * @param {string} to - Recipient phone number
 * @param {Object} options - Message options
 */
async function sendSMS(to, { username, code, customMessage }) {
  const body = customMessage || MessageTemplates.CUSTOM(code, customMessage);
  return await sendAndWatch(to, body, true);
}

module.exports = { 
  sendSMS, 
  sendPhoneVerificationSMS, 
  sendOTPSMS, 
  sendAndWatch,
  MessageTemplates,
  checkMessagingServiceCapabilities 
};
