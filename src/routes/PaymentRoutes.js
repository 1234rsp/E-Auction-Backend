const router = require("express").Router();
const paymentController = require("../controllers/PaymentController");
const { validateToken, authorizeRoles } = require("../middleware/AuthMiddleware");

router.post("/verify", validateToken, authorizeRoles("buyer"), paymentController.verifyAndCreatePayment);
router.get("/my-payments", validateToken, authorizeRoles("buyer"), paymentController.getBuyerPayments);

module.exports = router;