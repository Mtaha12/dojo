const nodemailer = require('nodemailer');
const logger = require('./logger');

// Create reusable transporter object using SMTP transport
const createTransporter = () => {
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: process.env.SMTP_PORT || 587,
    secure: process.env.SMTP_PORT === '465', // true for 465, false for other ports
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS
    },
    tls: {
      rejectUnauthorized: false
    }
  });
};

const sendEmail = async (options) => {
  try {
    // Skip email sending in development if SMTP not configured
    if (process.env.NODE_ENV === 'development' && !process.env.SMTP_USER) {
      logger.info(`Email would be sent to ${options.email} with subject: ${options.subject}`);
      logger.info(`Message: ${options.message}`);
      return { messageId: 'dev-mode-skip' };
    }

    const transporter = createTransporter();

    const mailOptions = {
      from: `SamurAI Dojo <${process.env.SMTP_USER}>`,
      to: options.email,
      subject: options.subject,
      text: options.message,
      html: options.html || `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 20px; text-align: center;">
            <h1 style="color: white; margin: 0;">SamurAI Dojo</h1>
          </div>
          <div style="padding: 20px; background: #f9f9f9;">
            <p style="color: #333; line-height: 1.6;">${options.message}</p>
          </div>
          <div style="background: #333; color: white; padding: 15px; text-align: center; font-size: 12px;">
            <p>&copy; 2024 SamurAI Dojo. All rights reserved.</p>
          </div>
        </div>
      `
    };

    const info = await transporter.sendMail(mailOptions);
    logger.info(`Email sent: ${info.messageId}`);
    
    return info;
  } catch (error) {
    logger.error('Error sending email:', error);
    // In development, don't fail registration if email fails
    if (process.env.NODE_ENV === 'development') {
      logger.info('Email sending failed in development mode, continuing...');
      return { messageId: 'dev-mode-failed' };
    }
    throw new Error('Failed to send email');
  }
};

const sendWelcomeEmail = async (user, verificationToken) => {
  const verifyURL = `${process.env.FRONTEND_URL}/verify-email/${verificationToken}`;
  
  const message = `
    Welcome to SamurAI Dojo, ${user.firstName}!
    
    We're excited to have you join our intelligent security platform. To get started, please verify your email address by clicking the link below:
    
    ${verifyURL}
    
    This link will expire in 24 hours.
    
    Once verified, you'll be able to:
    • Complete your security profile
    • Access AI-powered recommendations
    • Create and manage workspaces
    • Collaborate with your team
    
    If you have any questions, our support team is here to help.
    
    Welcome aboard!
    The SamurAI Team
  `;

  return sendEmail({
    email: user.email,
    subject: 'Welcome to SamurAI Dojo - Verify Your Email',
    message
  });
};

const sendPasswordResetEmail = async (user, resetToken) => {
  const resetURL = `${process.env.FRONTEND_URL}/reset-password/${resetToken}`;
  
  const message = `
    Hi ${user.firstName},
    
    You requested a password reset for your SamurAI Dojo account.
    
    Click the link below to reset your password:
    
    ${resetURL}
    
    This link will expire in 10 minutes for security reasons.
    
    If you didn't request this password reset, please ignore this email.
    
    Best regards,
    The SamurAI Team
  `;

  return sendEmail({
    email: user.email,
    subject: 'SamurAI Dojo - Password Reset Request',
    message
  });
};

const sendWorkspaceInviteEmail = async (invitedUser, workspace, invitedBy, inviteToken) => {
  const inviteURL = `${process.env.FRONTEND_URL}/accept-invite/${inviteToken}`;
  
  const message = `
    Hi there!
    
    ${invitedBy.firstName} ${invitedBy.lastName} has invited you to join the "${workspace.name}" workspace on SamurAI Dojo.
    
    SamurAI Dojo is an intelligent security platform that provides AI-powered recommendations tailored to your organization's needs.
    
    Click the link below to accept the invitation:
    
    ${inviteURL}
    
    This invitation will expire in 7 days.
    
    Welcome to the team!
    The SamurAI Team
  `;

  return sendEmail({
    email: invitedUser.email,
    subject: `Invitation to join ${workspace.name} on SamurAI Dojo`,
    message
  });
};

