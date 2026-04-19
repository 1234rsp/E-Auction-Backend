const User = require("../models/UserModel");
const Product = require("../models/ProductModel");
const Auction = require("../models/AuctionModel");
const Bid = require("../models/BidModel");

const getAnalytics = async (req, res) => {
  try {
    // 1. Count all documents in our collections
    const totalUsers = await User.countDocuments();
    const totalProducts = await Product.countDocuments();
    
    // Count only the auctions that are currently running
    const liveAuctions = await Auction.countDocuments({ status: "Active" });
    const pendingProducts = await Product.countDocuments({ status: "Pending Review" });
    const totalBids = await Bid.countDocuments();

    // 2. Calculate the total monetary value currently sitting in active auctions
    const activeAuctions = await Auction.find({ status: "Active" });
    const totalAuctionValue = activeAuctions.reduce((sum, auction) => {
      return sum + (auction.currentHighestBid || auction.startingPrice || 0);
    }, 0);

    // 3. Send it all back to the frontend
    res.status(200).json({
      totalUsers,
      totalProducts,
      liveAuctions,
      pendingProducts,
      totalBids,
      totalAuctionValue
    });
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch analytics", error: error.message });
  }
};

module.exports = { getAnalytics };