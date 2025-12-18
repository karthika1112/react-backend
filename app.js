// build a web server
const express = require("express");
const mongoose = require("mongoose");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcrypt");
const { rateLimit } = require("express-rate-limit");
const cors = require("cors");
const dotenv = require("dotenv");

dotenv.config();

const port = process.env.PORT;
const app = express();
const secretkey = process.env.SECRTKEY;

// Middleware
app.use(cors());
app.use(express.json());

// Rate limiter
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 55,
});
app.use(limiter);

// DB connection
async function connection() {
  await mongoose.connect(process.env.MONGODBURL);
  console.log("MongoDB Connected");
}


// Product schema
let productschema = new mongoose.Schema({
  title: { type: String, required: true },
  price: { type: Number, required: true },
  img: { type: String, required: true },
});

let finalproducts = mongoose.model("products", productschema);

// User schema
let userschema = new mongoose.Schema({
  username: { type: String, required: true, unique: true },
  email: { type: String, required: true },
  password: { type: String, required: true },
});

let usermodel = mongoose.model("users", userschema);

// Dummy API
app.get("/dummy", (req, res) => {
  const { age, location, name } = req.query;
  res.send(`My name is ${name} and age is ${age} and I live in ${location}`);
});

// ---------------- PRODUCTS APIs ----------------

// Add product
app.post("/products", async (req, res) => {
  try {
    const { title, price, img } = req.body;
    await finalproducts.create({ title, price, img });

    res.status(201).json({ msg: "Product added successfully" });
  } catch (error) {
    res.json({ msg: error.message });
  }
});

// Fetch all products
app.get("/products", async (req, res) => {
  try {
    let products = await finalproducts.find();
    res.json({ products });
  } catch (error) {
    res.json({ msg: error.message });
  }
});

// Fetch single product
app.get("/product/:id", async (req, res) => {
  try {
    let id = req.params.id;
    let product = await finalproducts.findById(id);

    if (!product) return res.json({ msg: "Product not found" });

    res.json({ product });
  } catch (error) {
    res.json({ msg: error.message });
  }
});

// Delete product
app.delete("/deleteproduct", async (req, res) => {
  try {
    const { _id } = req.body;

    let product = await finalproducts.findByIdAndDelete(_id);
    if (!product) return res.json({ msg: "Product not found" });

    res.json({ msg: "Product deleted successfully" });
  } catch (error) {
    res.json({ msg: error.message });
  }
});

// Update product
app.put("/update", async (req, res) => {
  try {
    const { _id, title, price, img } = req.body;

    let updated = await finalproducts.findByIdAndUpdate(
      _id,
      { title, price, img },
      { new: true }
    );

    if (!updated) return res.json({ msg: "Product not found" });

    res.json({
      msg: "Product updated",
      updated,
    });
  } catch (error) {
    res.json({ msg: error.message });
  }
});

// ---------------- AUTH APIs ----------------

// Signup
app.post("/signup", async (req, res) => {
  try {
    const { username, email, password } = req.body;

    let isuser = await usermodel.findOne({ username });
    if (isuser) return res.json({ msg: "User already exists" });

    let hashedpassword = await bcrypt.hash(password, 10);

    await usermodel.create({ username, email, password: hashedpassword });

    res.json({ msg: "Registration Successful" });
  } catch (error) {
    res.json({ msg: error.message });
  }
});

// Signin
app.post("/signin", async (req, res) => {
  try {
    const { username, password } = req.body;

    let userdetails = await usermodel.findOne({ username });
    if (!userdetails) return res.json({ msg: "User not found" });

    let checkpassword = await bcrypt.compare(password, userdetails.password);
    if (!checkpassword)
      return res.json({ msg: "Username or password is wrong" });

    let token = jwt.sign({ username }, secretkey, { expiresIn: "1h" });

    res.json({
      msg: "Login successful",
      token,
    });
  } catch (error) {
    res.json({ msg: error.message });
  }
});

// Start server
app.listen(port, async () => {
  await connection();
  console.log(`Server running on ${port}`);
});
