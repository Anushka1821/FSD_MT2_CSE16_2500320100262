
const express = require("express");
const router = express.Router();

const Cart = require("../models/Cart");
const Product = require("../models/Product");

// Add product to cart
router.post("/add", async (req, res) => {
    try {
        const { userName, productId, quantity } = req.body;

        if (!userName || !productId || !Number.isInteger(quantity) || quantity <= 0) {
            return res.status(400).json({
                message: "Valid userName, productId and positive quantity are required"
            });
        }

        const product = await Product.findById(productId);

        if (!product) {
            return res.status(404).json({ message: "Product not found" });
        }

        let cart = await Cart.findOne({ userName });

        if (!cart) {
            cart = new Cart({ userName, items: [] });
        }

        const item = cart.items.find(
            item => item.productId.toString() === productId
        );

        const newQuantity = item ? item.quantity + quantity : quantity;

        if (newQuantity > product.stock) {
            return res.status(400).json({
                message: "Requested quantity exceeds available stock"
            });
        }

        if (item) {
            item.quantity = newQuantity;
        } else {
            cart.items.push({ productId, quantity });
        }

        await cart.save();

        res.status(200).json({
            message: "Product added to cart successfully",
            cart
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// Get cart details
router.get("/:userName", async (req, res) => {
    try {
        const cart = await Cart.findOne({
            userName: req.params.userName
        }).populate("items.productId");

        if (!cart) {
            return res.status(404).json({ message: "Cart not found" });
        }

        res.status(200).json(cart);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// Update product quantity
router.put("/update/:userName/:productId", async (req, res) => {
    try {
        const { quantity } = req.body;
        const { userName, productId } = req.params;

        if (!Number.isInteger(quantity) || quantity <= 0) {
            return res.status(400).json({
                message: "Quantity must be a positive integer"
            });
        }

        const product = await Product.findById(productId);

        if (!product) {
            return res.status(404).json({ message: "Product not found" });
        }

        if (quantity > product.stock) {
            return res.status(400).json({
                message: "Requested quantity exceeds available stock"
            });
        }

        const cart = await Cart.findOne({ userName });

        if (!cart) {
            return res.status(404).json({ message: "Cart not found" });
        }

        const item = cart.items.find(
            item => item.productId.toString() === productId
        );

        if (!item) {
            return res.status(404).json({
                message: "Product not found in cart"
            });
        }

        item.quantity = quantity;
        await cart.save();

        res.status(200).json({
            message: "Cart quantity updated successfully",
            cart
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// Remove product from cart
router.delete("/remove/:userName/:productId", async (req, res) => {
    try {
        const { userName, productId } = req.params;

        const cart = await Cart.findOne({ userName });

        if (!cart) {
            return res.status(404).json({ message: "Cart not found" });
        }

        const oldLength = cart.items.length;

        cart.items = cart.items.filter(
            item => item.productId.toString() !== productId
        );

        if (cart.items.length === oldLength) {
            return res.status(404).json({
                message: "Product not found in cart"
            });
        }

        await cart.save();

        res.status(200).json({
            message: "Product removed from cart successfully",
            cart
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

module.exports = router;
