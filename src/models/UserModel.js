const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const userSchema = new Schema(
  {
    name: {
      type: String,
      required: true
    },
    email: {
      type: String,
      required: true,
      unique: true
    },
    password: {
      type: String,
      required: true
    },
    role: {
      type: String,
      enum: ["admin", "seller", "buyer"],
      default: "buyer"
    },
    phone: {
      type: String
    },
    status: {
      type: String,
      default: "active"
    },
    passwordChangedAt: {
      type: Date
    },
    resetPasswordAttempts: {
      type: Number,
      default: 0
    },
    resetTokenVersion: {
      type: Number,
      default: 0
    },
    otp: {
      type: String
    },
    otpExpiry: {
      type: Date
    },
    otpVerified: {
      type: Boolean,
      default: false
    },
    
    // 👉 NEW FIELDS FOR GOOGLE AUTH:
    googleId: {
      type: String,
      // Not required, because standard email/password users won't have this
    },
    isVerified: {
      type: Boolean,
      default: false // Standard users start as false until they verify email, Google users start as true
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model("users", userSchema);