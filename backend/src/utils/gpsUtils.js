// Calculate distance between two GPS coordinates using Haversine formula
function calculateDistance(lat1, lon1, lat2, lon2) {
  const R = 6371; // Radius of Earth in kilometers
  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);
  
  const a = 
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
    
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = R * c; // Distance in kilometers
  
  return distance * 1000; // Convert to meters
}

// Convert degrees to radians
function toRadians(degrees) {
  return degrees * (Math.PI / 180);
}

// Check if user is within hostel radius
function isWithinHostelRange(userLat, userLng, hostelLat, hostelLng, radius) {
  const distance = calculateDistance(userLat, userLng, hostelLat, hostelLng);
  return distance <= radius;
}

// Get hostel coordinates from environment variables
// Default: Baba Ghulam Shah Badshah University (BGSBU), Rajouri
function getHostelCoordinates() {
  return {
    lat: parseFloat(process.env.HOSTEL_LAT) || 33.397129,
    lng: parseFloat(process.env.HOSTEL_LNG) || 74.348072,
    radius: parseInt(process.env.HOSTEL_RADIUS) || 100 // meters
  };
}

module.exports = {
  calculateDistance,
  isWithinHostelRange,
  getHostelCoordinates,
  toRadians
};
