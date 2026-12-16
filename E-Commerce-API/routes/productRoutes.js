
const express = require("express");
const router = express.Router();

const Product = require("../models/Product");

// 1. CREATE PRODUCT
router.post("/", async (req, res) => {
    try {
        const { name, description, price, category, stock } = req.body;

        if (!name || !description || !category ||
            price === undefined || stock === undefined) {
            return res.status(400).json({
                message: "All product fields are required"
            });
        }

        if (!Number.isFinite(price) || price < 0 ||
            !Number.isInteger(stock) || stock < 0) {
            return res.status(400).json({
                message: "Price must be non-negative and stock must be a non-negative integer"
            });
        }

        const product = await Product.create({
            name,
            description,
            price,
            category,
            stock
        });

        res.status(201).json({
            message: "Product created successfully",
            product
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// 2. GET ALL PRODUCTS
router.get("/", async (req, res) => {
    try {
        const products = await Product.find();

        res.status(200).json(products);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// 3. GET PRODUCT BY ID
router.get("/:id", async (req, res) => {
    try {
        if (!/^[a-fA-F0-9]{24}$/.test(req.params.id)) {
            return res.status(400).json({
                message: "Invalid product ID"
            });
        }

        const product = await Product.findById(req.params.id);

        if (!product) {
            return res.status(404).json({
                message: "Product not found"
            });
        }

        res.status(200).json(product);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// 4. UPDATE PRODUCT
router.put("/:id", async (req, res) => {
    try {
        if (!/^[a-fA-F0-9]{24}$/.test(req.params.id)) {
            return res.status(400).json({
                message: "Invalid product ID"
            });
        }

        const { name, description, price, category, stock } = req.body;

        if (price !== undefined &&
            (!Number.isFinite(price) || price < 0)) {
            return res.status(400).json({
                message: "Price must be a non-negative number"
            });
        }

        if (stock !== undefined &&
            (!Number.isInteger(stock) || stock < 0)) {
            return res.status(400).json({
                message: "Stock must be a non-negative integer"
            });
        }

        const updates = {};
        if (name !== undefined) updates.name = name;
        if (description !== undefined) updates.description = description;
        if (price !== undefined) updates.price = price;
        if (category !== undefined) updates.category = category;
        if (stock !== undefined) updates.stock = stock;

        const product = await Product.findByIdAndUpdate(
            req.params.id,
            updates,
            { new: true, runValidators: true }
        );

        if (!product) {
            return res.status(404).json({
                message: "Product not found"
            });
        }

        res.status(200).json({
            message: "Product updated successfully",
            product
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// 5. DELETE PRODUCT
router.delete("/:id", async (req, res) => {
    try {
        if (!/^[a-fA-F0-9]{24}$/.test(req.params.id)) {
            return res.status(400).json({
                message: "Invalid product ID"
            });
        }

        const product = await Product.findByIdAndDelete(req.params.id);

        if (!product) {
            return res.status(404).json({
                message: "Product not found"
            });
        }

        res.status(200).json({
            message: "Product deleted successfully"
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

module.exports = router;
