/**
 * MacroScrape Client Application
 * Handles API calls, macro math aggregation, FDA label rendering, tab navigation, and JSON syntax highlighting.
 */

document.addEventListener('DOMContentLoaded', () => {
  // Initialize Lucide icons
  lucide.createIcons();

  // DOM Elements
  const nlpInput = document.getElementById('nlp-input');
  const submitBtn = document.getElementById('submit-btn');
  const btnText = document.getElementById('btn-text');
  const btnIcon = document.getElementById('btn-icon');
  const btnSpinner = document.getElementById('btn-spinner');
  const welcomeState = document.getElementById('welcome-state');
  const dashboardResults = document.getElementById('dashboard-results');
  const tagButtons = document.querySelectorAll('.tag-btn');
  
  // Tab Controls
  const tabButtons = document.querySelectorAll('.tab-controls .tab-btn');
  const tabPanes = document.querySelectorAll('.tab-pane');

  // Macro Summary Elements
  const totalCaloriesEl = document.getElementById('total-calories');
  const totalProteinEl = document.getElementById('total-protein');
  const totalCarbsEl = document.getElementById('total-carbs');
  const totalFatEl = document.getElementById('total-fat');

  const calProgress = document.getElementById('cal-progress');
  const proteinProgress = document.getElementById('protein-progress');
  const carbsProgress = document.getElementById('carbs-progress');
  const fatsProgress = document.getElementById('fats-progress');

  // Recognized Ingredients Elements
  const itemsCountEl = document.getElementById('items-count');
  const itemsTableBody = document.getElementById('items-table-body');

  // FDA Label Elements
  const labelServingSize = document.getElementById('label-serving-size');
  const labelCalories = document.getElementById('label-calories');
  const labelFat = document.getElementById('label-fat');
  const labelFatDv = document.getElementById('label-fat-dv');
  const labelSatFat = document.getElementById('label-sat-fat');
  const labelSatFatDv = document.getElementById('label-sat-fat-dv');
  const labelCholesterol = document.getElementById('label-cholesterol');
  const labelCholesterolDv = document.getElementById('label-cholesterol-dv');
  const labelSodium = document.getElementById('label-sodium');
  const labelSodiumDv = document.getElementById('label-sodium-dv');
  const labelCarbs = document.getElementById('label-carbs');
  const labelCarbsDv = document.getElementById('label-carbs-dv');
  const labelFiber = document.getElementById('label-fiber');
  const labelFiberDv = document.getElementById('label-fiber-dv');
  const labelSugar = document.getElementById('label-sugar');
  const labelProtein = document.getElementById('label-protein');
  const labelPotassium = document.getElementById('label-potassium');
  const labelPotassiumDv = document.getElementById('label-potassium-dv');

  // JSON Viewer Elements
  const jsonViewer = document.getElementById('json-viewer');
  const endpointDisplay = document.getElementById('endpoint-display');
  const copyJsonBtn = document.getElementById('copy-json-btn');

  let currentJsonData = null;

  // --- FDA Daily Values (Standard Reference limits) ---
  const DV_LIMITS = {
    fat: 78,           // grams
    satFat: 20,        // grams
    cholesterol: 300,  // milligrams
    sodium: 2300,      // milligrams
    carbs: 275,        // grams
    fiber: 28,         // grams
    potassium: 4700    // milligrams
  };

  // Limits used for dashboard progress bars (visual scale)
  const VISUAL_LIMITS = {
    calories: 2000,
    protein: 100,
    carbs: 250,
    fat: 80
  };

  // --- Helper: Syntax Highlighting for JSON ---
  function syntaxHighlight(json) {
    if (typeof json !== 'string') {
      json = JSON.stringify(json, undefined, 2);
    }
    json = json.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    return json.replace(/("(\\u[a-zA-Z0-9]{4}|\\[^u]|[^\\"])*"(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+-]?\d+)?)/g, (match) => {
      let cls = 'json-number';
      if (/^"/.test(match)) {
        if (/:$/.test(match)) {
          cls = 'json-key';
        } else {
          cls = 'json-string';
        }
      } else if (/true|false/.test(match)) {
        cls = 'json-boolean';
      } else if (/null/.test(match)) {
        cls = 'json-null';
      }
      return `<span class="${cls}">${match}</span>`;
    });
  }

  // --- Helper: Round helper ---
  function round(num, decimals = 1) {
    if (num === undefined || num === null) return 0;
    const factor = Math.pow(10, decimals);
    return Math.round(num * factor) / factor;
  }

  // --- Action: Parse Nutrition ---
  async function parseNutrition(text) {
    if (!text || text.trim() === '') return;

    // Show loading state
    submitBtn.disabled = true;
    btnText.textContent = 'Parsing text...';
    btnSpinner.classList.remove('hidden');
    btnIcon.classList.add('hidden');

    // Update displayed endpoint
    const port = window.location.port ? `:${window.location.port}` : '';
    const origin = `${window.location.protocol}//${window.location.hostname}${port}`;
    endpointDisplay.textContent = `${origin}/api/nutrition?query=${encodeURIComponent(text.trim())}`;

    try {
      const response = await fetch(`/api/nutrition?query=${encodeURIComponent(text.trim())}`);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Server encountered an error parsing the nutrition facts.');
      }

      currentJsonData = data;
      renderResults(data);
    } catch (error) {
      console.error(error);
      alert(`Nutrition Analysis Failed: ${error.message}`);
    } finally {
      // Revert loading state
      submitBtn.disabled = false;
      btnText.textContent = 'Parse Nutrition';
      btnSpinner.classList.add('hidden');
      btnIcon.classList.remove('hidden');
    }
  }

  // --- Action: Render Results ---
  function renderResults(data) {
    const items = data.items || [];

    // Hide welcome state, show results
    welcomeState.classList.add('hidden');
    dashboardResults.classList.remove('hidden');

    // Set count badge
    itemsCountEl.textContent = `${items.length} ${items.length === 1 ? 'item' : 'items'}`;

    // Aggregates totals
    const totals = {
      servingSize: 0,
      calories: 0,
      protein: 0,
      carbs: 0,
      fat: 0,
      satFat: 0,
      cholesterol: 0,
      sodium: 0,
      fiber: 0,
      sugar: 0,
      potassium: 0
    };

    // 1. Clear & Populate ingredient table rows
    itemsTableBody.innerHTML = '';
    
    items.forEach((item) => {
      totals.servingSize += item.serving_size_g || 0;
      totals.calories += item.calories || 0;
      totals.protein += item.protein_g || 0;
      totals.carbs += item.carbohydrates_total_g || 0;
      totals.fat += item.fat_total_g || 0;
      totals.satFat += item.fat_saturated_g || 0;
      totals.cholesterol += item.cholesterol_mg || 0;
      totals.sodium += item.sodium_mg || 0;
      totals.fiber += item.fiber_g || 0;
      totals.sugar += item.sugar_g || 0;
      totals.potassium += item.potassium_mg || 0;

      const rowHtml = `
        <tr>
          <td class="bold">${item.name}</td>
          <td>${round(item.serving_size_g)}g</td>
          <td class="bold">${round(item.calories)} kcal</td>
          <td class="macro-td td-protein">${round(item.protein_g)}g</td>
          <td class="macro-td td-carbs">${round(item.carbohydrates_total_g)}g</td>
          <td class="macro-td td-fat">${round(item.fat_total_g)}g</td>
        </tr>
      `;
      itemsTableBody.insertAdjacentHTML('beforeend', rowHtml);
    });

    // 2. Render Macro Card values
    totalCaloriesEl.textContent = Math.round(totals.calories);
    totalProteinEl.textContent = round(totals.protein);
    totalCarbsEl.textContent = round(totals.carbs);
    totalFatEl.textContent = round(totals.fat);

    // 3. Set visual progress bars
    const calPct = Math.min((totals.calories / VISUAL_LIMITS.calories) * 100, 100);
    const protPct = Math.min((totals.protein / VISUAL_LIMITS.protein) * 100, 100);
    const carbPct = Math.min((totals.carbs / VISUAL_LIMITS.carbs) * 100, 100);
    const fatPct = Math.min((totals.fat / VISUAL_LIMITS.fat) * 100, 100);

    calProgress.style.width = `${calPct}%`;
    proteinProgress.style.width = `${protPct}%`;
    carbsProgress.style.width = `${carbPct}%`;
    fatsProgress.style.width = `${fatPct}%`;

    // 4. Fill in FDA Nutrition Facts label
    labelServingSize.textContent = `${round(totals.servingSize)}g`;
    labelCalories.textContent = Math.round(totals.calories);
    
    labelFat.textContent = `${round(totals.fat)}g`;
    labelFatDv.textContent = `${Math.round((totals.fat / DV_LIMITS.fat) * 100)}%`;
    
    labelSatFat.textContent = `${round(totals.satFat)}g`;
    labelSatFatDv.textContent = `${Math.round((totals.satFat / DV_LIMITS.satFat) * 100)}%`;
    
    labelCholesterol.textContent = `${Math.round(totals.cholesterol)}mg`;
    labelCholesterolDv.textContent = `${Math.round((totals.cholesterol / DV_LIMITS.cholesterol) * 100)}%`;
    
    labelSodium.textContent = `${Math.round(totals.sodium)}mg`;
    labelSodiumDv.textContent = `${Math.round((totals.sodium / DV_LIMITS.sodium) * 100)}%`;
    
    labelCarbs.textContent = `${round(totals.carbs)}g`;
    labelCarbsDv.textContent = `${Math.round((totals.carbs / DV_LIMITS.carbs) * 100)}%`;
    
    labelFiber.textContent = `${round(totals.fiber)}g`;
    labelFiberDv.textContent = `${Math.round((totals.fiber / DV_LIMITS.fiber) * 100)}%`;
    
    labelSugar.textContent = `${round(totals.sugar)}g`;
    labelProtein.textContent = `${round(totals.protein)}g`;
    
    labelPotassium.textContent = `${Math.round(totals.potassium)}mg`;
    labelPotassiumDv.textContent = `${Math.round((totals.potassium / DV_LIMITS.potassium) * 100)}%`;

    // 5. Update developer console
    jsonViewer.innerHTML = syntaxHighlight(data);
  }

  // --- Events: Search Submissions ---
  submitBtn.addEventListener('click', () => {
    parseNutrition(nlpInput.value);
  });

  nlpInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      parseNutrition(nlpInput.value);
    }
  });

  // --- Events: Suggestion Badges Click ---
  tagButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const query = btn.getAttribute('data-query');
      nlpInput.value = query;
      parseNutrition(query);
    });
  });

  // --- Events: Tab Swapping ---
  tabButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetTab = btn.getAttribute('data-tab');

      // Switch active tab button
      tabButtons.forEach((tb) => tb.classList.remove('active'));
      btn.classList.add('active');

      // Switch active tab pane
      tabPanes.forEach((pane) => {
        if (pane.id === targetTab) {
          pane.classList.add('active');
        } else {
          pane.classList.remove('active');
        }
      });
    });
  });

  // --- Events: Copy JSON Clipboard ---
  copyJsonBtn.addEventListener('click', async () => {
    if (!currentJsonData) return;
    try {
      const jsonStr = JSON.stringify(currentJsonData, null, 2);
      await navigator.clipboard.writeText(jsonStr);

      // Feedback animation
      const icon = copyJsonBtn.querySelector('i');
      const text = copyJsonBtn.querySelector('span');

      copyJsonBtn.style.borderColor = 'var(--color-success)';
      text.textContent = 'Copied!';
      icon.setAttribute('data-lucide', 'check');
      lucide.createIcons();

      setTimeout(() => {
        copyJsonBtn.style.borderColor = 'rgba(255, 255, 255, 0.1)';
        text.textContent = 'Copy JSON';
        icon.setAttribute('data-lucide', 'copy');
        lucide.createIcons();
      }, 1800);

    } catch (err) {
      console.error('Failed to copy text: ', err);
    }
  });
});
