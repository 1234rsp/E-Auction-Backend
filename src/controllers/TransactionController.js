const Transaction = require("../models/TransactionModel");
const Product = require("../models/ProductModel");
const Auction = require("../models/AuctionModel"); 
const Razorpay = require("razorpay");
const crypto = require("crypto"); 

// Initialize Razorpay with your secret keys from the dashboard
const razorpayInstance = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET,
});

// ==========================================
// 1. GET ADMIN LEDGER (Master Accounting)
// ==========================================
const getAdminLedger = async (req, res) => {
  try {
    const transactions = await Transaction.find()
      .populate("auction")
      .populate("buyer", "name email")
      .populate("seller", "name email")
      .sort({ createdAt: -1 });

    res.status(200).json({ transactions });
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch admin ledger", error: error.message });
  }
};

// ==========================================
// 2. GET SELLER WALLET/TRANSACTIONS
// ==========================================
const getSellerLedger = async (req, res) => {
  try {
    const sellerId = req.user.id;

    // 1. Get official transactions (Paid/Completed)
    const transactions = await Transaction.find({ seller: sellerId })
      .populate({
        path: "auction",
        populate: { path: "product" }
      })
      .sort({ createdAt: -1 });

    // 2. Available Balance: ONLY money from "Completed" transactions
    const availableBalance = transactions
      .filter(t => t.type === "Buyer Payment" && t.status === "Completed")
      .reduce((sum, t) => sum + (t.netSellerPayout || 0), 0);

    // Get IDs of auctions that have already been paid (to avoid double counting)
    const paidAuctionIds = transactions.map(t => t.auction?._id?.toString());

    // 3. Find Auctions that ended but are NOT in the transaction table yet
    const allSellerAuctions = await Auction.find({ seller: sellerId }).populate("product");

    const pendingTransactions = allSellerAuctions
      .filter(auc => {
        // Skip if this auction already has an official transaction record
        if (paidAuctionIds.includes(auc._id.toString())) return false;

        const isTimeUp = new Date(auc.endTime) < new Date();
        const isStatusEnded = auc.status === "ended" || auc.status === "closed";
        const hasWinner = auc.winner || auc.winningBidder || auc.highestBidder;
        
        // Only return auctions that are WON but NOT PAID
        return (isTimeUp || isStatusEnded) && hasWinner;
      })
      .map(auc => {
        const finalPrice = auc.currentHighestBid || auc.currentBid || auc.highestBid || 0;
        const fee = finalPrice * 0.05;
        return {
          _id: `pending_${auc._id}`,
          createdAt: auc.endTime,
          auction: auc,
          grossAmount: finalPrice,
          platformFee: fee,
          netSellerPayout: finalPrice - fee,
          status: "Pending",
          type: "Buyer Payment"
        };
      });

    // 4. 👉 THE FIX: Escrow is ONLY the sum of these "Pending" items
    // This ensures the amount is exactly what is owed and not doubled
    const pendingPayoutsTotal = pendingTransactions.reduce((sum, t) => sum + t.netSellerPayout, 0);

    // 5. Combine for the UI table
    const combinedLedger = [...pendingTransactions, ...transactions];

    res.status(200).json({ 
      transactions: combinedLedger,
      availableBalance, 
      pendingPayoutsTotal 
    });

  } catch (error) {
    console.error("Ledger Error:", error);
    res.status(500).json({ message: "Failed to fetch ledger", error: error.message });
  }
};

// ==========================================
// 3. CREATE RAZORPAY ORDER
// ==========================================
const createOrder = async (req, res) => {
  try {
    const { amount } = req.body;
    // Force amount to be a whole number (paise)
    const cleanAmount = Math.round(Number(amount) * 100); 

    const options = {
      amount: cleanAmount, 
      currency: "INR",
      receipt: `receipt_${Date.now()}`,
    };

    const order = await razorpayInstance.orders.create(options);
    res.status(200).json(order);
  } catch (error) {
    console.error("RAZORPAY TERMINAL ERROR:", error); 
    res.status(500).json({ message: "Failed to create order", error });
  }
};

