const Bid = require("../models/BidModel");
const Auction = require("../models/AuctionModel");
const User = require("../models/UserModel"); 
const Product = require("../models/ProductModel");
const mailSend = require("../utils/MailUtils");
const { sendDirectNotification, sendRoleBasedNotification } = require("../utils/NotificationService");
// Ensure this path perfectly matches your folder structure (utils vs templates)
const { notificationTemplate } = require("../templates/EmailTemplates"); 

// 1. PLACE A BID
const placeBid = async (req, res) => {
  try {
    const { auctionId, amount } = req.body;
    const bidderId = req.user.id; 

    // Step 1: Find the auction and the bidder
    const auction = await Auction.findById(auctionId).populate("product", "name");
    const currentBidder = await User.findById(bidderId); 
    
    if (!auction) return res.status(404).json({ message: "Auction not found" });

    // Step 2: Validate Auction Status & Time
    if (auction.status !== "Active" || new Date() > new Date(auction.endTime)) {
      return res.status(400).json({ message: "This auction has ended." });
    }

    // Step 3: Prevent sellers from bidding on their own items
    if (auction.seller.toString() === bidderId) {
      return res.status(403).json({ message: "You cannot bid on your own product." });
    }

    // Step 4: Smart Bid Validation
    const minimumRequiredBid = auction.currentHighestBid > 0 
      ? auction.currentHighestBid 
      : auction.startingPrice;

    if (amount <= minimumRequiredBid) {
      return res.status(400).json({ 
        message: `Bid must be higher than $${minimumRequiredBid}` 
      });
    }

    // Save the previous highest bidder to notify them later
    const previousHighestBidder = auction.highestBidder;

    // Step 5: Save the new Bid to the ledger
    const newBid = await Bid.create({
      auction: auctionId,
      bidder: bidderId,
      amount: amount,
    });

    // Step 6: Update the Auction with the new highest bid
    auction.currentHighestBid = amount;
    auction.highestBidder = bidderId;
    await auction.save();

    // 👉 Notify the specific Seller
    await sendDirectNotification(
      auction.seller, 
      "New Bid Received! 💰", 
      `Awesome news! Your auction for "${auction.product.name}" just received a ₹${amount} bid.`,
      "success",
      "/seller/auctions"
    );

    // 👉 Notify the Admins 
    await sendRoleBasedNotification(
      "admin", 
      "Platform Activity", 
      `${currentBidder.name} placed a ₹${amount} bid on "${auction.product.name}".`,
      "info",
      "/admin/auctions"
    );

    // 👉 Automated "Outbid" In-App & Email Notifications
    if (previousHighestBidder && previousHighestBidder.toString() !== bidderId) {
       
       // 1. Send the In-App Notification to the previous bidder
       await sendDirectNotification(
         previousHighestBidder,
         "You've been outbid! ⚠️",
         `Someone just placed a higher bid of ₹${amount} on "${auction.product.name}". Place a new bid to stay in the lead!`,
         "warning", // Triggers the yellow warning icon in your UI
         "/buyer/auctions"
       );

       // 2. Send the Email 
       try {
         const previousUser = await User.findById(previousHighestBidder);
         
         if (previousUser && previousUser.email) {
           await mailSend({ 
             to: previousUser.email, 
             subject: `⚠️ You've been outbid on ${auction.product.name}!`, 
             html: notificationTemplate(
               "Outbid Alert!", 
               `Hi ${previousUser.name}, someone just placed a higher bid of <strong>₹${amount}</strong> on <strong>${auction.product.name}</strong>. Don't lose out on this item!`,
               "/buyer/auctions"
             )
           });
           console.log(`Outbid email sent to ${previousUser.email}`);
         }
       } catch (mailError) {
         console.error("Failed to send outbid email:", mailError);
       }
    }

    res.status(201).json({ message: "Bid placed successfully!", bid: newBid });
  } catch (error) {
    res.status(500).json({ message: "Failed to place bid", error: error.message });
  }
};

// 2. GET MY BIDS (For the Buyer's "My Bids" Dashboard)
const getMyBids = async (req, res) => {
  try {
    const myBids = await Bid.find({ bidder: req.user.id })
      .populate({
        path: "auction",
        select: "currentHighestBid highestBidder endTime status", 
        populate: { path: "product", select: "name image" }
      })
      .sort({ createdAt: -1 });

    const enrichedBids = myBids.map((bid) => {
      // 1. Is this user the current highest bidder?
      const userIsHighest = bid.auction?.highestBidder?.toString() === req.user.id;
      
      // 2. 👉 NEW: Is THIS specific bid amount the one that won?
      const isTheHighestBidAmount = bid.amount === bid.auction?.currentHighestBid;

      // It is only a winning bid if BOTH are true
      const isWinning = userIsHighest && isTheHighestBidAmount;

      // 👉 NEW: Create a smart text status for your frontend UI
      let uiStatus = "Outbid"; // Default to outbid
      if (isWinning) {
        uiStatus = bid.auction.status === "Ended" ? "Won" : "Highest Bid";
      }

      return {
        ...bid.toObject(), 
        isWinning: isWinning,
        bidStatus: uiStatus // Pass the string to the frontend
      };
    });

    res.status(200).json({ myBids: enrichedBids });
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch your bids", error: error.message });
  }
};

// 3. GET ALL BIDS (For Admin System Audit Log)
const getAllBids = async (req, res) => {
  try {
    const bids = await Bid.find()
      .populate("auction", "currentHighestBid") 
      .sort({ createdAt: -1 });

    res.status(200).json({ bids });
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch audit log", error: error.message });
  }
};

// 4. GET BID HISTORY FOR A SPECIFIC AUCTION (For Admin Modal)
const getAuctionBids = async (req, res) => {
  try {
    const { auctionId } = req.params;
    
    const bids = await Bid.find({ auction: auctionId })
      .populate("bidder", "name email") // Get the bidder's details
      .sort({ amount: -1 }); // Sort highest bid to lowest bid

    res.status(200).json({ bids });
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch bid history" });
  }
};

module.exports = { placeBid, getMyBids, getAllBids, getAuctionBids };