const Category = require("../models/CategoryModel");

// 1. GET ALL CATEGORIES
const getAllCategories = async (req, res) => {
  try {
    // Sort by newest first
    const categories = await Category.find().sort({ createdAt: -1 });
    res.status(200).json({ success: true, categories });
  } catch (error) {
    res.status(500).json({ success: false, message: "Failed to fetch categories", error: error.message });
  }
};

// 2. CREATE A NEW CATEGORY (Admin Only)
const createCategory = async (req, res) => {
  try {
    const { name, description } = req.body;

    // Check if it already exists
    const existingCategory = await Category.findOne({ name });
    if (existingCategory) {
      return res.status(400).json({ success: false, message: "A category with this name already exists." });
    }

    const newCategory = await Category.create({ name, description });
    res.status(201).json({ success: true, message: "Category created successfully", category: newCategory });
  } catch (error) {
    res.status(500).json({ success: false, message: "Failed to create category", error: error.message });
  }
};

// 3. UPDATE A CATEGORY (Admin Only)
const updateCategory = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description } = req.body;

    const updatedCategory = await Category.findByIdAndUpdate(
      id,
      { name, description },
      { new: true, runValidators: true }
    );

    if (!updatedCategory) {
      return res.status(404).json({ success: false, message: "Category not found." });
    }

    res.status(200).json({ success: true, message: "Category updated successfully", category: updatedCategory });
  } catch (error) {
    // Handle specific MongoDB duplicate key error during update
    if (error.code === 11000) {
      return res.status(400).json({ success: false, message: "Category name must be unique." });
    }
    res.status(500).json({ success: false, message: "Failed to update category", error: error.message });
  }
};

// 4. DELETE A CATEGORY (Admin Only)
const deleteCategory = async (req, res) => {
  try {
    const { id } = req.params;

    const deletedCategory = await Category.findByIdAndDelete(id);
    
    if (!deletedCategory) {
      return res.status(404).json({ success: false, message: "Category not found." });
    }

    res.status(200).json({ success: true, message: "Category deleted successfully." });
  } catch (error) {
    res.status(500).json({ success: false, message: "Failed to delete category", error: error.message });
  }
};

module.exports = {
  getAllCategories,
  createCategory,
  updateCategory,
  deleteCategory
};