const crypto = require('crypto');
const nodemailer = require('nodemailer');
const User = require('../models/User');

class EmailVerificationService {
  constructor() {
    this.transporter = this.createTransporter();
    this.maxAttempts = 5;
    this.codeLength = 6;
    this.codeExpiry = 10 * 60 * 1000; // 10 minutes
    this.resendCooldown = 60 * 1000; // 1 minute between resends
  }

  /**
   * Create nodemailer transporter
   * @returns {Object} Nodemailer transporter
   */
  createTransporter() {
    // Get password from either SMTP_PASS or SMTP_PASSWORD
    const smtpPassword = process.env.SMTP_PASS || process.env.SMTP_PASSWORD;

    // Use environment variables for email configuration
    const emailConfig = {
      host: process.env.SMTP_HOST || 'smtp.office365.com',
      port: parseInt(process.env.SMTP_PORT) || 587,
      secure: false, // false for 587, true for 465
      requireTLS: true,
      auth: {
        user: process.env.SMTP_USER,
        pass: smtpPassword
      },
      tls: {
        ciphers: 'SSLv3',
        rejectUnauthorized: false
      },
      // Office365 specific settings
      connectionTimeout: 60000,
      greetingTimeout: 30000,
      socketTimeout: 60000
    };

    console.log(`📧 SMTP Config: ${emailConfig.host}:${emailConfig.port} with user: ${process.env.SMTP_USER}`);

    return nodemailer.createTransport(emailConfig);
  }

  /**
   * Generate a random 6-digit verification code
   * @returns {string} 6-digit verification code
   */
  generateVerificationCode() {
    return crypto.randomInt(100000, 999999).toString();
  }

  /**
   * Generate and send verification code to user's email
   * @param {string} userId - User ID
   * @param {string} email - User's email address
   * @returns {Promise<Object>} Operation result
   */
  async sendVerificationCode(userId, email) {
    try {
      console.log(`📧 Attempting to send verification code to: ${email} for user: ${userId}`);
      
      const user = await User.findById(userId);
      if (!user) {
        console.error(`❌ User not found: ${userId}`);
        return {
          success: false,
          message: 'User not found'
        };
      }

      console.log(`✅ User found: ${user.email}, attempts: ${user.emailVerificationAttempts || 0}`);

      // Check if user has exceeded max attempts
      if (user.emailVerificationAttempts >= this.maxAttempts) {
        console.error(`❌ Max attempts exceeded for user: ${userId}`);
        return {
          success: false,
          message: 'Maximum verification attempts exceeded. Please contact support.'
        };
      }

      // Check cooldown period for resends
      if (user.emailVerificationCodeExpires && 
          user.emailVerificationCodeExpires > Date.now() &&
          user.emailVerificationAttempts > 0) {
        const cooldownRemaining = user.emailVerificationCodeExpires - Date.now();
        if (cooldownRemaining > (this.codeExpiry - this.resendCooldown)) {
          console.log(`⏳ Cooldown period active for user: ${userId}, remaining: ${Math.ceil(cooldownRemaining / 1000)}s`);
          return {
            success: false,
            message: `Please wait ${Math.ceil(cooldownRemaining / 1000)} seconds before requesting a new code.`,
            cooldownRemaining: Math.ceil(cooldownRemaining / 1000)
          };
        }
      }

      // Generate new verification code
      const verificationCode = this.generateVerificationCode();
      const expiresAt = new Date(Date.now() + this.codeExpiry);

      console.log(`🔢 Generated verification code: ${verificationCode} (expires: ${expiresAt})`);

      // Update user with new verification code
      await User.findByIdAndUpdate(userId, {
        emailVerificationCode: verificationCode,
        emailVerificationCodeExpires: expiresAt,
        $inc: { emailVerificationAttempts: 1 }
      });

      console.log(`💾 Updated user verification data in database`);

      // Send verification email
      await this.sendVerificationEmail(email, verificationCode, user.firstName);

      console.log(`✅ Verification code sent successfully to: ${email}`);

      return {
        success: true,
        message: 'Verification code sent successfully',
        codeExpiry: expiresAt,
        attemptsRemaining: this.maxAttempts - (user.emailVerificationAttempts + 1)
      };

    } catch (error) {
      console.error('❌ Send verification code error:', error);
      return {
        success: false,
        message: error.message || 'Failed to send verification code'
      };
    }
  }

