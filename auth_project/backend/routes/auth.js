const express = require("express");
const bcrypt = require("bcryptjs");
const conn = require("../db");

const router = express.Router();

// Register Page
router.get("/register", (req, res) => {
  res.sendFile("register.html", { root: "views" });
});

// Check for duplicate users
const checkDuplicateUser = (username, email, callback) => {
  conn.query(
    "SELECT * FROM users WHERE username = ? OR email = ?",
    [username, email],
    (err, results) => {
      if (err) return callback(err);
      
      const duplicates = {
        username: false,
        email: false
      };
      
      if (results.length > 0) {
        results.forEach(user => {
          if (user.username === username) duplicates.username = true;
          if (user.email === email) duplicates.email = true;
        });
      }
      
      callback(null, duplicates);
    }
  );
};

// Register User
router.post("/register", async (req, res) => {
  try {
    const { username, email, password } = req.body;
    
    // Input validation
    if (!username || !email || !password) {
      return res.status(400).json({ error: "All fields are required" });
    }
    
    if (username.length < 3 || username.length > 20) {
      return res.status(400).json({ error: "Username must be 3-20 characters" });
    }
    
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: "Invalid email format" });
    }
    
    if (password.length < 8) {
      return res.status(400).json({ error: "Password must be at least 8 characters" });
    }
    
    // Check for duplicates
    checkDuplicateUser(username, email, async (err, duplicates) => {
      if (err) {
        console.error("Database error:", err);
        return res.status(500).json({ error: "Server error during registration" });
      }
      
      if (duplicates.username && duplicates.email) {
        return res.status(409).json({ error: "Username and email already exist" });
      } else if (duplicates.username) {
        return res.status(409).json({ error: "Username already exists" });
      } else if (duplicates.email) {
        return res.status(409).json({ error: "Email already exists" });
      }
      
      // If no duplicates, create the user
      try {
        const hashedPassword = await bcrypt.hash(password, 12);
        
        conn.query(
          "INSERT INTO users (username, email, password) VALUES (?, ?, ?)",
          [username, email, hashedPassword],
          (insertErr) => {
            if (insertErr) {
              console.error("Insert error:", insertErr);
              return res.status(500).json({ error: "Error creating user" });
            }
            
            res.status(201).json({ message: "User registered successfully" });
          }
        );
      } catch (hashError) {
        console.error("Hash error:", hashError);
        res.status(500).json({ error: "Error processing password" });
      }
    });
  } catch (error) {
    console.error("Registration error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Login Page
router.get("/login", (req, res) => {
  res.sendFile("login.html", { root: "views" });
});

router.post("/login", (req, res) => {
  const { username, password } = req.body;

  conn.query("SELECT * FROM users WHERE username=?", [username], async (err, results) => {
    if (err || results.length === 0) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    const user = results[0];
    const match = await bcrypt.compare(password, user.password);

    if (match) {
      req.session.user = user;
      res.json({ message: "Login successful", redirect: "/dashboard" });
    } else {
      res.status(401).json({ error: "Invalid credentials" });
    }
  });
});

// Dashboard (Protected)
router.get("/dashboard", (req, res) => {
  if (!req.session.user) return res.redirect("/login");
  res.sendFile("dashboard.html", { root: "views" });
});

// Admin Page (Authorization)
router.get("/admin", (req, res) => {
  if (!req.session.user) return res.redirect("/login");
  if (req.session.user.role !== "admin") return res.status(403).send("Access Denied");
  res.sendFile("admin.html", { root: "views" });
});

// Logout
router.get("/logout", (req, res) => {
  req.session.destroy(() => {
    res.redirect("/login");
  });
});

module.exports = router;