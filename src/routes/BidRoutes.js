const router = require("express").Router();
const bidController = require("../controllers/BidController");
const { validateToken, authorizeRoles } = require("../middleware/AuthMiddleware");

// Buyers placing new bids
router.post("/place", validateToken, authorizeRoles("buyer"), bidController.placeBid);

// Buyers viewing their own bids
router.get("/my-bids", validateToken, authorizeRoles("buyer"), bidController.getMyBids);

// Admins viewing the entire platform bid audit log
router.get("/bids", validateToken, authorizeRoles("admin"), bidController.getAllBids);

// Admins viewing the history of a specific auction in the modal
router.get("/history/:auctionId", validateToken, bidController.getAuctionBids);

module.exports = router;