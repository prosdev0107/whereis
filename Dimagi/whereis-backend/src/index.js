const app = require('./app');
const { getDb } = require('./db');

const PORT = process.env.PORT || 5000;

// Initialize database on startup
getDb();

app.listen(PORT, () => {
  console.log(`Whereis backend running on http://localhost:${PORT}`);
});
