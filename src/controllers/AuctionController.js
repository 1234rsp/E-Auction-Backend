const Auction = require("../models/AuctionModel");
const Product = require("../models/ProductModel");

// 1. GET LIVE AUCTIONS (For the Buyer Home/Feed)
const getLiveAuctions = async (req, res) => {
  try {
    const liveAuctions = await Auction.find({
      status: "Active",
      endTime: { $gt: new Date() },
    })
      .populate("product")
      .populate("seller", "name")
      .sort({ endTime: 1 }); 

    res.status(200).json({ auctions: liveAuctions });
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch live auctions", error: error.message });
  }
};

// 2. CREATE/START AUCTION (Triggered by Admin)
const createAuction = async (req, res) => {
  try {
    const { productId, durationInDays } = req.body;

    const product = await Product.findById(productId);
    if (!product) return res.status(404).json({ message: "Product not found" });

    //  NEW: Calculate End Time based on the "1_hour" string or standard days
    const endTime = new Date();
    const duration = durationInDays || product.auctionDuration;

    if (parseInt(duration) === 999) {
      endTime.setHours(endTime.getHours() + 1); // Adds exactly 1 hour
    } else {
      endTime.setDate(endTime.getDate() + parseInt(duration)); // Adds standard days
    }

    const newAuction = await Auction.create({
      product: product._id,
      seller: product.seller,
      startingPrice: product.basePrice,
      currentHighestBid: 0, 
      endTime: endTime,
      status: "Active",
    });

    product.status = "Active";
    await product.save();

    res.status(201).json({ message: "Auction started successfully", auction: newAuction });
  } catch (error) {
    res.status(500).json({ message: "Failed to start auction", error: error.message });
  }
};

// 3. GET SELLER'S AUCTIONS
const getSellerAuctions = async (req, res) => {
  try {
    const auctions = await Auction.find({ seller: req.user.id })
      .populate("product") 
      .populate("highestBidder", "name email")
      .sort({ createdAt: -1 });

    res.status(200).json({ auctions });
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch your auctions", error: error.message });
  }
};

// 4. GET ALL AUCTIONS (For Admin Dashboard & CSV Exports)
const getAllAuctions = async (req, res) => {
  try {
    const auctions = await Auction.find()
      .populate("product")
      .populate("seller", "name email")
      .populate("highestBidder", "name email")
      .sort({ createdAt: -1 });

    res.status(200).json({ auctions });
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch all auctions", error: error.message });
  }
};

module.exports = { 
  getLiveAuctions, 
  createAuction, 
  getSellerAuctions, 
  getAllAuctions 
};