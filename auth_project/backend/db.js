const mysql = require("mysql2");

const conn = mysql.createConnection({
  host: "localhost",
  user: "root",
  password: "",
  database: "auth_demo"
});

conn.connect(err => {
  if (err) {
    console.error("MySQL connection error:", err);
    // Create database and table if they don't exist
    if (err.code === 'ER_BAD_DB_ERROR') {
      const setupConn = mysql.createConnection({
        host: "localhost",
        user: "root",
        password: ""
      });
      
      setupConn.connect((setupErr) => {
        if (setupErr) throw setupErr;
        
        console.log("Creating database and table...");
        setupConn.query("CREATE DATABASE IF NOT EXISTS auth_demo", (dbErr) => {
          if (dbErr) throw dbErr;
          
          setupConn.query("USE auth_demo", (useErr) => {
            if (useErr) throw useErr;
            
            const createTableQuery = `
              CREATE TABLE IF NOT EXISTS users (
                id INT AUTO_INCREMENT PRIMARY KEY,
                username VARCHAR(50) UNIQUE NOT NULL,
                email VARCHAR(100) UNIQUE NOT NULL,
                password VARCHAR(255) NOT NULL,
                role ENUM('user', 'admin') DEFAULT 'user',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
              )
            `;
            
            setupConn.query(createTableQuery, (tableErr) => {
              if (tableErr) throw tableErr;
              console.log("Database and table created successfully");
              setupConn.end();
            });
          });
        });
      });
    }
    return;
  }
  console.log("MySQL Connected!");
});

module.exports = conn;