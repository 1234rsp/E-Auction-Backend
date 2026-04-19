const router = require("express").Router();
const userController = require("../controllers/UserController");
const { validateToken, authorizeRoles } = require("../middleware/AuthMiddleware");

// ==========================================
// 1. PUBLIC ROUTES (No Token Required)
// ==========================================
router.post("/register", userController.registerUser);
router.post("/login", userController.loginUser);
router.post("/forgot-password", userController.forgotPassword);
router.post("/verify-otp", userController.verifyOtp);
router.post("/reset-password/:token", userController.resetPassword);


// ==========================================
// 2. PROTECTED ROUTES (Must be logged in)
// ==========================================
// These power the Profile.jsx page you have in React
router.get("/profile", validateToken, userController.getUserProfile);
router.put("/profile", validateToken, userController.updateUserProfile);


// ==========================================
// 3. ADMIN ROUTES (Must be logged in AND be an Admin)
// ==========================================
// These power the Admin Dashboard (Users.jsx)
router.get("/", validateToken, authorizeRoles("admin"), userController.getUsers);
router.delete("/:id", validateToken, authorizeRoles("admin"), userController.deleteUser);

// Add this line to your UserRoutes.js so the frontend can hit it
router.put("/change-password", validateToken, userController.changePassword);
router.post("/google-auth", userController.googleAuth);

module.exports = router