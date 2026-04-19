const router = require("express").Router();
const categoryController = require("../controllers/CategoryController");
const { validateToken, authorizeRoles } = require("../middleware/AuthMiddleware");

// PUBLIC OR LOGGED-IN ROUTE: Anyone can view categories (buyers need this to filter products)
router.get("/", categoryController.getAllCategories);

// ADMIN PROTECTED ROUTES: Only Admins can modify the taxonomy
router.post("/", validateToken, authorizeRoles("admin"), categoryController.createCategory);
router.put("/:id", validateToken, authorizeRoles("admin"), categoryController.updateCategory);
router.delete("/:id", validateToken, authorizeRoles("admin"), categoryController.deleteCategory);

module.exports = router;