// ==========================================
// 4. VERIFY PAYMENT
// ==========================================
const verifyPayment = async (req, res) => {
  try {
    const { auctionId, razorpayPaymentId, razorpayOrderId, razorpaySignature, paymentMode } = req.body;

    // Step A: Cryptographically verify the signature to prevent hacking
    const sign = razorpayOrderId + "|" + razorpayPaymentId;
    const expectedSign = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(sign.toString())
      .digest("hex");

    if (razorpaySignature !== expectedSign) {
      return res.status(400).json({ message: "Invalid payment signature! Transaction denied." });
    }

    // Step B: Fetch the auction to get the seller ID and final amount
    const auction = await Auction.findById(auctionId).populate("product"); 
    if (!auction) return res.status(404).json({ message: "Auction not found" });

    // Step C: Calculate the platform fee (5%) and Seller Payout
    const finalAmount = auction.currentHighestBid;
    const platformFee = finalAmount * 0.05; 
    const netSellerPayout = finalAmount - platformFee;

    // Step D: Create the official ledger record
    const newTransaction = await Transaction.create({
      auction: auctionId,
      buyer: req.user.id,
      seller: auction.seller,
      grossAmount: finalAmount,
      platformFee: platformFee,
      netSellerPayout: netSellerPayout,
      status: "Completed",
      type: "Buyer Payment",
      paymentId: razorpayPaymentId,
      paymentMode: paymentMode || "online"
    });

    // Step E: Mark the auction as "Paid"
    await Auction.findByIdAndUpdate(auctionId, { status: "Paid" });

    // STEP F: SYNC THE PRODUCT STATUS 
    if (auction.product) {
      await Product.findByIdAndUpdate(auction.product._id, { status: "Paid" });
    }

    res.status(200).json({ 
      message: "Payment verified and recorded successfully!", 
      transaction: newTransaction 
    });

  } catch (error) {
    console.error("Verification Error:", error);
    res.status(500).json({ message: "Failed to verify payment", error: error.message });
  }
};

// 5. REQUEST WITHDRAWAL (Payout)
const requestWithdrawal = async (req, res) => {
  try {
    const { amount, method, paymentDetails } = req.body;
    const sellerId = req.user.id;

    // A. Verify the user has enough Available Balance
    // We reuse the logic from getSellerLedger to find the current balance
    const transactions = await Transaction.find({ seller: sellerId });
    const availableBalance = transactions
      .filter(t => t.type === "Buyer Payment" && t.status === "Completed")
      .reduce((sum, t) => sum + (t.netSellerPayout || 0), 0);

    const alreadyWithdrawn = transactions
      .filter(t => t.type === "Withdrawal")
      .reduce((sum, t) => sum + (t.grossAmount || 0), 0);

    const actualBalance = availableBalance - alreadyWithdrawn;

    if (amount > actualBalance) {
      return res.status(400).json({ success: false, message: "Insufficient balance for withdrawal." });
    }

    // B. Create the Withdrawal Record
    const withdrawal = await Transaction.create({
      seller: sellerId,
      grossAmount: amount,
      netSellerPayout: 0, // No payout to calculate here, it's a debit
      status: "Processing",
      type: "Withdrawal",
      paymentMode: method, // "UPI" or "Bank Transfer"
      description: `Withdrawal request to: ${paymentDetails}`
    });

    res.status(200).json({ 
      success: true, 
      message: "Withdrawal request submitted successfully!", 
      withdrawal 
    });
  } catch (error) {
    res.status(500).json({ success: false, message: "Withdrawal failed", error: error.message });
  }
};

module.exports = { getAdminLedger, getSellerLedger, createOrder, verifyPayment, requestWithdrawal };