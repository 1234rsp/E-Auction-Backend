const router = require("express").Router();
const { getMyNotifications, markAsRead } = require("../controllers/NotificationController");
const { validateToken } = require("../middleware/AuthMiddleware");

router.get("/my-alerts", validateToken, getMyNotifications);
router.put("/:id/read", validateToken, markAsRead);

module.exports = router;