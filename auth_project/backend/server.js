const express = require("express");
const session = require("express-session");
const bodyParser = require("body-parser");
const path = require("path");

const app = express();

// Middleware
app.use(bodyParser.urlencoded({ extended: true }));
app.use(bodyParser.json());
app.use(express.static("views"));
app.use(
  session({
    secret: "secret_key_change_in_production",
    resave: false,
    saveUninitialized: false,
    cookie: { 
      secure: false, // Set to true in production with HTTPS
      httpOnly: true,
      maxAge: 24 * 60 * 60 * 1000 // 24 hours
    }
  })
);

// Routes
const authRoutes = require("./routes/auth");
app.use("/", authRoutes);

app.listen(3000, () => console.log("Server running on http://localhost:3000"));