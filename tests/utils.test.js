import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  formatTime, recipeTime, normalizeRecipe, normalizeState, completionProgress,
  cookProgress, searchRecipes, filterByCuisine, filterByFavorites, cuisineList,
  recipeCount, totalIngredients, difficultyLabel, sortRecipes,
} from '../js/utils.js';
import { SEED_RECIPES, CUISINES } from '../js/data.js';

test('formatTime formats minutes', () => {
  assert.equal(formatTime(45), '45 phút');
  assert.equal(formatTime(90), '1g 30p');
  assert.equal(formatTime(120), '2g');
});

test('recipeTime sums prep + cook', () => {
  assert.equal(recipeTime({ prepTime: 20, cookTime: 45 }), 65);
});

test('normalizeRecipe coerces and validates', () => {
  const r = normalizeRecipe({
    name: '  Soup  ',
    cuisine: 'Việt Nam',
    prepTime: 30, cookTime: 60, servings: 3, calories: 400, difficulty: 'unknown',
    ingredients: [{ name: 'Gà', amount: '500g' }, { name: '', amount: '1' }],
    steps: ['Bước 1', '', 'Bước 3'],
  });
  assert.equal(r.name, 'Soup');
  assert.equal(r.difficulty, 'easy'); // fallback
  assert.equal(r.ingredients.length, 1);
  assert.equal(r.steps.length, 2);
});

test('normalizeState strips invalid recipes', () => {
  const s = normalizeState({
    recipes: [null, { name: 'Valid', ingredients: [{ name: 'A', amount: '1' }], steps: ['step'] }],
    checklist: { 'r1::0': true },
  });
  assert.equal(s.recipes.length, 1);
  assert.equal(s.checklist['r1::0'], true);
});

test('completionProgress tracks checklist', () => {
  const recipe = { id: 'r1', ingredients: [{ name: 'A' }, { name: 'B' }, { name: 'C' }], steps: ['s1'] };
  const checklist = { 'r1::0': true, 'r1::2': true };
  const p = completionProgress(recipe, checklist);
  assert.deepEqual(p, { done: 2, total: 3, pct: 67 });
});

test('cookProgress computes current step', () => {
  const recipe = { steps: ['a', 'b', 'c', 'd'] };
  const p = cookProgress(recipe, 2);
  assert.equal(p.done, 2);
  assert.equal(p.current, 3);
  assert.equal(p.pct, 50);
});

test('searchRecipes finds by name/cuisine/ingredient/steps', () => {
  const recipes = [
    { name: 'Cơm gà', cuisine: 'Việt Nam', ingredients: [{ name: 'Ức gà' }], steps: ['Chiên gà'] },
    { name: 'Pasta', cuisine: 'Ý', ingredients: [{ name: 'Pasta' }], steps: ['Luộc'] },
    { name: 'Salad', cuisine: 'Á Âu', ingredients: [{ name: 'Cá' }], steps: ['Trộn'] },
  ];
  assert.equal(searchRecipes(recipes, 'gà').length, 1);
  assert.equal(searchRecipes(recipes, 'pasta').length, 1);
  assert.equal(searchRecipes(recipes, '').length, 3);
  assert.equal(searchRecipes(recipes, 'âu').length, 1);
});

test('filterByCuisine', () => {
  const recipes = [{ cuisine: 'Việt Nam' }, { cuisine: 'Ý' }, { cuisine: 'Việt Nam' }];
  assert.equal(filterByCuisine(recipes, 'Việt Nam').length, 2);
});

test('filterByFavorites', () => {
  const recipes = [{ favorites: true }, { favorites: false }];
  assert.equal(filterByFavorites(recipes, true).length, 1);
});

test('cuisineList returns unique cuisines', () => {
  const recipes = [{ cuisine: 'Việt Nam' }, { cuisine: 'Ý' }, { cuisine: 'Việt Nam' }];
  assert.deepEqual([...cuisineList(recipes)].sort(), ['Ý', 'Việt Nam'].sort());
});

test('recipeCount combines filters', () => {
  const recipes = [
    { cuisine: 'Việt Nam', favorites: true, name: 'A', ingredients: [{ name: 'Gà' }], steps: ['Chiên'] },
    { cuisine: 'Ý', favorites: true, name: 'B', ingredients: [{ name: 'Beef' }], steps: ['Stew'] },
  ];
  assert.equal(recipeCount(recipes, { favorites: true, cuisine: 'Việt Nam' }), 1);
  assert.equal(recipeCount(recipes, { query: 'gà' }), 1);
});

test('totalIngredients counts', () => {
  assert.equal(totalIngredients({ ingredients: [{ name: 'a' }, { name: 'b' }] }), 2);
});

test('difficultyLabel maps levels', () => {
  assert.equal(difficultyLabel('easy').includes('Dễ'), true);
  assert.equal(difficultyLabel('hard').includes('Khó'), true);
});

test('sortRecipes handles time/name/favorites', () => {
  const recipes = [
    { name: 'Cơm', favorites: false, prepTime: 20, cookTime: 10 },
    { name: 'A', favorites: true, prepTime: 5, cookTime: 5 },
    { name: 'B', favorites: false, prepTime: 10, cookTime: 5 },
  ];
  const time = sortRecipes(recipes, 'time');
  assert.equal(time[0].name, 'A');
  const fav = sortRecipes(recipes, 'default');
  assert.equal(fav[0].name, 'A');
});

test('seed recipes have valid structure', () => {
  assert.ok(SEED_RECIPES.length >= 6);
  SEED_RECIPES.forEach(r => {
    assert.ok(r.name && r.ingredients.length > 0 && r.steps.length > 0);
    assert.ok(r.prepTime >= 0 && r.cookTime >= 0);
  });
});

test('CUISINES lists seed cuisines', () => {
  assert.ok(CUISINES.length >= 3);
  CUISINES.forEach(c => assert.ok(SEED_RECIPES.some(r => r.cuisine === c)));
});
