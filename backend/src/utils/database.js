const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'hostel_attendance',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
};

const pool = mysql.createPool(dbConfig);

// Test database connection
const testConnection = async () => {
  try {
    const connection = await pool.getConnection();
    console.log('Database connected successfully');
    connection.release();
  } catch (error) {
    console.error('Database connection failed:', error);
  }
};

// Initialize database tables
const initializeDatabase = async () => {
  try {
    const connection = await pool.getConnection();
    
    // Create users table
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        student_id VARCHAR(100) UNIQUE NOT NULL,
        user_type ENUM('student', 'warden') DEFAULT 'student',
        department VARCHAR(100),
        year VARCHAR(20),
        room_no VARCHAR(20),
        photo VARCHAR(255),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    
    // Add missing columns if they don't exist (for existing tables)
    const columnsToAdd = [
      { name: 'user_type', sql: "user_type ENUM('student', 'warden') DEFAULT 'student'" },
      { name: 'department', sql: 'department VARCHAR(100)' },
      { name: 'year', sql: 'year VARCHAR(20)' },
      { name: 'room_no', sql: 'room_no VARCHAR(20)' },
      { name: 'photo', sql: 'photo VARCHAR(255)' }
    ];

    for (const column of columnsToAdd) {
      try {
        await connection.execute(`
          ALTER TABLE users 
          ADD COLUMN ${column.sql}
        `);
        console.log(`Added column: ${column.name}`);
      } catch (alterError) {
        // Column already exists, ignore error
        if (alterError.code === 'ER_DUP_FIELDNAME') {
          console.log(`Column ${column.name} already exists`);
        } else {
          console.log(`Note: ${column.name} column error:`, alterError.message);
        }
      }
    }
    
    // Create attendance table
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS attendance (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        student_id VARCHAR(100) NOT NULL,
        date DATE NOT NULL,
        time TIME NOT NULL,
        latitude DECIMAL(10, 8) NOT NULL,
        longitude DECIMAL(11, 8) NOT NULL,
        status ENUM('Present', 'Absent') NOT NULL,
        qr_code_data VARCHAR(255) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id),
        UNIQUE KEY unique_attendance (user_id, date)
      )
    `);
    
    // Create qr_codes table for dynamic QR codes
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS qr_codes (
        id INT AUTO_INCREMENT PRIMARY KEY,
        code_data VARCHAR(255) NOT NULL,
        expires_at TIMESTAMP NOT NULL,
        is_active BOOLEAN DEFAULT TRUE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create leave_requests table
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS leave_requests (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        reason TEXT NOT NULL,
        from_date DATE NOT NULL,
        to_date DATE NOT NULL,
        status ENUM('pending', 'approved', 'rejected') DEFAULT 'pending',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      )
    `);

    // Create notifications table
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS notifications (
        id INT AUTO_INCREMENT PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        message TEXT NOT NULL,
        type VARCHAR(50) DEFAULT 'info',
        is_read BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    
    console.log('Database tables initialized successfully');

    // Seed default accounts so the app is usable out of the box
    const defaultWardenEmail = 'warden@hostel.com';
    const [existingWarden] = await connection.execute(
      'SELECT id FROM users WHERE (email = ? OR student_id = ?) LIMIT 1',
      [defaultWardenEmail, 'WARDEN001']
    );
    if (existingWarden.length === 0) {
      const hashed = await bcrypt.hash('warden12345', 10);
      await connection.execute(
        `INSERT INTO users (name, email, password, student_id, user_type) VALUES (?, ?, ?, ?, 'warden')`,
        ['Warden', defaultWardenEmail, hashed, 'WARDEN001']
      );
      console.log('Default warden created:', defaultWardenEmail);
    }

    connection.release();
  } catch (error) {
    console.error('Error initializing database:', error);
  }
};

module.exports = {
  pool,
  testConnection,
  initializeDatabase
};
