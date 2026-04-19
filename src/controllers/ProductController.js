const Product = require("../models/ProductModel");
const User = require("../models/UserModel"); 
const { sendRoleBasedNotification } = require("../utils/NotificationService");

// 1. CREATE PRODUCT (Seller only)
const createProduct = async (req, res) => {
  try {
    // Check if image was uploaded
    if (!req.file) {
      return res.status(400).json({ message: "Product image is required" });
    }

    //  NEW: Fetch the seller's full details from the DB using the ID from the token
    // This is the "Magic Fix" for the undefined name!
    const seller = await User.findById(req.user.id);
    if (!seller) {
      return res.status(404).json({ message: "Seller account not found" });
    }

    const newProduct = new Product({
      name: req.body.name,
      description: req.body.description,
      category: req.body.category,
      basePrice: req.body.basePrice,
      auctionDuration: req.body.auctionDuration,
      seller: req.user.id, 
      image: req.file.path, 
      status: "Pending Review" 
    });

    const savedProduct = await newProduct.save();

    //  UPGRADED: Now using seller.name instead of req.user.name
    await sendRoleBasedNotification(
      "admin", 
      "New Product Pending Review", 
      `${seller.name} just posted a new product: ${newProduct.name}.`,
      "warning",
      "/admin/products"
    );

    //  Notify all Buyers about the new drop
    await sendRoleBasedNotification(
      "buyer", 
      "New Item Alert! 🚀", 
      `A new ${newProduct.category} item (${newProduct.name}) was just listed!`,
      "success",
      "/buyer/auctions"
    );

    res.status(201).json({
      message: "Product created successfully and is pending admin review.",
      product: savedProduct,
    });
  } catch (err) {
    res.status(500).json({ message: "Failed to create product", error: err.message });
  }
};

// 2. GET ALL PRODUCTS
const getProducts = async (req, res) => {
  try {
    let query = {};

    if (req.user.role === "buyer") {
      query.status = "Active";
    } else if (req.query.myProducts === "true") {
      query.seller = req.user.id;
    }

    const products = await Product.find(query)
      .populate("seller", "name email")
      .sort({ createdAt: -1 });

    res.status(200).json({ products });
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch products", error: err.message });
  }
};

// 3. GET SINGLE PRODUCT
const getProductById = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id).populate("seller", "name email");
    
    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    res.status(200).json({ product });
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch product", error: err.message });
  }
};

// 4. UPDATE PRODUCT
const updateProduct = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    if (product.seller.toString() !== req.user.id && req.user.role !== "admin") {
      return res.status(403).json({ message: "Unauthorized: You do not own this product." });
    }

    if (req.file) {
      req.body.image = req.file.path;
    }

    if (req.user.role === "seller") {
      req.body.status = "Pending Review";
    }

    const updatedProduct = await Product.findByIdAndUpdate(
      req.params.id,
      { $set: req.body },
      { new: true, runValidators: true }
    );

    res.status(200).json({ message: "Product updated successfully", product: updatedProduct });
  } catch (err) {
    res.status(500).json({ message: "Failed to update product", error: err.message });
  }
};

// 5. DELETE PRODUCT
const deleteProduct = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    if (product.seller.toString() !== req.user.id && req.user.role !== "admin") {
      return res.status(403).json({ message: "Unauthorized: You do not own this product." });
    }

    await Product.findByIdAndDelete(req.params.id);

    res.status(200).json({ message: "Product deleted successfully" });
  } catch (err) {
    res.status(500).json({ message: "Failed to delete product", error: err.message });
  }
};

module.exports = {
  createProduct,
  getProducts,
  getProductById,
  updateProduct,
  deleteProduct,
};