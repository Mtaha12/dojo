const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../models/User');

require('dotenv').config();

async function createAdminUser() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/samurai-dojo');
    console.log('✅ Connected to MongoDB');

    // Admin user data
    const adminData = {
      email: 'admin@thesamurai.com',
      password: 'Admin123!@#',
      firstName: 'Admin',
      lastName: 'User',
      phoneNumber: '+1234567890',
      emailDomain: 'thesamurai.com',
      isCorporateEmail: true,
      role: 'admin',
      permissions: [
        'users:read',
        'users:write', 
        'users:delete',
        'workspaces:read',
        'workspaces:write',
        'workspaces:delete',
        'products:read',
        'products:write',
        'products:delete',
        'vms:read',
        'vms:write',
        'vms:delete',
        'analytics:read',
        'system:admin'
      ],
      isActive: true,
      emailVerified: true,
      phoneVerified: true,
      profileCompleted: true,
      profilingStatus: 'completed'
    };

    // Check if admin user already exists
    const existingAdmin = await User.findOne({ email: adminData.email });
    
    if (existingAdmin) {
      console.log('⚠️ Admin user already exists with email:', adminData.email);
      
      // Update existing user to have admin privileges
      const updatedUser = await User.findByIdAndUpdate(
        existingAdmin._id,
        {
          role: 'admin',
          permissions: adminData.permissions,
          isActive: true
        },
        { new: true }
      );
      
      console.log('✅ Updated existing user to admin:', {
        id: updatedUser._id,
        email: updatedUser.email,
        role: updatedUser.role,
        permissions: updatedUser.permissions.length
      });
      
    } else {
      // Create new admin user
      const adminUser = new User(adminData);
      await adminUser.save();
      
      console.log('✅ Created new admin user:', {
        id: adminUser._id,
        email: adminUser.email,
        role: adminUser.role,
        permissions: adminUser.permissions.length
      });
    }

    console.log('\n📋 Admin Login Credentials:');
    console.log('Email: admin@thesamurai.com');
    console.log('Password: Admin123!@#');
    console.log('\n🔐 Security Notes:');
    console.log('- Only @thesamurai.com emails can access admin panel');
    console.log('- User must have "admin" or "superadmin" role');
    console.log('- JWT tokens expire after 8 hours by default');
    console.log('- All admin actions are logged and audited');

  } catch (error) {
    console.error('❌ Error creating admin user:', error);
    
    if (error.code === 11000) {
      console.log('💡 Tip: User with this email or phone already exists');
    }
  } finally {
    await mongoose.disconnect();
    console.log('✅ Disconnected from MongoDB');
  }
}

// Run the script
if (require.main === module) {
  createAdminUser().catch(console.error);
}

module.exports = createAdminUser;
