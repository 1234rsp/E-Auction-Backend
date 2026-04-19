const router = require("express").Router();
const auctionController = require("../controllers/AuctionController");
const { validateToken, authorizeRoles } = require("../middleware/AuthMiddleware");

// Buyers and Sellers can view live auctions
router.get("/live", validateToken, auctionController.getLiveAuctions);

// Only Admins can officially start an auction
router.post("/start", validateToken, authorizeRoles("admin"), auctionController.createAuction);

router.get("/seller-auctions", validateToken, authorizeRoles("seller"), auctionController.getSellerAuctions);

module.exports = router;