  /**
   * Send OTP login email with code
   * @param {string} email - Recipient email
   * @param {string} code - OTP code
   * @param {string} firstName - User's first name
   * @returns {Promise<void>}
   */
  async sendOTPLoginEmail(email, code, firstName) {
    const mailOptions = {
      from: `"SamurAI Dojo" <${process.env.EMAIL_FROM || process.env.SMTP_USER}>`,
      to: email,
      subject: 'Your Login Verification Code - SamurAI Dojo',
      html: this.generateOTPLoginEmailTemplate(code, firstName, email)
    };

    try {
      console.log(`📨 Sending OTP email with config:`, {
        from: mailOptions.from,
        to: mailOptions.to,
        subject: mailOptions.subject,
        smtpHost: process.env.SMTP_HOST,
        smtpPort: process.env.SMTP_PORT,
        smtpUser: process.env.SMTP_USER ? '***configured***' : 'missing'
      });

      const info = await this.transporter.sendMail(mailOptions);
      console.log('✅ OTP email sent successfully:', info.messageId);
      return info;
    } catch (error) {
      console.error('❌ OTP email sending error details:', {
        error: error.message,
        code: error.code,
        command: error.command,
        response: error.response,
        responseCode: error.responseCode
      });
      throw new Error(`Failed to send OTP email: ${error.message}`);
    }
  }

  /**
   * Send verification email with code
   * @param {string} email - Recipient email
   * @param {string} code - Verification code
   * @param {string} firstName - User's first name
   * @returns {Promise<void>}
   */
  async sendVerificationEmail(email, code, firstName) {
    const mailOptions = {
      from: `"SamurAI Dojo" <${process.env.EMAIL_FROM || process.env.SMTP_USER}>`,
      to: email,
      subject: 'Verify Your Email Address - SamurAI Dojo',
      html: this.generateVerificationEmailTemplate(code, firstName, email)
    };

    try {
      console.log(`📨 Sending email with config:`, {
        from: mailOptions.from,
        to: mailOptions.to,
        subject: mailOptions.subject,
        smtpHost: process.env.SMTP_HOST,
        smtpPort: process.env.SMTP_PORT,
        smtpUser: process.env.SMTP_USER ? '***configured***' : 'missing'
      });

      const info = await this.transporter.sendMail(mailOptions);
      console.log('✅ Verification email sent successfully:', info.messageId);
      return info;
    } catch (error) {
      console.error('❌ Email sending error details:', {
        error: error.message,
        code: error.code,
        command: error.command,
        response: error.response,
        responseCode: error.responseCode
      });
      throw new Error(`Failed to send verification email: ${error.message}`);
    }
  }

  /**
   * Generate HTML template for OTP login email
   * @param {string} code - OTP code
   * @param {string} firstName - User's first name
   * @param {string} email - User's email address
   * @returns {string} HTML email template
   */
  generateOTPLoginEmailTemplate(code, firstName, email) {
    return `
    <!DOCTYPE html>
    <html lang="en">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Login Verification Code - SamurAI Dojo</title>
        <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; background-color: #f4f4f4; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; background-color: white; border-radius: 10px; box-shadow: 0 0 10px rgba(0,0,0,0.1); }
            .header { text-align: center; padding: 20px 0; border-bottom: 2px solid #00D4D4; }
            .logo { font-size: 28px; font-weight: bold; color: #333; }
            .logo .highlight { color: #00D4D4; }
            .content { padding: 30px 0; }
            .code-container { background-color: #f8f9fa; border: 2px dashed #00D4D4; border-radius: 8px; padding: 20px; text-align: center; margin: 20px 0; }
            .verification-code { font-size: 32px; font-weight: bold; color: #00D4D4; letter-spacing: 5px; font-family: monospace; }
            .footer { text-align: center; padding: 20px 0; border-top: 1px solid #eee; color: #666; font-size: 14px; }
            .security-notice { background-color: #fff3cd; border: 1px solid #ffeaa7; border-radius: 5px; padding: 15px; margin: 20px 0; }
            .login-notice { background-color: #d1ecf1; border: 1px solid #bee5eb; border-radius: 5px; padding: 15px; margin: 20px 0; }
        </style>
    </head>
    <body>
        <div class="container">
            <div class="header">
                <div class="logo">The SamurAI <span class="highlight">dojo</span></div>
            </div>
            
            <div class="content">
                <h2>🔐 Login Verification Code</h2>
                <p>Hello ${firstName},</p>
                <p><strong>Someone is trying to sign in to your SamurAI Dojo account.</strong> Use the verification code below to complete your secure login:</p>
                
                <div class="code-container">
                    <div class="verification-code">${code}</div>
                    <p style="margin: 10px 0 0 0; color: #666;">Enter this code to complete your login</p>
                </div>
                
                <div class="login-notice">
                    <strong>🔒 Secure Login Process:</strong>
                    <p style="margin: 10px 0;">This code verifies that it's really you signing in to your account. After entering this code, you'll be redirected to your dashboard.</p>
                </div>
                
                <div class="security-notice">
                    <strong>⚠️ Security Notice:</strong>
                    <ul style="margin: 10px 0; padding-left: 20px;">
                        <li><strong>Code expires in 10 minutes</strong></li>
                        <li>Never share this code with anyone</li>
                        <li>If you didn't attempt to sign in, change your password immediately</li>
                        <li>Contact support if you suspect unauthorized access</li>
                    </ul>
                </div>
                
                <p><strong>What happens next?</strong><br>
                After successful verification, you'll be redirected to your SamurAI Dojo dashboard where you can access all your security intelligence tools.</p>
                
                <p>Stay secure,<br>The SamurAI Dojo Team</p>
            </div>
            
            <div class="footer">
                <p>This login attempt was made for ${email}. If this wasn't you, secure your account immediately.</p>
                <p>&copy; 2024 SamurAI Dojo. All rights reserved.</p>
            </div>
        </div>
    </body>
    </html>
    `;
  }

