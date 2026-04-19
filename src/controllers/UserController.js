const User = require("../models/UserModel"); // Renamed to User for standard naming conventions
const bcrypt = require("bcrypt");
const mailSend = require("../utils/MailUtils");
const jwt = require("jsonwebtoken");
const generateOTP = require("../utils/OtpGenerator");
require("dotenv").config();

const secret = process.env.JWT_SECRET;

// 1. REGISTER USER
const registerUser = async (req, res) => {
  try {
    const existingUser = await User.findOne({ email: req.body.email });
    if (existingUser) {
      return res.status(400).json({ success: false, message: "User with this email already exists." });
    }

    const hashedPassword = await bcrypt.hash(req.body.password, 10);
    const savedUser = await User.create({
      ...req.body,
      password: hashedPassword,
    });

    // Fire & Forget Welcome Email
    mailSend({
      to: savedUser.email,
      subject: "Welcome to E-Auction 🎉",
      html: `<h2>Hello ${savedUser.name}, welcome to our platform!</h2><p>Get ready to start bidding and selling.</p>`,
    }).catch(e => console.log("Email failed but user created:", e.message));

    const userResponse = savedUser.toObject();
    delete userResponse.password;

    res.status(201).json({
      success: true,
      message: "Account created successfully!",
      data: userResponse,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: "Server error during registration", error: err.message });
  }
};

// 2. LOGIN USER
const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email: email });

    if (!user) {
      return res.status(401).json({ success: false, message: "Invalid email or password." });
    }

    const isPasswordMatch = await bcrypt.compare(password, user.password);
    if (!isPasswordMatch) {
      return res.status(401).json({ success: false, message: "Invalid email or password." });
    }

    // 👉 SaaS Feature: Track user activity silently
    user.lastLogin = Date.now();
    await user.save();

    const tokenPayload = {
      id: user._id,
      role: user.role.toLowerCase()
    };

    const token = jwt.sign(tokenPayload, secret, { expiresIn: "7d" }); // Extended to 7 days for better UX

    res.status(200).json({
      success: true,
      message: "Welcome back!",
      token: token,
      role: user.role.toLowerCase(),
      user: { id: user._id, name: user.name, email: user.email }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: "Server error during login", error: err.message });
  }
};

// 3. FORGOT PASSWORD (OTP Generation)
const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    const user = await User.findOne({ email });

    // Anti-enumeration: Always return the same message whether email exists or not
    if (!user) return res.status(200).json({ success: true, message: "If that email matches an account, an OTP has been sent." });

    const otp = generateOTP();
    user.otp = otp;
    user.otpExpiry = Date.now() + 10 * 60 * 1000; // 10 minutes
    user.otpVerified = false;
    await user.save();

    await mailSend({
      to: user.email,
      subject: "Your E-Auction Security Code",
      html: `
        <div style="font-family: Arial, sans-serif; padding: 20px;">
          <h2 style="color: #2563eb;">Password Reset</h2>
          <p>Hello ${user.name},</p>
          <p>Your one-time security code is: <strong style="font-size: 24px; letter-spacing: 2px;">${otp}</strong></p>
          <p style="color: #6b7280; font-size: 12px;">This code expires in 10 minutes. Do not share it with anyone.</p>
        </div>
      `,
    });

    res.status(200).json({ success: true, message: "OTP sent to your email." });
  } catch (err) {
    res.status(500).json({ success: false, message: "Failed to process request.", error: err.message });
  }
};

// 4. VERIFY OTP
const verifyOtp = async (req, res) => {
  try {
    const { email, otp } = req.body;
    const user = await User.findOne({ email });

    if (!user || user.otp !== otp) {
      return res.status(400).json({ success: false, message: "Invalid or incorrect OTP." });
    }

    if (user.otpExpiry < Date.now()) {
      return res.status(400).json({ success: false, message: "This OTP has expired. Please request a new one." });
    }

    user.otpVerified = true;
    user.resetTokenVersion = (user.resetTokenVersion || 0) + 1;
    await user.save();

    const token = jwt.sign(
      { id: user._id, version: user.resetTokenVersion },
      secret,
      { expiresIn: "15m" }
    );

    res.status(200).json({ success: true, message: "OTP verified successfully.", token: token });
  } catch (err) {
    res.status(500).json({ success: false, message: "Server error during verification.", error: err.message });
  }
};

