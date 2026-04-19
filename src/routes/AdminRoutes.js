const router = require("express").Router();
const adminController = require("../controllers/AdminController");
const auctionController = require("../controllers/AuctionController"); 
// 👉 IMPORT THE BID CONTROLLER
const bidController = require("../controllers/BidController"); 

const { validateToken, authorizeRoles } = require("../middleware/AuthMiddleware");

// Only admins can access these routes
router.get("/analytics", validateToken, authorizeRoles("admin"), adminController.getAnalytics);
router.get("/auctions", validateToken, authorizeRoles("admin"), auctionController.getAllAuctions);

// 👉 NEW: The route React is looking for to build the Bid Audit Log!
router.get("/bids", validateToken, authorizeRoles("admin"), bidController.getAllBids);

module.exports = router;