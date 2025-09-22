import express from "express";
import cors from "cors";
import { db } from "./firebase.js";
import Razorpay from "razorpay";

const app = express();
app.use(cors());
app.use(express.json());

// Initialize Razorpay
// IMPORTANT: Replace 'YOUR_KEY_SECRET' with your actual Test Key Secret from the Razorpay dashboard.
const razorpay = new Razorpay({
    key_id: 'rzp_test_RILiqcYwv0wYWC',
    key_secret: 'uIwD8bC1EKA0WTbJpPidxheb' 
});

app.get("/", (req, res) => {
  res.status(200).send("API server is running successfully! 🎉");
});

// GET all orders
app.get("/orders", async (req, res) => {
  try {
    const snapshot = await db.collection("orders").get();
    const orders = snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    }));
    res.status(200).json(orders);
  } catch (error) {
    console.error("Error fetching orders:", error);
    res.status(500).json({ message: "Failed to fetch orders" });
  }
});

// GET a single order by its ID
app.get("/orders/:id", async (req, res) => {
  try {
    const orderId = req.params.id;
    const docSnap = await db.collection("orders").doc(orderId).get();

    if (docSnap.exists) {
      res.status(200).json({ id: docSnap.id, ...docSnap.data() });
    } else {
      res.status(404).json({ message: "Order not found" });
    }
  } catch (error) {
    console.error("Error fetching single order:", error);
    res.status(500).json({ message: "Failed to fetch order" });
  }
});

// POST a new order
app.post("/orders", async (req, res) => {
  try {
    console.log("Received order request:", req.body);

    const { orderNumber, userId, restaurantId, items, totalAmount, paymentId, orderStatus } = req.body;
    
    if (!userId || !restaurantId || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: "Invalid order data" });
    }

    // Create order document in Firestore
    const docRef = await db.collection("orders").add({
      orderNumber,
      userId,
      restaurantId,
      items,
      totalAmount,
      paymentId: paymentId || null,
      status: orderStatus || "Pending", // Use status from request, default to "Pending"
      createdAt: new Date(),
    });

    console.log("Order successfully placed:", docRef.id);

    res.status(201).json({ 
      id: docRef.id, 
      orderNumber,
      ...req.body 
    });
  } catch (error) {
    console.error("Error placing order:", error);
    res.status(500).json({ message: "Failed to place order" });
  }
});

// Razorpay - Create Order Endpoint
app.post("/payment/create-order", async (req, res) => {
    const { amount, currency } = req.body;
    const options = {
        amount: amount * 100, // amount in the smallest currency unit (paise for INR)
        currency,
        receipt: `receipt_order_${new Date().getTime()}`
    };

    try {
        const order = await razorpay.orders.create(options);
        if (!order) {
            return res.status(500).send('Error creating Razorpay order');
        }
        res.json({ order });
    } catch (error) {
        console.error('Error creating Razorpay order:', error);
        res.status(500).send('Something went wrong while creating the order');
    }
});

// PUT - Mark an order as done
app.put("/orders/:id", async (req, res) => {
  try {
    const orderId = req.params.id;
    await db.collection("orders").doc(orderId).update({ status: "Done" });

    res.status(200).json({ message: "Order marked as done" });
  } catch (error) {
    console.error("Error updating order:", error);
    res.status(500).json({ message: "Failed to update order" });
  }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});