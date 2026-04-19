const router = require("express").Router();
const transactionController = require("../controllers/TransactionController");
const { validateToken, authorizeRoles } = require("../middleware/AuthMiddleware");

// Ledger Routes
router.get("/admin-ledger", validateToken, authorizeRoles("admin"), transactionController.getAdminLedger);
router.get("/seller-ledger", validateToken, authorizeRoles("seller"), transactionController.getSellerLedger);

// Checkout Routes
router.post("/create-order", validateToken, authorizeRoles("buyer"), transactionController.createOrder);

// 👉 NEW: The Verify Route (Must be accessible to buyers so their frontend can send the receipt)
router.post("/verify", validateToken, authorizeRoles("buyer"), transactionController.verifyPayment);
router.get("/manual-credit/:auctionId", async (req, res) => {
   const auction = await Auction.findById(req.params.auctionId);
   await Transaction.create({
      auction: auction._id,
      buyer: req.user.id,
      seller: auction.seller,
      amount: auction.currentHighestBid,
      platformFee: auction.currentHighestBid * 0.05,
      netSellerPayout: auction.currentHighestBid * 0.95,
      status: "Completed",
      type: "Buyer Payment"
   });
   res.send("Wallet Credited!");
});

module.exports = router;