// Send invitation to existing user (already has account)
const sendExistingUserInviteEmail = async (email, workspace, invitedBy, personalMessage) => {
  const frontendURL = process.env.FRONTEND_URL || 'https://dojo.thesamurai.com';
  const workspaceURL = `${frontendURL}/workspaces/${workspace._id}`;
  
  const message = `
    Hi there!
    
    Good news! ${invitedBy.firstName} ${invitedBy.lastName} has added you to the "${workspace.name}" workspace on SamurAI Dojo.
    
    ${personalMessage ? `Personal message: "${personalMessage}"\n\n` : ''}You can access the workspace immediately by clicking the link below:
    
    ${workspaceURL}
    
    As a member of this workspace, you can now:
    • Collaborate with team members
    • Access shared security recommendations
    • Contribute to workspace projects
    • Utilize workspace resources
    
    Happy collaborating!
    The SamurAI Team
  `;

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; text-align: center;">
        <h1 style="color: white; margin: 0; font-size: 28px;">🎉 You've Been Added!</h1>
      </div>
      <div style="padding: 30px; background: #f9f9f9;">
        <p style="color: #333; line-height: 1.6; font-size: 16px;">
          Hi there!
        </p>
        <p style="color: #333; line-height: 1.6; font-size: 16px;">
          <strong>${invitedBy.firstName} ${invitedBy.lastName}</strong> has added you to the <strong>"${workspace.name}"</strong> workspace on SamurAI Dojo.
        </p>
        ${personalMessage ? `
        <div style="background: #e8f4fd; border-left: 4px solid #667eea; padding: 15px; margin: 20px 0;">
          <p style="color: #333; margin: 0; font-style: italic;">"${personalMessage}"</p>
          <p style="color: #666; margin: 5px 0 0 0; font-size: 12px;">- ${invitedBy.firstName}</p>
        </div>
        ` : ''}
        <p style="color: #333; line-height: 1.6; font-size: 16px;">
          You can access the workspace immediately:
        </p>
        <div style="text-align: center; margin: 30px 0;">
          <a href="${workspaceURL}" style="background: #667eea; color: white; padding: 15px 30px; text-decoration: none; border-radius: 5px; display: inline-block; font-weight: bold;">
            Access Workspace
          </a>
        </div>
        <div style="background: white; padding: 20px; border-radius: 8px; margin-top: 20px;">
          <h3 style="color: #667eea; margin-top: 0;">What You Can Do:</h3>
          <ul style="color: #555; line-height: 1.8;">
            <li>Collaborate with team members</li>
            <li>Access shared security recommendations</li>
            <li>Contribute to workspace projects</li>
            <li>Utilize workspace resources</li>
          </ul>
        </div>
      </div>
      <div style="background: #333; color: white; padding: 20px; text-align: center; font-size: 12px;">
        <p style="margin: 0;">Happy collaborating! 🚀</p>
        <p style="margin: 10px 0 0 0;">&copy; 2024 SamurAI Dojo. All rights reserved.</p>
      </div>
    </div>
  `;

  return sendEmail({
    email,
    subject: `You've been added to ${workspace.name} workspace`,
    message,
    html
  });
};

// Send invitation to new user (no account yet)
const sendNewUserInviteEmail = async (email, workspace, invitedBy, inviteToken, personalMessage) => {
  const frontendURL = process.env.FRONTEND_URL || 'https://dojo.thesamurai.com';
  const inviteURL = `${frontendURL}/invite/${inviteToken}`;
  
  const message = `
    Hi there!
    
    ${invitedBy.firstName} ${invitedBy.lastName} has invited you to join the "${workspace.name}" workspace on SamurAI Dojo.
    
    ${personalMessage ? `Personal message: "${personalMessage}"\n\n` : ''}SamurAI Dojo is an intelligent cybersecurity platform that provides:
    • AI-powered security product recommendations
    • Collaborative workspace management
    • Advanced threat intelligence
    • Compliance tracking and automation
    
    To get started, click the link below to create your account and join the workspace:
    
    ${inviteURL}
    
    This invitation will expire in 7 days.
    
    When you sign up using this link, you'll automatically be added to the "${workspace.name}" workspace.
    
    Welcome to SamurAI Dojo!
    The SamurAI Team
  `;

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; text-align: center;">
        <h1 style="color: white; margin: 0; font-size: 28px;">🎊 You're Invited!</h1>
      </div>
      <div style="padding: 30px; background: #f9f9f9;">
        <p style="color: #333; line-height: 1.6; font-size: 16px;">
          Hi there!
        </p>
        <p style="color: #333; line-height: 1.6; font-size: 16px;">
          <strong>${invitedBy.firstName} ${invitedBy.lastName}</strong> has invited you to join the <strong>"${workspace.name}"</strong> workspace on <strong>SamurAI Dojo</strong>.
        </p>
        ${personalMessage ? `
        <div style="background: #e8f4fd; border-left: 4px solid #667eea; padding: 15px; margin: 20px 0;">
          <p style="color: #333; margin: 0; font-style: italic;">"${personalMessage}"</p>
          <p style="color: #666; margin: 5px 0 0 0; font-size: 12px;">- ${invitedBy.firstName}</p>
        </div>
        ` : ''}
        <div style="background: white; padding: 20px; border-radius: 8px; margin: 20px 0;">
          <h3 style="color: #667eea; margin-top: 0;">What is SamurAI Dojo?</h3>
          <ul style="color: #555; line-height: 1.8;">
            <li>🤖 AI-powered security product recommendations</li>
            <li>👥 Collaborative workspace management</li>
            <li>🔍 Advanced threat intelligence</li>
            <li>✅ Compliance tracking and automation</li>
          </ul>
        </div>
        <div style="text-align: center; margin: 30px 0;">
          <a href="${inviteURL}" style="background: #667eea; color: white; padding: 15px 30px; text-decoration: none; border-radius: 5px; display: inline-block; font-weight: bold; font-size: 16px;">
            Create Account & Join Workspace
          </a>
        </div>
        <p style="color: #999; font-size: 13px; text-align: center; margin-top: 20px;">
          This invitation expires in 7 days.
        </p>
      </div>
      <div style="background: #333; color: white; padding: 20px; text-align: center; font-size: 12px;">
        <p style="margin: 0;">Welcome to the future of cybersecurity! 🚀</p>
        <p style="margin: 10px 0 0 0;">&copy; 2024 SamurAI Dojo. All rights reserved.</p>
      </div>
    </div>
  `;

  return sendEmail({
    email,
    subject: `${invitedBy.firstName} invited you to join ${workspace.name} on SamurAI Dojo`,
    message,
    html
  });
};

module.exports = {
  sendEmail,
  sendWelcomeEmail,
  sendPasswordResetEmail,
  sendWorkspaceInviteEmail,
  sendExistingUserInviteEmail,
  sendNewUserInviteEmail
};
