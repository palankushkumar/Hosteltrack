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

async function autoFixWarden() {
  let connection;
  try {
    connection = await mysql.createConnection(dbConfig);
    console.log('Connected to database');

    // Get all users
    const [users] = await connection.execute(
      'SELECT id, name, email, student_id, user_type FROM users'
    );

    console.log('\n=== CURRENT USERS ===');
    console.table(users);

    // Identify potential warden users
    const potentialWardens = users.filter(user => {
      // Check if name contains 'warden' (case insensitive)
      const hasWardenInName = user.name.toLowerCase().includes('warden');
      // Check if student_id contains 'warden' or 'ward'
      const hasWardenInId = user.student_id.toLowerCase().includes('warden') || 
                           user.student_id.toLowerCase().includes('ward');
      // Check if email contains 'warden'
      const hasWardenInEmail = user.email.toLowerCase().includes('warden');
      
      return hasWardenInName || hasWardenInId || hasWardenInEmail;
    });

    console.log('\n=== POTENTIAL WARDEN USERS (based on name/email/ID patterns) ===');
    console.table(potentialWardens);

    // Check WARDEN_EMAIL environment variable
    const wardenEmail = process.env.WARDEN_EMAIL;
    if (wardenEmail) {
      const [wardenUser] = await connection.execute(
        'SELECT id, name, email, student_id, user_type FROM users WHERE email = ?',
        [wardenEmail]
      );

      if (wardenUser.length > 0) {
        console.log('\n=== WARDEN FROM ENV VARIABLE ===');
        console.table(wardenUser);

        if (wardenUser[0].user_type !== 'warden') {
          console.log(`\nUpdating user_type to 'warden' for ${wardenEmail}...`);
          await connection.execute(
            'UPDATE users SET user_type = ? WHERE email = ?',
            ['warden', wardenEmail]
          );
          console.log('✓ Updated successfully');
        } else {
          console.log('\n✓ User already has correct user_type');
        }
      } else {
        console.log(`\n⚠ No user found with email: ${wardenEmail}`);
      }
    } else {
      console.log('\n⚠ WARDEN_EMAIL not set in .env file');
    }

    // Auto-fix potential wardens if they have wrong user_type
    if (potentialWardens.length > 0) {
      console.log('\n=== AUTO-FIXING POTENTIAL WARDENS ===');
      for (const user of potentialWardens) {
        if (user.user_type !== 'warden') {
          console.log(`Updating ${user.name} (${user.email}) to 'warden'...`);
          await connection.execute(
            'UPDATE users SET user_type = ? WHERE id = ?',
            ['warden', user.id]
          );
          console.log('✓ Updated successfully');
        } else {
          console.log(`✓ ${user.name} already has correct user_type`);
        }
      }
    }

    // Manually update specific users to warden
    console.log('\n=== UPDATING SPECIFIC USERS TO WARDEN ===');
    const wardenEmails = ['vicky@example.com', 'gagandeep@example.com'];
    
    for (const email of wardenEmails) {
      const [user] = await connection.execute(
        'SELECT id, name, email, user_type FROM users WHERE email = ?',
        [email]
      );

      if (user.length > 0) {
        if (user[0].user_type !== 'warden') {
          console.log(`Updating ${user[0].name} (${email}) to 'warden'...`);
          await connection.execute(
            'UPDATE users SET user_type = ? WHERE email = ?',
            ['warden', email]
          );
          console.log('✓ Updated successfully');
        } else {
          console.log(`✓ ${user[0].name} already has correct user_type`);
        }
      } else {
        console.log(`⚠ No user found with email: ${email}`);
      }
    }

    // Show final state
    const [finalUsers] = await connection.execute(
      'SELECT id, name, email, student_id, user_type FROM users'
    );
    console.log('\n=== USERS AFTER FIX ===');
    console.table(finalUsers);

    console.log('\n✓ Auto-fix completed successfully');

  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

autoFixWarden();
