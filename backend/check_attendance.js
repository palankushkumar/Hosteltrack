const mysql = require('mysql2/promise');

// Load environment variables manually
const fs = require('fs');
const envPath = '.env';
if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, 'utf8');
  envContent.split('\n').forEach(line => {
    const [key, ...valueParts] = line.split('=');
    if (key && valueParts.length > 0) {
      process.env[key.trim()] = valueParts.join('=').trim();
    }
  });
}

const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'hostel_attendance'
};

async function checkAttendance() {
  let connection;
  try {
    connection = await mysql.createConnection(dbConfig);
    console.log('Connected to database');

    // Get all attendance records
    const [attendance] = await connection.execute(
      'SELECT * FROM attendance ORDER BY date DESC, time DESC LIMIT 10'
    );

    console.log('\n=== ATTENDANCE RECORDS ===');
    if (attendance.length === 0) {
      console.log('No attendance records found in database');
    } else {
      console.table(attendance);
    }

    // Get all users
    const [users] = await connection.execute(
      'SELECT id, name, email, student_id FROM users'
    );

    console.log('\n=== USERS ===');
    console.table(users);

  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

checkAttendance();
