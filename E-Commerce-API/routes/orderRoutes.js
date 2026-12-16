
const express = require("express");
const mongoose = require("mongoose");
const router = express.Router();

const Order = require("../models/Order");
const Product = require("../models/Product");

// Create a new order
router.post("/", async (req, res) => {
    const session = await mongoose.startSession();

    try {
        const { userName, products } = req.body;

        if (!userName || !Array.isArray(products) || products.length === 0) {
            return res.status(400).json({
                message: "User name and products are required"
            });
        }

        for (const item of products) {
            if (
                !mongoose.Types.ObjectId.isValid(item.productId) ||
                !Number.isInteger(item.quantity) ||
                item.quantity <= 0
            ) {
                return res.status(400).json({
                    message: "Invalid product ID or quantity"
                });
            }
        }

        let createdOrder;

        await session.withTransaction(async () => {
            const orderProducts = [];
            let totalAmount = 0;

            for (const item of products) {
                const product = await Product.findById(
                    item.productId
                ).session(session);

                if (!product) {
                    throw new Error("Product not found: " + item.productId);
                }

                if (product.stock < item.quantity) {
                    throw new Error(
                        "Insufficient stock for " + product.name
                    );
                }

                orderProducts.push({
                    productId: product._id,
                    quantity: item.quantity,
                    price: product.price
                });

                totalAmount += product.price * item.quantity;

                product.stock -= item.quantity;
                await product.save({ session });
            }

            const orders = await Order.create(
                [{
                    userName,
                    products: orderProducts,
                    totalAmount,
                    orderStatus: "Pending"
                }],
                { session }
            );

            createdOrder = orders[0];
        });

        res.status(201).json({
            message: "Order created successfully",
            order: createdOrder
        });

    } catch (error) {
        res.status(400).json({
            message: error.message
        });
    } finally {
        await session.endSession();
    }
});

// Get all orders
router.get("/", async (req, res) => {
    try {
        const orders = await Order.find()
            .populate("products.productId");

        res.status(200).json(orders);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// Get order by ID
router.get("/:id", async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({
                message: "Invalid order ID"
            });
        }

        const order = await Order.findById(req.params.id)
            .populate("products.productId");

        if (!order) {
            return res.status(404).json({
                message: "Order not found"
            });
        }

        res.status(200).json(order);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// Update order status
router.put("/:id/status", async (req, res) => {
    try {
        const { orderStatus } = req.body;

        const validStatuses = [
            "Pending",
            "Processing",
            "Shipped",
            "Delivered"
        ];

        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({
                message: "Invalid order ID"
            });
        }

        if (!validStatuses.includes(orderStatus)) {
            return res.status(400).json({
                message: "Invalid order status"
            });
        }

        const order = await Order.findByIdAndUpdate(
            req.params.id,
            { orderStatus },
            { new: true, runValidators: true }
        );

        if (!order) {
            return res.status(404).json({
                message: "Order not found"
            });
        }

        res.status(200).json({
            message: "Order status updated successfully",
            order
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

module.exports = router;
