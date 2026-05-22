/**
 * Express REST Microservice & UI Server
 * Exposes API routes and serves the premium visual dashboard.
 */

const express = require('express');
const path = require('path');
const { queryNutrition, queryRecipes } = require('./lib/calorieninjas');

const app = express();
const PORT = process.env.PORT || 3000;

// Enable CORS for external developers
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept');
  res.header('Access-Control-Allow-Methods', 'GET, OPTIONS');
  if (req.method === 'OPTIONS') {
    return res.sendStatus(200);
  }
  next();
});

// JSON parsing middleware
app.use(express.json());

// Serve static dashboard files
app.use(express.static(path.join(__dirname, 'public')));

/**
 * GET /api/nutrition
 * Query parameters:
 *  - query: string (e.g. "50g of french fries")
 */
app.get('/api/nutrition', async (req, res) => {
  const { query } = req.query;

  if (!query || typeof query !== 'string' || query.trim() === '') {
    return res.status(400).json({
      error: 'Bad Request',
      message: 'A non-empty "query" parameter is required. Example: /api/nutrition?query=50g of french fries'
    });
  }

  try {
    const data = await queryNutrition(query);
    res.json(data);
  } catch (error) {
    console.error('Error fetching nutrition facts:', error.message);
    res.status(502).json({
      error: 'Bad Gateway',
      message: 'Failed to scrape nutrition data from upstream server.',
      details: error.message
    });
  }
});

/**
 * GET /api/recipe
 * Query parameters:
 *  - query: string (e.g. "mushroom risotto")
 */
app.get('/api/recipe', async (req, res) => {
  const { query } = req.query;

  if (!query || typeof query !== 'string' || query.trim() === '') {
    return res.status(400).json({
      error: 'Bad Request',
      message: 'A non-empty "query" parameter is required. Example: /api/recipe?query=mushroom risotto'
    });
  }

  try {
    const data = await queryRecipes(query);
    res.json(data);
  } catch (error) {
    console.error('Error fetching recipes:', error.message);
    res.status(502).json({
      error: 'Bad Gateway',
      message: 'Failed to scrape recipe data from upstream server.',
      details: error.message
    });
  }
});

// Fallback to serving the visual dashboard index.html for undefined routes
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Start the server
app.listen(PORT, () => {
  console.log(`===================================================`);
  console.log(`🚀 CalorieNinjas Scraper Server running successfully!`);
  console.log(`   Local Dashboard:  http://localhost:${PORT}`);
  console.log(`   Nutrition Endpoint: http://localhost:${PORT}/api/nutrition?query=...`);
  console.log(`===================================================`);
});
