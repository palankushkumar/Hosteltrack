const app = require('./src/app');
const { testConnection, initializeDatabase } = require('./src/utils/database');

const startServer = async () => {
  try {
    // Database connection
    await testConnection();
    await initializeDatabase();

    const PORT = process.env.PORT || 5000;
    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
      console.log(`API endpoints available at http://localhost:${PORT}/api`);
    });

  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
};

startServer();