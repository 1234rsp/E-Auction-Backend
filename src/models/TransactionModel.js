const mongoose = require("mongoose");

const transactionSchema = new mongoose.Schema(
  {
    // The auction this transaction is tied to
    auction: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "auction", 
      required: true,
    },
    // The buyer who paid
    buyer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "users", // Make sure this matches your User model export!
      required: true,
    },
    // The seller receiving the funds
    seller: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "users",
      required: true,
    },
    
    // Financial Breakdown
    grossAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    platformFee: {
      type: Number,
      required: true,
      min: 0,
    },
    netSellerPayout: {
      type: Number,
      required: true,
      min: 0,
    },

    // Transaction Classification
    type: {
      type: String,
      enum: ["Buyer Payment", "Withdrawal", "Refund"], // Add Withdrawal here
      required: true
    },
    status: {
      type: String,
      enum: ["Pending", "Completed", "Failed", "Processing"],
      default: "Pending",
    },

    // Payment Gateway Tracking (Razorpay)
    razorpayOrderId: {
      type: String,
      // Not required initially, populated when order is created
    },
    razorpayPaymentId: {
      type: String,
      // Populated after successful payment
    },
  },
  { timestamps: true } // Crucial for sorting the ledger by date!
);

module.exports = mongoose.model("Transaction", transactionSchema);