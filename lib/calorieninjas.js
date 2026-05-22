/**
 * CalorieNinjas API Scraper & Wrapper
 * Zero-dependency Node.js library to extract nutrition facts from natural language queries.
 * Equipped with automatic Portuguese language detection and translation mechanisms.
 */

const BASE_URL = 'https://api.calorieninjas.com/v1';

/**
 * Translates a given text string using the MyMemory API.
 * @param {string} text Text to translate
 * @param {string} from Source language code (e.g. 'pt')
 * @param {string} to Target language code (e.g. 'en')
 * @returns {Promise<string>} Translated text, falling back to input text on error.
 */
async function translate(text, from, to) {
  if (!text || typeof text !== 'string' || text.trim() === '') return text;
  
  const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text.trim())}&langpair=${from}|${to}&de=apimacro@sampara.com`;
  
  try {
    const response = await fetch(url);
    if (!response.ok) return text;
    
    const data = await response.json();
    if (data.responseStatus === 200 && data.responseData && data.responseData.translatedText) {
      return data.responseData.translatedText;
    }
  } catch (error) {
    console.error(`[Translation Warning] Failed to translate: ${error.message}`);
  }
  return text;
}

/**
 * Queries the CalorieNinjas API for nutrition information of a natural language text.
 * Integrates dynamic translation for Portuguese inputs.
 * @param {string} query The food items and quantities
 * @returns {Promise<{items: Array<{name: string, calories: number, serving_size_g: number, fat_total_g: number, fat_saturated_g: number, protein_g: number, sodium_mg: number, potassium_mg: number, cholesterol_mg: number, carbohydrates_total_g: number, fiber_g: number, sugar_g: number}>}>}
 */
async function queryNutrition(query) {
  if (!query || typeof query !== 'string' || query.trim() === '') {
    throw new Error('Query must be a non-empty string.');
  }

  const cleanQuery = query.trim();

  // 1. Detect if the input is in Portuguese by translating pt|en
  const englishQuery = await translate(cleanQuery, 'pt', 'en');
  
  // Normalization comparison to detect language
  const normalizedOriginal = cleanQuery.toLowerCase().replace(/[\s\-_,.]/g, '');
  const normalizedEnglish = englishQuery.toLowerCase().replace(/[\s\-_,.]/g, '');
  const isPortugueseInput = normalizedOriginal !== normalizedEnglish;

  // Use translated query for API request if Portuguese is detected
  const activeQuery = isPortugueseInput ? englishQuery : cleanQuery;
  const url = `${BASE_URL}/nutrition?query=${encodeURIComponent(activeQuery)}`;
  
  try {
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Accept': 'application/json, text/javascript, */*; q=0.01',
        'Accept-Language': 'en-US,en;q=0.9',
        'Origin': 'https://calorieninjas.com',
        'Referer': 'https://calorieninjas.com/',
        'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      }
    });

    if (!response.ok) {
      const errorText = await response.text();
      let parsedError;
      try {
        parsedError = JSON.parse(errorText);
      } catch (e) {
        parsedError = { message: errorText };
      }
      throw new Error(`CalorieNinjas API responded with status ${response.status}: ${parsedError.message || 'Internal server error'}`);
    }

    const data = await response.json();

    // 2. If input was in Portuguese, translate the parsed item names back into Portuguese in parallel
    if (isPortugueseInput && data.items && Array.isArray(data.items)) {
      data.items = await Promise.all(
        data.items.map(async (item) => {
          const ptName = await translate(item.name, 'en', 'pt');
          return {
            ...item,
            name: ptName
          };
        })
      );
    }

    return data;
  } catch (error) {
    throw new Error(`Failed to retrieve nutrition data: ${error.message}`);
  }
}

/**
 * Queries the CalorieNinjas API for recipes of a dish.
 * Supports auto-translation from Portuguese to English.
 * @param {string} query The dish name
 * @returns {Promise<Array<{title: string, ingredients: string, servings: string, instructions: string}>>}
 */
async function queryRecipes(query) {
  if (!query || typeof query !== 'string' || query.trim() === '') {
    throw new Error('Query must be a non-empty string.');
  }

  const cleanQuery = query.trim();
  const englishQuery = await translate(cleanQuery, 'pt', 'en');
  
  // Normalization comparison to detect language
  const normalizedOriginal = cleanQuery.toLowerCase().replace(/[\s\-_,.]/g, '');
  const normalizedEnglish = englishQuery.toLowerCase().replace(/[\s\-_,.]/g, '');
  const isPortugueseInput = normalizedOriginal !== normalizedEnglish;

  const activeQuery = isPortugueseInput ? englishQuery : cleanQuery;
  const url = `${BASE_URL}/recipe?query=${encodeURIComponent(activeQuery)}`;
  
  try {
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Accept': 'application/json, text/javascript, */*; q=0.01',
        'Origin': 'https://calorieninjas.com',
        'Referer': 'https://calorieninjas.com/',
        'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      }
    });

    if (!response.ok) {
      throw new Error(`CalorieNinjas API responded with status ${response.status}`);
    }

    const data = await response.json();

    // Translate recipes metadata back to Portuguese if requested in Portuguese
    if (isPortugueseInput && Array.isArray(data)) {
      return await Promise.all(
        data.map(async (recipe) => {
          const ptTitle = await translate(recipe.title, 'en', 'pt');
          const ptIngredients = await translate(recipe.ingredients, 'en', 'pt');
          const ptInstructions = await translate(recipe.instructions, 'en', 'pt');
          return {
            ...recipe,
            title: ptTitle,
            ingredients: ptIngredients,
            instructions: ptInstructions
          };
        })
      );
    }

    return data;
  } catch (error) {
    throw new Error(`Failed to retrieve recipes: ${error.message}`);
  }
}

module.exports = {
  queryNutrition,
  queryRecipes
};
