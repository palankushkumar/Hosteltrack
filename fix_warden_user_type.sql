-- This script checks and fixes user_type for all users
-- Run this in MySQL to fix the issue where wardens are redirected to student dashboard

USE hostel_attendance;

-- Step 1: Check current users and their types
SELECT '=== CURRENT USERS ===' as info;
SELECT id, name, email, student_id, user_type FROM users;

-- Step 2: Update users based on email (replace with actual warden email)
-- Uncomment and modify the line below if you know the warden's email
-- UPDATE users SET user_type = 'warden' WHERE email = 'your_warden_email@example.com';

-- Step 3: Alternative: Update users based on name pattern
-- Uncomment if your warden accounts have "warden" in their name
-- UPDATE users SET user_type = 'warden' WHERE name LIKE '%warden%' OR name LIKE '%Warden%';

-- Step 4: Alternative: Update users based on student_id pattern
-- Uncomment if your warden accounts have a specific pattern in student_id
-- UPDATE users SET user_type = 'warden' WHERE student_id LIKE 'WARDEN%';

-- Step 5: Verify the update
SELECT '=== USERS AFTER UPDATE ===' as info;
SELECT id, name, email, student_id, user_type FROM users;
