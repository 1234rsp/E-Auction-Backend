const router = require("express").Router()
const productController = require("../controllers/ProductController")
const upload  = require("../middleware/UploadMiddleware")
// const testMiddleware = require("../middleware/TestMiddleware")
const {validateToken} = require("../middleware/AuthMiddleware")

router.get("/products",validateToken,productController.getProducts)
router.get("/product/:id",validateToken,productController.getProductById)
router.post("/product",validateToken,upload.single("image"),productController.createProduct)
router.put("/product/:id",validateToken,upload.single("image"),productController.updateProduct)
router.delete("/product/:id",validateToken,productController.deleteProduct)

module.exports = router