const mongoose = require("mongoose");

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Product name is required"],
      trim: true,
    },
    description: {
      type: String,
      required: [true, "Product description is required"],
    },
    category: {
      type: String,
      required: true,
      trim: true 
    },
    basePrice: {
      type: Number,
      required: [true, "Starting price is required"],
      min: [1, "Price must be at least 1"],
    },
    image: {
      type: String,
      required: [true, "Product image is required"],
      // This will store your Cloudinary URL
    },
    seller: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "users", // Ties this product to a specific user
      required: true,
    },
    auctionDuration: {
      type: Number, // Storing duration in days (e.g., 3, 7, 14)
      required: true,
      default: 7,
    },
    status: {
      type: String,
      enum: ["Pending Review", "Active", "Sold", "Expired", "Rejected"],
      default: "Pending Review", // Requires Admin approval before going live
    },
  },
  { timestamps: true } // Automatically adds createdAt and updatedAt
);

module.exports = mongoose.model("product", productSchema);