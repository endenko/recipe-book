// RecipeBook — app logic
import {
  STORAGE_KEY, formatTime, recipeTime, normalizeRecipe, normalizeState,
  completionProgress, cookProgress, searchRecipes, filterByCuisine, filterByFavorites,
  cuisineList, recipeCount, totalIngredients, difficultyLabel, sortRecipes,
} from './js/utils.js';
import { SEED_RECIPES, CUISINES } from './js/data.js';

const $ = id => document.getElementById(id);

let activeRecipeId = null;
let cookDoneSteps = 0;
let browse = { query: '', cuisine: 'all', sortBy: 'default', favoritesOnly: false };
let state = load();

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return seed();
    const parsed = JSON.parse(raw);
    const normalized = normalizeState(parsed);
    return normalized;
  } catch {
    return seed();
  }
}

function seed() {
  const recipes = SEED_RECIPES.map(r => normalizeRecipe({ ...r, addedAt: new Date().toISOString() }));
  const s = normalizeState({ recipes, checklist: {} });
  save(s);
  activeRecipeId = recipes[0]?.id || null;
  cookDoneSteps = 0;
  return s;
}

function save(s = state) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
}

function toast(msg) {
  const el = $('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.remove('show'), 2200);
}

function escapeHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}

function currentRecipe() {
  return state.recipes.find(r => r.id === activeRecipeId) || state.recipes[0];
}

// ---------- views ----------
function setView(name) {
  document.querySelectorAll('.tab').forEach(t => t.classList.toggle('active', t.dataset.view === name));
  document.querySelectorAll('.view').forEach(v => v.classList.toggle('active', v.id === `view-${name}`));
  if (name === 'browse') renderBrowse();
  if (name === 'cook') renderCook();
}

// ---------- browse ----------
function renderBrowse() {
  const recipes = state.recipes;
  const cuisines = cuisineList(recipes);
  const select = $('cuisineFilter');
  select.innerHTML = `<option value="all">🍽️ Tất cả ẩm thực</option>${cuisines.map(c => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('')}`;
  select.value = browse.cuisine;

  $('topbarStats').innerHTML = `
    <span class="stat-pill">Đã lưu <strong>${recipes.length}</strong></span>
    <span class="stat-pill">Yêu thích <strong>${recipes.filter(r => r.favorites).length}</strong></span>
    <span class="stat-pill">Nguyên liệu <strong>${recipes.reduce((s, r) => s + r.ingredients.length, 0)}</strong></span>`;

  $('favOnly').setAttribute('aria-pressed', String(browse.favoritesOnly));

  let list = sortRecipes(searchRecipes(recipes, browse.query), browse.sortBy);
  list = filterByCuisine(list, browse.cuisine);
  list = filterByFavorites(list, browse.favoritesOnly);

  if (!list.length) {
    $('recipeGrid').innerHTML = '<div class="empty">Không tìm thấy công thức phù hợp 😔</div>';
    return;
  }

  $('recipeGrid').innerHTML = list.map(r => `
    <article class="recipe-card" data-action="open" data-id="${r.id}">
      <div class="recipe-cuisine">${escapeHtml(r.cuisine)}</div>
      <div class="recipe-emoji">${escapeHtml(r.emoji)}</div>
      <div class="recipe-title">${escapeHtml(r.name)}</div>
      <div class="recipe-meta">
        <span>⏱️ ${formatTime(recipeTime(r))}</span>
        <span>🍽️ ${r.servings} phần</span>
        <span>🔥 ${r.calories} kcal</span>
      </div>
      <div class="recipe-foot">
        <span class="recipe-count">${r.ingredients.length} nguyên liệu · ${r.steps.length} bước</span>
        <button class="fav-btn ${r.favorites ? 'is-fav' : ''}" data-action="fav" data-id="${r.id}" aria-label="Yêu thích">${r.favorites ? '❤️' : '🤍'}</button>
      </div>
    </article>`).join('');

  $('recipeGrid').querySelectorAll('[data-action="open"]').forEach(el => {
    el.addEventListener('click', (e) => {
      if (e.target.closest('[data-action="fav"]')) return;
      openCook(el.dataset.id);
    });
  });
  $('recipeGrid').querySelectorAll('[data-action="fav"]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      toggleFav(btn.dataset.id);
    });
  });
}