// 5. RESET PASSWORD
const resetPassword = async (req, res) => {
  try {
    const { token } = req.params;
    const { password } = req.body;

    const decoded = jwt.verify(token, secret);
    const user = await User.findById(decoded.id);

    if (!user || decoded.version !== user.resetTokenVersion) {
      return res.status(400).json({ success: false, message: "This reset link has expired or was already used." });
    }

    if (!user.otpVerified) {
      return res.status(403).json({ success: false, message: "Unauthorized request." });
    }

    user.password = await bcrypt.hash(password, 10);
    user.resetTokenVersion += 1;
    user.otp = undefined;
    user.otpExpiry = undefined;
    user.otpVerified = false;
    await user.save();

    mailSend({
      to: user.email,
      subject: "Password Changed Successfully",
      html: `<h2>Hello ${user.name},</h2><p>Your password was just updated. If you did not make this change, please contact support immediately.</p>`,
    }).catch(e => console.log("Confirmation email failed:", e.message));

    res.status(200).json({ success: true, message: "Password updated successfully! You can now log in." });
  } catch (err) {
    res.status(400).json({ success: false, message: "Invalid or expired token.", error: err.message });
  }
};

// 6. NEW: CHANGE PASSWORD (For Logged-in Users in Profile Settings)
const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user.id);

    // Verify current password
    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      return res.status(400).json({ success: false, message: "Your current password is incorrect." });
    }

    // Hash and save new password
    user.password = await bcrypt.hash(newPassword, 10);
    await user.save();

    res.status(200).json({ success: true, message: "Password changed successfully!" });
  } catch (error) {
    res.status(500).json({ success: false, message: "Failed to change password.", error: error.message });
  }
};

// 7. GET USER PROFILE
const getUserProfile = async (req, res) => {
  try {
    // Select everything EXCEPT secure auth fields
    const user = await User.findById(req.user.id).select("-password -otp -otpExpiry -resetTokenVersion -otpVerified");
    if (!user) {
      return res.status(404).json({ success: false, message: "User profile not found." });
    }
    
    // Send directly in the root to match React expectations
    res.status(200).json(user); 
  } catch (error) {
    res.status(500).json({ success: false, message: "Failed to load profile.", error: error.message });
  }
};

// 8. UPDATE USER PROFILE
const updateUserProfile = async (req, res) => {
  try {
    const { name, phone, address } = req.body; 
    
    // We explicitly only allow updating non-critical fields
    const updatedUser = await User.findByIdAndUpdate(
      req.user.id,
      { $set: { name, phone, address } },
      { new: true, runValidators: true }
    ).select("-password -otp -otpExpiry -resetTokenVersion");

    res.status(200).json({ success: true, message: "Profile updated successfully!", user: updatedUser });
  } catch (error) {
    res.status(500).json({ success: false, message: "Failed to update profile.", error: error.message });
  }
};

// 9. GET ALL USERS (Admin)
const getUsers = async (req, res) => {
  try {
    const users = await User.find().select("-password -otp -otpExpiry -resetTokenVersion").sort({ createdAt: -1 });
    res.status(200).json({ success: true, users });
  } catch (error) {
    res.status(500).json({ success: false, message: "Failed to fetch user list.", error: error.message });
  }
};

// 10. DELETE USER (Admin)
const deleteUser = async (req, res) => {
  try {
    const deletedUser = await User.findByIdAndDelete(req.params.id);
    if (!deletedUser) {
      return res.status(404).json({ success: false, message: "User not found." });
    }
    res.status(200).json({ success: true, message: "User permanently deleted." });
  } catch (error) {
    res.status(500).json({ success: false, message: "Failed to delete user.", error: error.message });
  }
};

// 11. GOOGLE AUTH
const googleAuth = async (req, res) => {
  try {
    const { name, email, googleId, role } = req.body;
    let user = await User.findOne({ email });
    let isNewUser = false;

    // If user doesn't exist, create an account instantly
    if (!user) {
      isNewUser = true;
      user = await User.create({
        name,
        email,
        password: Math.random().toString(36).slice(-8), 
        role: role || "buyer",
        googleId,
        isVerified: true 
      });
    }

    // Send Welcome Email if they are a brand new user
    if (isNewUser) {
        // Make sure you have this imported at the top of your file!
        const { signupTemplate } = require("../utils/EmailTemplates");
        const welcomeHTML = signupTemplate(user.name, user.role, user.email);
        mailSend({
            to: user.email,
            subject: "Welcome to E-Auction via Google! ✨",
            html: welcomeHTML
        }).catch(e => console.log("Google welcome email failed"));
    }

    const tokenPayload = { id: user._id, role: user.role.toLowerCase() };
    const token = jwt.sign(tokenPayload, secret, { expiresIn: "7d" });

    res.status(200).json({
      success: true,
      message: "Google login successful",
      token,
      role: user.role.toLowerCase(),
      user: { id: user._id, name: user.name, email: user.email }
    });
  } catch (error) {
    console.error("Google Auth Error:", error);
    res.status(500).json({ success: false, message: "Google Auth failed.", error: error.message });
  }
};

module.exports = {
  registerUser,
  loginUser,
  forgotPassword,
  verifyOtp,
  resetPassword,
  changePassword, 
  getUsers,
  deleteUser,
  getUserProfile,
  updateUserProfile,
  googleAuth
};