  /**
   * Generate HTML template for verification email
   * @param {string} code - Verification code
   * @param {string} firstName - User's first name
   * @param {string} email - User's email address
   * @returns {string} HTML email template
   */
  generateVerificationEmailTemplate(code, firstName, email) {
    return `
    <!DOCTYPE html>
    <html lang="en">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Email Verification - SamurAI Dojo</title>
        <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; background-color: #f4f4f4; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; background-color: white; border-radius: 10px; box-shadow: 0 0 10px rgba(0,0,0,0.1); }
            .header { text-align: center; padding: 20px 0; border-bottom: 2px solid #00D4D4; }
            .logo { font-size: 28px; font-weight: bold; color: #333; }
            .logo .highlight { color: #00D4D4; }
            .content { padding: 30px 0; }
            .code-container { background-color: #f8f9fa; border: 2px dashed #00D4D4; border-radius: 8px; padding: 20px; text-align: center; margin: 20px 0; }
            .verification-code { font-size: 32px; font-weight: bold; color: #00D4D4; letter-spacing: 5px; font-family: monospace; }
            .footer { text-align: center; padding: 20px 0; border-top: 1px solid #eee; color: #666; font-size: 14px; }
            .button { display: inline-block; padding: 12px 30px; background-color: #00D4D4; color: white; text-decoration: none; border-radius: 5px; font-weight: bold; }
            .security-notice { background-color: #fff3cd; border: 1px solid #ffeaa7; border-radius: 5px; padding: 15px; margin: 20px 0; }
        </style>
    </head>
    <body>
        <div class="container">
            <div class="header">
                <div class="logo">The SamurAI <span class="highlight">dojo</span></div>
            </div>
            
            <div class="content">
                <h2>Verify Your Email Address</h2>
                <p>Hello ${firstName},</p>
                <p>Welcome to SamurAI Dojo! To complete your account setup and access our intelligent security platform, please verify your email address using the code below:</p>
                
                <div class="code-container">
                    <div class="verification-code">${code}</div>
                    <p style="margin: 10px 0 0 0; color: #666;">Enter this code in the verification page</p>
                </div>
                
                <div class="security-notice">
                    <strong>Security Notice:</strong>
                    <ul style="margin: 10px 0; padding-left: 20px;">
                        <li>This code expires in 10 minutes</li>
                        <li>Don't share this code with anyone</li>
                        <li>If you didn't request this, please ignore this email</li>
                    </ul>
                </div>
                
                <p>After verifying your email, you'll be guided through our intelligent profiling wizard to personalize your security intelligence experience.</p>
                
                <p>If you're having trouble, contact our support team.</p>
                
                <p>Best regards,<br>The SamurAI Dojo Team</p>
            </div>
            
            <div class="footer">
                <p>This email was sent to ${email}. If you didn't create an account, please ignore this email.</p>
                <p>&copy; 2024 SamurAI Dojo. All rights reserved.</p>
            </div>
        </div>
    </body>
    </html>
    `;
  }

