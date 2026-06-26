// Quick test to verify frontend-backend connection
const axios = require('axios');

async function testConnection() {
  console.log('🧪 Testing Frontend-Backend Connection...\n');
  
  try {
    // Test health endpoint
    console.log('1. Testing health endpoint...');
    const healthResponse = await axios.get('http://localhost:5000/api/health');
    console.log('✅ Health endpoint working:', healthResponse.data.message);
    
    // Test user registration
    console.log('\n2. Testing user registration...');
    const registerResponse = await axios.post('http://localhost:5000/api/auth/register', {
      name: 'Test User',
      email: 'test@example.com',
      password: 'password123',
      studentId: 'TEST001'
    });
    console.log('✅ Registration working:', registerResponse.data.message);
    
    // Test user login
    console.log('\n3. Testing user login...');
    const loginResponse = await axios.post('http://localhost:5000/api/auth/login', {
      email: 'test@example.com',
      password: 'password123'
    });
    console.log('✅ Login working:', loginResponse.data.message);
    console.log('✅ Token received:', loginResponse.data.token.substring(0, 50) + '...');
    
    // Test QR code generation
    console.log('\n4. Testing QR code generation...');
    const qrResponse = await axios.get('http://localhost:5000/api/qr/generate', {
      headers: {
        'Authorization': `Bearer ${loginResponse.data.token}`
      }
    });
    console.log('✅ QR code generation working:', qrResponse.data.message);
    
    console.log('\n🎉 All tests passed! The system is working correctly.');
    console.log('\n📝 Test credentials:');
    console.log('   Email: test@example.com');
    console.log('   Password: password123');
    console.log('   Student ID: TEST001');
    
    console.log('\n🚀 You can now login with these credentials in the frontend!');
    
  } catch (error) {
    console.error('❌ Test failed:', error.message);
    if (error.response) {
      console.error('Response data:', error.response.data);
    }
  }
}

testConnection();
