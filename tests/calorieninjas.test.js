/**
 * Automated Tests for CalorieNinjas API Wrapper
 * Uses Node.js native test runner and assertion modules.
 */

const { test } = require('node:test');
const assert = require('node:assert');
const { queryNutrition, queryRecipes } = require('../lib/calorieninjas');

test('CalorieNinjas Wrapper — queryNutrition with valid query', async () => {
  console.log('🧪 Testing valid queryNutrition request for "50g of french fries"...');
  
  const result = await queryNutrition('50g of french fries');
  
  assert.ok(result, 'Result should be defined');
  assert.ok(Array.isArray(result.items), 'Result.items should be an array');
  assert.strictEqual(result.items.length, 1, 'Result.items should have exactly 1 food item');
  
  const item = result.items[0];
  assert.strictEqual(item.name, 'french fries', 'Parsed food item name should match "french fries"');
  assert.strictEqual(item.serving_size_g, 50, 'Parsed serving size should be exactly 50g');
  assert.ok(item.calories > 0, 'Calories should be greater than 0');
  assert.ok(item.fat_total_g !== undefined, 'Fat total should be defined');
  assert.ok(item.carbohydrates_total_g !== undefined, 'Carbs total should be defined');
  assert.ok(item.protein_g !== undefined, 'Protein should be defined');
  
  console.log('✅ queryNutrition with valid query passed!');
});

test('CalorieNinjas Wrapper — queryNutrition with multi-item query', async () => {
  console.log('🧪 Testing valid multi-item queryNutrition for "1 apple and 100g of chicken breast"...');
  
  const result = await queryNutrition('1 apple and 100g of chicken breast');
  
  assert.ok(result, 'Result should be defined');
  assert.ok(Array.isArray(result.items), 'Result.items should be an array');
  assert.ok(result.items.length >= 2, 'Result.items should have at least 2 food items');
  
  const foodNames = result.items.map(item => item.name.toLowerCase());
  assert.ok(foodNames.some(name => name.includes('apple')), 'Should recognize apple');
  assert.ok(foodNames.some(name => name.includes('chicken')), 'Should recognize chicken breast');
  
  console.log('✅ queryNutrition with multi-item query passed!');
});

test('CalorieNinjas Wrapper — queryNutrition with empty query (error handling)', async () => {
  console.log('🧪 Testing queryNutrition error boundaries with empty queries...');
  
  await assert.rejects(
    async () => {
      await queryNutrition('');
    },
    /Query must be a non-empty string/,
    'Should throw error for empty string query'
  );

  await assert.rejects(
    async () => {
      await queryNutrition('   ');
    },
    /Query must be a non-empty string/,
    'Should throw error for whitespace string query'
  );

  await assert.rejects(
    async () => {
      await queryNutrition(null);
    },
    /Query must be a non-empty string/,
    'Should throw error for null query'
  );
  
  console.log('✅ queryNutrition error boundaries passed!');
});

test('CalorieNinjas Wrapper — queryRecipes with valid query', async () => {
  console.log('🧪 Testing valid queryRecipes request for "mushroom risotto"...');
  
  const result = await queryRecipes('mushroom risotto');
  
  assert.ok(Array.isArray(result), 'Recipes result should be an array');
  if (result.length > 0) {
    const recipe = result[0];
    assert.ok(recipe.title, 'Recipe title should be present');
    assert.ok(recipe.ingredients, 'Recipe ingredients should be present');
    assert.ok(recipe.instructions, 'Recipe instructions should be present');
  }
  
  console.log('✅ queryRecipes with valid query passed!');
});

test('CalorieNinjas Wrapper — queryNutrition with Portuguese query', async () => {
  console.log('🧪 Testing queryNutrition with Portuguese query: "50g de batatas fritas"...');
  
  const result = await queryNutrition('50g de batatas fritas');
  
  assert.ok(result, 'Result should be defined');
  assert.ok(Array.isArray(result.items), 'Result.items should be an array');
  assert.strictEqual(result.items.length, 1, 'Should parse exactly one item');
  
  const item = result.items[0];
  // Verify that the food name has been translated back to Portuguese!
  assert.ok(item.name.toLowerCase().includes('batata') || item.name.toLowerCase().includes('frita'), 'Parsed item name should be translated back to Portuguese');
  assert.strictEqual(item.serving_size_g, 50, 'Parsed serving size should be exactly 50g');
  assert.ok(item.calories > 0, 'Calories should be positive');
  
  console.log('✅ queryNutrition with Portuguese query passed!');
});

