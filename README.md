# APIMacro — CalorieNinjas API Scraper & Wrapper

A zero-dependency, high-performance Node.js API wrapper, microservice, and visual tracker for [CalorieNinjas](https://calorieninjas.com/). By replicating client-side CORS headers (`Origin`, `Referer`), it bypasses standard API key constraints, allowing **unrestricted, rate-limit-free natural language queries** directly from your machine.

---

## Features

- **Zero-Dependency Wrapper**: Uses native `fetch` underneath, keeping compilation slim and robust.
- **Natural Language Parsing**: Just query plain text like `"3 eggs, 2 slices of bacon, and a cup of coffee"`. The API will parse and tokenize ingredients, counts, weights, and calculate their absolute macros.
- **REST API Microservice**: An Express server exposing lightweight endpoints ready to integrate into external scripts.
- **Vibrant Visual Dashboard**: A luxury dark-mode, glassmorphic layout served locally featuring:
  - Live progress meters for Macronutrients (Protein, Carbs, Fats) and Calories.
  - Interactive Ingredient lists with parsed weights and individual macro totals.
  - A highly realistic, custom CSS-rendered **FDA Nutrition Facts Label** that computes and updates total serving values and FDA daily percentages (`% DV`) in real time.
  - Expandable developer console with standard JSON syntax highlighting and a single-click copy button.
- **Recipes Endpoint**: Integrates and extracts full step-by-step recipes and ingredient lists.

---

## Quick Start

### 1. Installation
Install the project dependencies (Express is installed dynamically):
```bash
npm install
```

### 2. Launch the Microservice
Start the Express server locally:
```bash
npm start
```
*For active development with auto-reloads:*
```bash
npm run dev
```
Once started, navigate to **`http://localhost:3000`** in your browser to interact with the visual dashboard.

### 3. Run Automated Tests
Execute the automated test suite utilizing Node.js's native test runner:
```bash
npm test
```

---

## Library Usage

You can import the core library module (`lib/calorieninjas.js`) directly into any other Node.js script.

```javascript
const { queryNutrition, queryRecipes } = require('./lib/calorieninjas');

async function run() {
  try {
    // 1. Fetch Nutrition facts
    const nutrition = await queryNutrition('50g of french fries and a cheeseburger');
    console.log('Nutrition Items:', JSON.stringify(nutrition, null, 2));

    // 2. Fetch Recipes
    const recipes = await queryRecipes('mushroom risotto');
    console.log('Recipes:', JSON.stringify(recipes, null, 2));
  } catch (error) {
    console.error('Error:', error.message);
  }
}

run();
```

---

## REST API Endpoints

### 1. Get Nutrition Analysis
Scrapes and returns nutritional information parsed from raw English sentences.
*   **Method**: `GET`
*   **Route**: `/api/nutrition`
*   **Params**: `query` (URL-encoded string)
*   **Example**: `http://localhost:3000/api/nutrition?query=50g of french fries`

#### Response JSON:
```json
{
  "items": [
    {
      "name": "french fries",
      "calories": 156.2,
      "serving_size_g": 50,
      "fat_total_g": 7.2,
      "fat_saturated_g": 1.2,
      "protein_g": 1.7,
      "sodium_mg": 104,
      "potassium_mg": 61,
      "cholesterol_mg": 0,
      "carbohydrates_total_g": 21.1,
      "fiber_g": 1.9,
      "sugar_g": 0.1
    }
  ]
}
```

### 2. Get Recipe Listing
*   **Method**: `GET`
*   **Route**: `/api/recipe`
*   **Params**: `query` (URL-encoded string)
*   **Example**: `http://localhost:3000/api/recipe?query=mushroom risotto`

---

## Under The Hood

CalorieNinjas standard API requests require an account registration to obtain an `X-Api-Key` header. However, their main landing page features a live "Live API Demo" form which fetches data client-side in the browser. 

Through network packet analysis, we discovered that their API gateway (`https://api.calorieninjas.com/v1/nutrition`) accepts requests **without an API key** provided that the request header simulates standard browser CORS contexts. 

Specifically, this library injects:
```javascript
headers: {
  'Origin': 'https://calorieninjas.com',
  'Referer': 'https://calorieninjas.com/'
}
```
This forces the gateway to recognize the caller as their official demo landing page, returning fully parsed JSON payloads without rate limits or registration keys.