  /**
   * Verify the provided code against user's stored code
   * @param {string} userId - User ID
   * @param {string} providedCode - Code provided by user
   * @returns {Promise<Object>} Verification result
   */
  async verifyCode(userId, providedCode) {
    try {
      const user = await User.findById(userId).select('+emailVerificationCode +emailVerificationCodeExpires +emailVerificationAttempts');
      
      if (!user) {
        throw new Error('User not found');
      }

      if (!user.emailVerificationCode) {
        throw new Error('No verification code found. Please request a new code.');
      }

      // Check if code has expired
      if (user.emailVerificationCodeExpires < new Date()) {
        throw new Error('Verification code has expired. Please request a new code.');
      }

      // Check if provided code matches
      if (user.emailVerificationCode !== providedCode.trim()) {
        // Increment failed attempts
        await User.findByIdAndUpdate(userId, {
          $inc: { emailVerificationAttempts: 1 }
        });

        const attemptsRemaining = this.maxAttempts - (user.emailVerificationAttempts + 1);
        if (attemptsRemaining <= 0) {
          throw new Error('Maximum verification attempts exceeded. Please contact support.');
        }

        throw new Error(`Invalid verification code. ${attemptsRemaining} attempts remaining.`);
      }

      // Code is valid - mark email as verified and clear verification data
      await User.findByIdAndUpdate(userId, {
        emailVerified: true,
        $unset: {
          emailVerificationCode: 1,
          emailVerificationCodeExpires: 1,
          emailVerificationAttempts: 1
        }
      });

      return {
        success: true,
        message: 'Email verified successfully',
        emailVerified: true
      };

    } catch (error) {
      console.error('Code verification error:', error);
      throw new Error(error.message || 'Failed to verify code');
    }
  }

  /**
   * Resend verification code
   * @param {string} userId - User ID
   * @returns {Promise<Object>} Operation result
   */
  async resendVerificationCode(userId) {
    try {
      const user = await User.findById(userId);
      if (!user) {
        throw new Error('User not found');
      }

      if (user.emailVerified) {
        throw new Error('Email is already verified');
      }

      return await this.sendVerificationCode(userId, user.email);

    } catch (error) {
      console.error('Resend verification code error:', error);
      throw new Error(error.message || 'Failed to resend verification code');
    }
  }

  /**
   * Check verification status for a user
   * @param {string} userId - User ID
   * @returns {Promise<Object>} Verification status
   */
  async getVerificationStatus(userId) {
    try {
      const user = await User.findById(userId).select('emailVerified emailVerificationCodeExpires emailVerificationAttempts');
      
      if (!user) {
        throw new Error('User not found');
      }

      const hasActiveCode = user.emailVerificationCodeExpires && user.emailVerificationCodeExpires > new Date();
      const attemptsRemaining = Math.max(0, this.maxAttempts - (user.emailVerificationAttempts || 0));

      return {
        emailVerified: user.emailVerified,
        hasActiveCode,
        codeExpiresAt: user.emailVerificationCodeExpires,
        attemptsRemaining,
        canRequestNew: attemptsRemaining > 0 && !user.emailVerified
      };

    } catch (error) {
      console.error('Get verification status error:', error);
      throw new Error(error.message || 'Failed to get verification status');
    }
  }

  /**
   * Clean up expired verification codes (utility method for cleanup jobs)
   * @returns {Promise<Object>} Cleanup result
   */
  async cleanupExpiredCodes() {
    try {
      const result = await User.updateMany(
        {
          emailVerificationCodeExpires: { $lt: new Date() },
          emailVerified: false
        },
        {
          $unset: {
            emailVerificationCode: 1,
            emailVerificationCodeExpires: 1
          }
        }
      );

      console.log(`Cleaned up ${result.modifiedCount} expired verification codes`);
      return {
        success: true,
        cleanedCount: result.modifiedCount
      };

    } catch (error) {
      console.error('Cleanup expired codes error:', error);
      throw new Error('Failed to cleanup expired codes');
    }
  }

  generateResetToken() {
    return crypto.randomBytes(32).toString('hex');
  }

