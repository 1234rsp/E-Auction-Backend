const router = require("express").Router();
const dashboardController = require("../controllers/DashboardController");
const { validateToken, authorizeRoles } = require("../middleware/AuthMiddleware");

router.get("/buyer", validateToken, authorizeRoles("buyer"), dashboardController.getBuyerStats);

router.get("/seller", validateToken, authorizeRoles("seller"), dashboardController.getSellerStats);

module.exports = router;