function toggleFav(id) {
  state.recipes = state.recipes.map(r => r.id === id ? { ...r, favorites: !r.favorites } : r);
  save();
  renderBrowse();
  if (id === activeRecipeId) renderCook();
  toast('Đã cập nhật yêu thích');
}

function openCook(id) {
  activeRecipeId = id;
  cookDoneSteps = 0;
  // reset checklist? keep as-is
  setView('cook');
}

// ---------- cook mode ----------
function renderCook() {
  const recipe = currentRecipe();
  if (!recipe) {
    $('cookName').textContent = 'Chưa có công thức';
    $('cookEmoji').textContent = '🍳';
    $('cookMeta').textContent = '';
    return;
  }
  $('cookEmoji').textContent = recipe.emoji;
  $('cookName').textContent = recipe.name;
  $('cookMeta').innerHTML = `
    <span>🍽️ ${recipe.servings} phần</span>
    <span>⏱️ ${formatTime(recipeTime(recipe))}</span>
    <span>🔥 ${recipe.calories} kcal</span>
    <span>${difficultyLabel(recipe.difficulty)}</span>`;

  const progress = cookProgress(recipe, cookDoneSteps);
  $('cookStepLabel').textContent = `${progress.done}/${progress.total} bước`;
  $('cookBar').style.width = `${progress.pct}%`;
  $('stepCount').textContent = `${progress.total} bước`;
  $('ingCount').textContent = `${recipe.ingredients.length} nguyên liệu`;

  // ingredients with checklist state
  $('ingredientList').innerHTML = recipe.ingredients.map((ing, i) => {
    const key = `${recipe.id}::${i}`;
    const done = !!state.checklist[key];
    return `
      <div class="ing-item ${done ? 'done' : ''}" data-action="ing-toggle" data-key="${escapeHtml(key)}">
        <span class="ing-check">${done ? '✓' : ''}</span>
        <span class="ing-name">${escapeHtml(ing.name)}</span>
        <span class="ing-amount">${escapeHtml(ing.amount)}</span>
      </div>`;
  }).join('');

  $('ingredientList').querySelectorAll('[data-action="ing-toggle"]').forEach(el => {
    el.addEventListener('click', () => toggleIngredient(el.dataset.key));
  });

  // steps
  $('stepList').innerHTML = recipe.steps.map((step, i) => `
    <li class="step-item ${i < cookDoneSteps ? 'done' : ''} ${i === cookDoneSteps ? 'current' : ''}">
      <div class="step-text">${escapeHtml(step)}</div>
    </li>`).join('');

  $('btnStepDone').textContent = progress.done >= progress.total ? '🎉 Hoàn thành!' : '✅ Bước tiếp theo';
  $('btnStepDone').style.opacity = progress.done >= progress.total ? '0.6' : '1';
}

function toggleIngredient(key) {
  state.checklist[key] = !state.checklist[key];
  if (!state.checklist[key]) delete state.checklist[key];
  save();
  renderCook();
}

function advanceStep() {
  const recipe = currentRecipe();
  if (!recipe) return;
  if (cookDoneSteps < recipe.steps.length) {
    cookDoneSteps++;
    toast(cookDoneSteps >= recipe.steps.length ? '🎉 Hoàn thành công thức!' : `Bước ${cookDoneSteps} đã xong`);
    renderCook();
  } else {
    toast('Công thức đã hoàn thành — bắt đầu mới?');
    cookDoneSteps = 0;
    renderCook();
  }
}

// ---------- init ----------
document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.tab').forEach(t => t.addEventListener('click', () => setView(t.dataset.view)));
  $('searchInput').addEventListener('input', e => { browse.query = e.target.value; renderBrowse(); });
  $('cuisineFilter').addEventListener('change', e => { browse.cuisine = e.target.value; renderBrowse(); });
  $('sortBy').addEventListener('change', e => { browse.sortBy = e.target.value; renderBrowse(); });
  $('favOnly').addEventListener('click', () => { browse.favoritesOnly = !browse.favoritesOnly; renderBrowse(); });
  $('btnStepDone').addEventListener('click', advanceStep);
  $('btnCookBack').addEventListener('click', () => setView('browse'));
  renderBrowse();
});
