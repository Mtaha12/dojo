const nodemailer = require('nodemailer');
require('dotenv').config();

class EmailTester {
  constructor() {
    this.transporter = this.createTransporter();
  }

  createTransporter() {
    const emailConfig = {
      host: process.env.SMTP_HOST || 'smtp.gmail.com',
      port: process.env.SMTP_PORT || 587,
      secure: false,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS
      },
      tls: {
        rejectUnauthorized: false
      }
    };

    console.log('📧 Email Configuration:');
    console.log(`Host: ${emailConfig.host}`);
    console.log(`Port: ${emailConfig.port}`);
    console.log(`User: ${emailConfig.auth.user}`);
    console.log(`Pass: ${emailConfig.auth.pass ? '***hidden***' : 'NOT SET'}`);
    console.log('');

    return nodemailer.createTransport(emailConfig);
  }

  async testConnection() {
    try {
      console.log('🔄 Testing SMTP connection...');
      await this.transporter.verify();
      console.log('✅ SMTP connection successful!');
      return true;
    } catch (error) {
      console.error('❌ SMTP connection failed:', error.message);
      return false;
    }
  }

  async sendTestEmail(toEmail = 'test@example.com') {
    const testHTML = `
    <!DOCTYPE html>
    <html lang="en">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Email Test - SamurAI Dojo</title>
        <style>
            body { font-family: 'Inter', Arial, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; background-color: #f8fafc; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; background-color: white; border-radius: 12px; box-shadow: 0 4px 6px rgba(0,0,0,0.1); }
            .header { text-align: center; padding: 30px 0; border-bottom: 3px solid #00D4D4; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); border-radius: 12px 12px 0 0; }
            .logo { font-size: 32px; font-weight: bold; color: white; margin-bottom: 10px; }
            .logo .highlight { color: #00D4D4; }
            .subtitle { color: #e2e8f0; font-size: 16px; }
            .content { padding: 40px 30px; }
            .test-badge { display: inline-block; background: linear-gradient(45deg, #00D4D4, #00B8B8); color: white; padding: 12px 24px; border-radius: 25px; font-weight: bold; margin: 20px 0; text-transform: uppercase; letter-spacing: 1px; }
            .status { background-color: #f0f9ff; border-left: 4px solid #0ea5e9; padding: 20px; margin: 20px 0; border-radius: 8px; }
            .footer { text-align: center; padding: 20px 30px; border-top: 1px solid #e2e8f0; color: #64748b; font-size: 14px; background-color: #f8fafc; border-radius: 0 0 12px 12px; }
            .success-icon { color: #10b981; font-size: 24px; }
        </style>
    </head>
    <body>
        <div class="container">
            <div class="header">
                <div class="logo">SamurAI <span class="highlight">Dojo</span></div>
                <div class="subtitle">Email Configuration Test</div>
            </div>
            
            <div class="content">
                <div class="test-badge">✅ Email Test Successful</div>
                
                <h2>SMTP Configuration Test</h2>
                <p>Congratulations! Your email configuration is working perfectly.</p>
                
                <div class="status">
                    <h3><span class="success-icon">✅</span> Test Results</h3>
                    <ul>
                        <li><strong>SMTP Connection:</strong> Successful</li>
                        <li><strong>Email Delivery:</strong> Working</li>
                        <li><strong>Template Rendering:</strong> Perfect</li>
                        <li><strong>Timestamp:</strong> ${new Date().toISOString()}</li>
                    </ul>
                </div>
                
                <p>Your verification emails will now be sent successfully during user registration.</p>
            </div>
            
            <div class="footer">
                <p>This is an automated test email from SamurAI Dojo</p>
                <p>&copy; 2024 SamurAI Dojo. All rights reserved.</p>
            </div>
        </div>
    </body>
    </html>
    `;

    const mailOptions = {
      from: `"SamurAI Dojo Test" <${process.env.SMTP_USER}>`,
      to: toEmail,
      subject: '✅ Email Test - SamurAI Dojo SMTP Configuration',
      html: testHTML
    };

    try {
      console.log(`📤 Sending test email to: ${toEmail}`);
      const info = await this.transporter.sendMail(mailOptions);
      console.log('✅ Test email sent successfully!');
      console.log(`Message ID: ${info.messageId}`);
      return true;
    } catch (error) {
      console.error('❌ Failed to send test email:', error.message);
      return false;
    }
  }
}

// Run the test
async function runEmailTest() {
  console.log('🚀 Starting Email Configuration Test...\n');
  
  const tester = new EmailTester();
  
  // Test 1: Connection
  const connectionSuccess = await tester.testConnection();
  if (!connectionSuccess) {
    console.log('\n❌ Email test failed: Cannot connect to SMTP server');
    process.exit(1);
  }
  
  // Test 2: Send email
  console.log('\n🔄 Testing email sending...');
  const testEmail = process.env.SMTP_USER; // Send to self for testing
  const emailSuccess = await tester.sendTestEmail(testEmail);
  
  if (emailSuccess) {
    console.log('\n🎉 All email tests passed! Your configuration is ready.');
    console.log('📧 Check your inbox for the test email.');
  } else {
    console.log('\n❌ Email sending failed. Check your SMTP credentials.');
    process.exit(1);
  }
}

// Run if called directly
if (require.main === module) {
  runEmailTest().catch(console.error);
}

module.exports = EmailTester;
