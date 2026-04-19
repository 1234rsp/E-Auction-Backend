const Auction = require("../models/AuctionModel");
const Bid = require("../models/BidModel");
const User = require("../models/UserModel");
const Product = require("../models/ProductModel");

// 1. GET BUYER DASHBOARD STATS
const getBuyerStats = async (req, res) => {
  try {
    const userId = req.user.id;

    // Items Won & Total Spent (Matching "ended" or "Paid" status)
    const wonAuctions = await Auction.find({ 
      highestBidder: userId, 
      status: { $in: ["ended", "Paid", "Ended"] } 
    });
    
    const itemsWon = wonAuctions.length;
    const totalSpent = wonAuctions.reduce((sum, auction) => sum + (auction.currentHighestBid || 0), 0);

    // Active Bids: Auctions currently "active" where user has placed a bid
    const userBiddingIds = await Bid.distinct("auction", { bidder: userId });
    const activeBids = await Auction.countDocuments({ 
      _id: { $in: userBiddingIds }, 
      status: { $in: ["active", "Active"] } 
    });

    res.status(200).json({ activeBids, itemsWon, totalSpent });
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch buyer stats", error: error.message });
  }
};

// 2. GET SELLER DASHBOARD STATS
const getSellerStats = async (req, res) => {
  try {
    const sellerId = req.user.id;

    // Active Auctions
    const activeAuctions = await Auction.countDocuments({ 
      seller: sellerId, 
      status: { $in: ["active", "Active"] } 
    });

    // Items Sold & Total Revenue
    const soldAuctions = await Auction.find({ 
      seller: sellerId, 
      status: { $in: ["ended", "Paid", "Ended"] }, 
      highestBidder: { $exists: true, $ne: null } 
    });
    
    const itemsSold = soldAuctions.length;
    const totalRevenue = soldAuctions.reduce((sum, auction) => sum + (auction.currentHighestBid || 0), 0);

    // Dynamic Pending Shipments (Items paid but not yet marked as 'Shipped' in Product model)
    const pendingShipments = await Product.countDocuments({ 
      seller: sellerId, 
      status: "Paid" 
    });

    res.status(200).json({ 
      activeAuctions, 
      itemsSold, 
      totalRevenue, 
      pendingShipments 
    });
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch seller stats", error: error.message });
  }
};

// 3. NEW: GET ADMIN ANALYTICS
const getAdminAnalytics = async (req, res) => {
  try {
    const liveAuctions = await Auction.countDocuments({ status: { $in: ["active", "Active"] } });
    const totalUsers = await User.countDocuments();
    const totalProducts = await Product.countDocuments();
    const pendingProducts = await Product.countDocuments({ isApproved: false });

    // Calculate Platform GMV (Total value of all live items)
    const allActive = await Auction.find({ status: { $in: ["active", "Active"] } });
    const totalAuctionValue = allActive.reduce((sum, auc) => sum + (auc.currentHighestBid || 0), 0);

    res.status(200).json({ 
      liveAuctions, 
      totalUsers, 
      totalProducts, 
      pendingProducts, 
      totalAuctionValue,
      totalBids: await Bid.countDocuments() // Bonus stat for Admin
    });
  } catch (error) {
    res.status(500).json({ message: "Admin analytics error", error: error.message });
  }
};

module.exports = { getBuyerStats, getSellerStats, getAdminAnalytics };