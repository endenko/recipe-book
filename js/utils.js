// RecipeBook — pure helpers
export const STORAGE_KEY = 'recipe-book:state:v1';

export function formatTime(totalMinutes) {
  const m = Math.round(Number(totalMinutes) || 0);
  if (m < 60) return `${m} phút`;
  const h = Math.floor(m / 60);
  const rest = m % 60;
  return rest ? `${h}g ${rest}p` : `${h}g`;
}

export function recipeTime(recipe) {
  return Math.round(Number(recipe?.prepTime) || 0) + Math.round(Number(recipe?.cookTime) || 0);
}

export function normalizeRecipe(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const name = String(raw.name || '').trim().slice(0, 120) || 'Công thức chưa đặt tên';
  const ingredients = Array.isArray(raw.ingredients)
    ? raw.ingredients.map(i => {
        if (!i) return null;
        if (typeof i === 'string') return { name: i.trim().slice(0, 120), amount: '' };
        const name = String(i.name || '').trim().slice(0, 120);
        if (!name) return null;
        return { name, amount: String(i.amount || '').trim().slice(0, 60) };
      }).filter(Boolean)
    : [];
  const steps = Array.isArray(raw.steps)
    ? raw.steps.map(s => String(s || '').trim().slice(0, 300)).filter(Boolean)
    : [];
  return {
    id: raw.id || genId('rcp'),
    name,
    cuisine: String(raw.cuisine || 'Khác').trim().slice(0, 60) || 'Khác',
    emoji: raw.emoji || '🍲',
    prepTime: Math.max(0, Math.round(Number(raw.prepTime) || 0)),
    cookTime: Math.max(0, Math.round(Number(raw.cookTime) || 0)),
    servings: Math.max(1, Math.round(Number(raw.servings) || 1)),
    calories: Math.max(0, Math.round(Number(raw.calories) || 0)),
    difficulty: ['easy', 'medium', 'hard'].includes(raw.difficulty) ? raw.difficulty : 'easy',
    ingredients,
    steps,
    favorites: !!raw.favorites,
    addedAt: raw.addedAt || new Date().toISOString(),
  };
}

export function normalizeState(raw) {
  const base = { version: 1, recipes: [], checklist: {} };
  if (!raw || typeof raw !== 'object') return base;
  const recipes = Array.isArray(raw.recipes) ? raw.recipes.map(normalizeRecipe).filter(Boolean) : [];
  const checklist = raw.checklist && typeof raw.checklist === 'object' ? { ...raw.checklist } : {};
  return { version: 1, recipes, checklist };
}

export function completionProgress(recipe, checklist) {
  if (!recipe) return { done: 0, total: 0, pct: 0 };
  const items = recipe.ingredients;
  const ids = items.map((_, i) => `${recipe.id}::${i}`);
  const done = ids.filter(id => checklist && checklist[id]).length;
  const total = ids.length;
  return { done, total, pct: total ? Math.round((done / total) * 100) : 0 };
}

export function cookProgress(recipe, knownSteps) {
  if (!recipe) return { done: 0, total: 0, pct: 0, current: 0 };
  const total = recipe.steps.length;
  const done = Math.min(total, Math.max(0, Number(knownSteps) || 0));
  return { done, total, pct: total ? Math.round((done / total) * 100) : 0, current: Math.min(total, done + 1) };
}

export function searchRecipes(recipes, query = '') {
  const q = String(query || '').trim().toLowerCase();
  if (!q) return recipes;
  return (recipes || []).filter(r =>
    r.name.toLowerCase().includes(q)
    || r.cuisine.toLowerCase().includes(q)
    || r.ingredients.some(i => i.name.toLowerCase().includes(q))
    || r.steps.some(s => s.toLowerCase().includes(q))
  );
}

export function filterByCuisine(recipes, cuisine) {
  if (!cuisine || cuisine === 'all') return recipes;
  return (recipes || []).filter(r => r.cuisine === cuisine);
}

export function filterByFavorites(recipes, onlyFavorites) {
  if (!onlyFavorites) return recipes;
  return (recipes || []).filter(r => r.favorites);
}

export function cuisineList(recipes) {
  return [...new Set((recipes || []).map(r => r.cuisine))].sort();
}

export function recipeCount(recipes, { favorites = false, cuisine = 'all', query = '' } = {}) {
  return filterByFavorites(filterByCuisine(searchRecipes(recipes, query), cuisine), favorites).length;
}

export function totalIngredients(recipe) {
  return Array.isArray(recipe?.ingredients) ? recipe.ingredients.length : 0;
}

export function difficultyLabel(level) {
  return ({ easy: 'Dễ 🌿', medium: 'Trung bình 🔥', hard: 'Khó 💪' })[level] || 'Dễ 🌿';
}

export function genId(prefix = 'rcp') {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function sortRecipes(recipes, sortBy) {
  const arr = [...(recipes || [])];
  if (sortBy === 'time') return arr.sort((a, b) => recipeTime(a) - recipeTime(b));
  if (sortBy === 'name') return arr.sort((a, b) => a.name.localeCompare(b.name));
  if (sortBy === 'difficulty') {
    const order = { easy: 1, medium: 2, hard: 3 };
    return arr.sort((a, b) => (order[a.difficulty] || 1) - (order[b.difficulty] || 1));
  }
  // default: favorites first, then name
  return arr.sort((a, b) => (b.favorites ? 1 : 0) - (a.favorites ? 1 : 0) || a.name.localeCompare(b.name));
}
