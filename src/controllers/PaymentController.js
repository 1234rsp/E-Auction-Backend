const Payment = require("../models/PaymentModel");
const Transaction = require("../models/TransactionModel"); // Needed to create the ledger entry upon success
const Auction = require("../models/AuctionModel");

// 1. VERIFY PAYMENT (The bridge between Gateway and Ledger)
const verifyAndCreatePayment = async (req, res) => {
  try {
    const { auctionId, paymentMode, razorpayPaymentId, razorpayOrderId } = req.body;
    const buyerId = req.user.id; 

    const auction = await Auction.findById(auctionId);
    if (!auction) return res.status(404).json({ message: "Auction not found" });

    // Secure Math
    const gross = auction.currentHighestBid;
    const fee = gross * 0.05; 
    const net = gross - fee;  

    // 👉 1. Record the Payment Attempt
    const newPayment = await Payment.create({
      auctionId,
      buyerId,
      amount: gross,
      paymentMode: paymentMode || "upi",
      paymentStatus: "success", // In a real app, verify Razorpay signature here first
    });

    // 👉 2. Record the Official Accounting Transaction
    await Transaction.create({
      auction: auctionId,
      buyer: buyerId,
      seller: auction.seller,
      grossAmount: gross,
      platformFee: fee,
      netSellerPayout: net,
      type: "Buyer Payment",
      status: "Completed", 
      razorpayPaymentId,
      razorpayOrderId,
    });

    // Mark Auction as Paid
    auction.status = "Paid";
    await auction.save();

    res.status(201).json({ message: "Payment successful!", payment: newPayment });
  } catch (error) {
    res.status(500).json({ message: "Payment failed", error: error.message });
  }
};

// 2. GET BUYER'S PAYMENT HISTORY
const getBuyerPayments = async (req, res) => {
  try {
    const payments = await Payment.find({ buyerId: req.user.id })
      .populate({ path: "auctionId", populate: { path: "product", select: "name image" } })
      .sort({ createdAt: -1 });

    res.status(200).json({ payments });
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch payments", error: error.message });
  }
};

module.exports = { verifyAndCreatePayment, getBuyerPayments };