  /**
   * Send password reset email with a reset link
   * @param {string} email - User's email
   * @param {string} resetToken - Generated reset token
   */
  async sendPasswordResetEmail(email, resetToken, firstName) {
    const resetUrl = `${process.env.FRONTEND_URL}/reset-password/${resetToken}`;

    const mailOptions = {
      from: `"SamurAI Dojo" <${process.env.EMAIL_FROM || process.env.EMAIL_USER}>`,
      to: email,
      subject: 'Password Reset - SamurAI Dojo',
      html: this.generateResetPasswordTemplate(resetUrl, firstName, email)
    };

    try {
      const info = await this.transporter.sendMail(mailOptions);
      console.log('Password reset email sent:', info.messageId);
      return info;
    } catch (error) {
      console.error('Password reset email error:', error);
      throw new Error('Failed to send password reset email');
    }
  }


  generateResetPasswordTemplate(resetUrl, firstName, email) {
    return `
   
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Password Reset - SamurAI Dojo</title>
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; background-color: #f4f4f4; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; background-color: white; border-radius: 10px; box-shadow: 0 0 10px rgba(0,0,0,0.1); }
        .header { text-align: center; padding: 20px 0; border-bottom: 2px solid #00D4D4; }
        .logo { font-size: 28px; font-weight: bold; color: #333; }
        .logo .highlight { color: #00D4D4; }
        .content { padding: 30px 0; text-align: center; }
        .button { display: inline-block; padding: 14px 32px; background-color: #00D4D4; color: white; text-decoration: none; border-radius: 6px; font-weight: bold; font-size: 16px; margin-top: 20px; }
        .footer { text-align: center; padding: 20px 0; border-top: 1px solid #eee; color: #666; font-size: 14px; }
        .security-notice { background-color: #fff3cd; border: 1px solid #ffeaa7; border-radius: 5px; padding: 15px; margin: 20px 0; text-align: left; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <div class="logo">The SamurAI <span class="highlight">dojo</span></div>
        </div>
        
        <div class="content">
          <h2>Reset Your Password</h2>
          <p>Hello ${firstName},</p>
          <p>We received a request to reset your password. If this was you, click the button below to set a new password:</p>
          
          <a href="${resetUrl}" class="button">Reset My Password</a>
          
          <div class="security-notice">
            <strong>Security Notice:</strong>
            <ul style="margin: 10px 0; padding-left: 20px;">
              <li>This link will expire in 1 hour</li>
              <li>If you didn’t request a password reset, you can safely ignore this email</li>
              <li>Do not share this email or link with anyone</li>
            </ul>
          </div>
          
          <p>After resetting your password, you’ll be able to log in again with your new credentials.</p>
          
          <p>Best regards,<br>The SamurAI Dojo Team</p>
        </div>
        
        <div class="footer">
          <p>This email was sent to ${email}. If you didn’t request a password reset, no further action is required.</p>
          <p>&copy; ${new Date().getFullYear()} SamurAI Dojo. All rights reserved.</p>
        </div>
      </div>
    </body>
    </html>
    
    `;
    
  
  
  }

 
  async requestPasswordReset(userId) {
    try {
      const user = await User.findById(userId);
      if (!user) throw new Error('User not found');

      const resetToken = this.generateResetToken();
      const resetTokenExpires = new Date(Date.now() + this.resetTokenExpiry);

      
      const hashedToken = crypto.createHash('sha256').update(resetToken).digest('hex');

      await User.findByIdAndUpdate(userId, {
        passwordResetToken: hashedToken,
        passwordResetExpires: resetTokenExpires
      });

      await this.sendPasswordResetEmail(user.email, resetToken, user.firstName);

      return { success: true, message: 'Password reset email sent' };
    } catch (err) {
      console.error('Password reset request error:', err);
      throw new Error(err.message || 'Failed to request password reset');
    }
  }

  
  async verifyPasswordResetToken(token) {
    try {
      const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

      const user = await User.findOne({
        passwordResetToken: hashedToken,
        passwordResetExpires: { $gt: new Date() }
      });

      if (!user) {
        throw new Error('Invalid or expired password reset token');
      }

      return user;
    } catch (err) {
      console.error('Verify reset token error:', err);
      throw new Error(err.message || 'Failed to verify password reset token');
    }
  }
}

module.exports = new EmailVerificationService();
