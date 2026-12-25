function createInitialState() {
  const inventory = {};
  Object.keys(CROPS).forEach(k => { inventory[k] = 0; });

  return {
    day: 1,
    seasonIndex: 0,
    coins: 60,
    harvested: 0,
    energy: 100,
    maxEnergy: 100,
    selectedTool: 'water',
    weatherId: 'sunny',
    inventory,
    marketMultipliers: generateMarketMultipliers(0),
    upgrades: { sprinklers: 0, boots: 0, goldenSeeds: 0, greenhouse: 0 },
    quest: generateQuest(1),
    plots: Array.from({ length: GRID_SIZE }, () => ({
      cropKey: null,
      progress: 0,
      watered: false,
      fertilized: false
    }))
  };
}

function generateMarketMultipliers(seasonIdx) {
  const seasonId = SEASONS[seasonIdx].id;
  const mults = {};
  Object.entries(CROPS).forEach(([key, crop]) => {
    const randomFlux = 0.8 + Math.random() * 0.5; // 0.8x to 1.3x
    const seasonBonus = crop.bestSeason === seasonId ? 1.25 : 1.0;
    mults[key] = Number((randomFlux * seasonBonus).toFixed(2));
  });
  return mults;
}

function generateQuest(day) {
  const keys = Object.keys(CROPS);
  const targetCrop = keys[Math.floor(Math.random() * keys.length)];
  const targetCount = Math.min(8, 2 + Math.floor(day / 2));
  return {
    cropKey: targetCrop,
    target: targetCount,
    progress: 0,
    reward: Math.round(CROPS[targetCrop].basePrice * targetCount * 0.8) + 20,
    claimed: false
  };
}

let state = Storage.load() || createInitialState();

// DOM Refs
const farmGridEl = document.getElementById('farm-grid');
const seedButtonsEl = document.getElementById('seed-buttons');
const marketListEl = document.getElementById('market-list');
const upgradesListEl = document.getElementById('upgrades-list');
const questBannerEl = document.getElementById('quest-banner');
const dayDisplayEl = document.getElementById('day-display');
const coinsDisplayEl = document.getElementById('coins-display');
const harvestDisplayEl = document.getElementById('harvest-display');
const energyDisplayEl = document.getElementById('energy-display');
const energyBarEl = document.getElementById('energy-bar');
const seasonBadgeEl = document.getElementById('season-badge');
const weatherBadgeEl = document.getElementById('weather-badge');
const toastEl = document.getElementById('toast');

let toastTimer = null;

function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.add('hidden'), 2000);
}

function showFloatingText(plotEl, text, color = '#ffe066') {
  const popup = document.createElement('div');
  popup.className = 'float-popup';
  popup.style.color = color;
  popup.textContent = text;
  plotEl.appendChild(popup);
  setTimeout(() => popup.remove(), 950);
}

function getWeather() {
  return WEATHER_TYPES.find(w => w.id === state.weatherId) || WEATHER_TYPES[0];
}

function getCropSellPrice(cropKey) {
  const base = CROPS[cropKey].basePrice;
  const marketMult = state.marketMultipliers[cropKey] || 1;
  const goldenMult = 1 + state.upgrades.goldenSeeds * 0.2;
  return Math.round(base * marketMult * goldenMult);
}

function spendEnergy(amount) {
  if (state.energy < amount) {
    showToast('Too tired! Click Sleep for Next Day.');
    SoundFX.error();
    return false;
  }
  state.energy -= amount;
  return true;
}

function selectTool(toolKey) {
  state.selectedTool = toolKey;
  document.querySelectorAll('.tool-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.tool === toolKey);
  });
}

function buildSeedButtons() {
  const seasonId = SEASONS[state.seasonIndex].id;
  seedButtonsEl.innerHTML = '';
  Object.entries(CROPS).forEach(([key, crop]) => {
    const isBoost = crop.bestSeason === seasonId;
    const btn = document.createElement('button');
    btn.className = `tool-btn ${isBoost ? 'season-boost' : ''} ${state.selectedTool === key ? 'active' : ''}`;
    btn.dataset.tool = key;
    btn.innerHTML = `
      <span class="tool-icon">${crop.icon}</span>
      <span class="tool-name">${crop.name}${isBoost ? ' ★' : ''}</span>
      <span class="tool-meta">${crop.seedCost}g</span>
    `;
    btn.addEventListener('click', () => selectTool(key));
    seedButtonsEl.appendChild(btn);
  });
}

function buildGrid() {
  farmGridEl.innerHTML = '';
  state.plots.forEach((_, idx) => {
    const plotEl = document.createElement('div');
    plotEl.className = 'plot';
    plotEl.addEventListener('click', () => handlePlotClick(idx, plotEl));
    farmGridEl.appendChild(plotEl);
  });
}

function handlePlotClick(index, plotEl) {
  const plot = state.plots[index];
  const tool = state.selectedTool;

  // Ready crops always harvest instantly
  if (plot.cropKey && plot.progress >= CROPS[plot.cropKey].growTime) {
    harvestPlot(plot, plotEl);
    return;
  }

  if (tool === 'water') {
    if (!plot.watered && spendEnergy(WATER_ENERGY_COST)) {
      plot.watered = true;
      SoundFX.water();
      renderAndSave();
    }
    return;
  }

  if (tool === 'fertilize') {
    if (plot.fertilized) {
      showToast('Already fertilized!');
      return;
    }
    if (state.coins < FERTILIZER_COST) {
      showToast('Not enough coins for fertilizer!');
      SoundFX.error();
      return;
    }
    state.coins -= FERTILIZER_COST;
    plot.fertilized = true;
    SoundFX.fertilize();
    showFloatingText(plotEl, 'Fert!', '#d8b4fe');
    renderAndSave();
    return;
  }

  if (tool === 'harvest') {
    if (plot.cropKey) {
      showToast('Crop is still growing!');
      SoundFX.error();
    }
    return;
  }

  if (CROPS[tool]) {
    if (plot.cropKey) {
      showToast('Plot is occupied!');
      SoundFX.error();
      return;
    }
    const crop = CROPS[tool];
    if (state.coins < crop.seedCost) {
      showToast('Not enough coins!');
      SoundFX.error();
      return;
    }
    if (!spendEnergy(PLANT_ENERGY_COST)) return;

    state.coins -= crop.seedCost;
    plot.cropKey = tool;
    plot.progress = 0;
    if (getWeather().autoWater) plot.watered = true;
    SoundFX.plant();
    renderAndSave();
  }
}

function harvestPlot(plot, plotEl) {
  const cropKey = plot.cropKey;
  const yieldAmount = plot.fertilized ? 2 : 1;
  state.inventory[cropKey] = (state.inventory[cropKey] || 0) + yieldAmount;
  state.harvested += yieldAmount;

  if (!state.quest.claimed && state.quest.cropKey === cropKey) {
    state.quest.progress = Math.min(state.quest.target, state.quest.progress + yieldAmount);
  }

  plot.cropKey = null;
  plot.progress = 0;
  plot.fertilized = false;
  plot.watered = getWeather().autoWater;

  SoundFX.harvest();
  showFloatingText(plotEl, `+${yieldAmount} ${CROPS[cropKey].icon}`, '#8ee05e');
  renderAndSave();
}

function advanceDay() {
  state.day += 1;
  if ((state.day - 1) % 7 === 0) {
    state.seasonIndex = (state.seasonIndex + 1) % SEASONS.length;
    showToast(`New Season: ${SEASONS[state.seasonIndex].label}!`);
  }

  const weather = WEATHER_TYPES[Math.floor(Math.random() * WEATHER_TYPES.length)];
  state.weatherId = weather.id;
  state.energy = state.maxEnergy;
  state.marketMultipliers = generateMarketMultipliers(state.seasonIndex);
  state.quest = generateQuest(state.day);

  // Overnight growth
  state.plots.forEach(plot => {
    if (plot.cropKey) {
      const bonus = (plot.watered ? 5 : 2) * (1 + state.upgrades.greenhouse * 0.25);
      plot.progress = Math.min(CROPS[plot.cropKey].growTime, plot.progress + bonus);
    }
    plot.watered = weather.autoWater;
  });

  // Auto-sprinklers
  const autoCount = state.upgrades.sprinklers * 6;
  if (autoCount > 0 && !weather.autoWater) {
    const indices = state.plots.map((_, i) => i).sort(() => Math.random() - 0.5);
    indices.slice(0, autoCount).forEach(i => { state.plots[i].watered = true; });
  }

  SoundFX.nextDay();
  buildSeedButtons();
  showToast(`Day ${state.day} — ${weather.label}`);
  renderAndSave();
}

function sellCrop(cropKey) {
  const count = state.inventory[cropKey] || 0;
  if (count <= 0) return;
  const earnings = count * getCropSellPrice(cropKey);
  state.coins += earnings;
  state.inventory[cropKey] = 0;
  SoundFX.sell();
  showToast(`Sold ${count} ${CROPS[cropKey].name} for ${earnings}g!`);
  renderAndSave();
}

function sellAll() {
  let total = 0;
  Object.keys(CROPS).forEach(k => {
    const count = state.inventory[k] || 0;
    if (count > 0) {
      total += count * getCropSellPrice(k);
      state.inventory[k] = 0;
    }
  });
  if (total === 0) {
    showToast('Barn is empty!');
    return;
  }
  state.coins += total;
  SoundFX.sell();
  showToast(`Sold entire barn for ${total}g!`);
  renderAndSave();
}

function buyUpgrade(key) {
  const up = UPGRADES[key];
  const level = state.upgrades[key];
  if (level >= up.maxLevel) return;
  const cost = Math.round(up.baseCost * Math.pow(1.6, level));
  if (state.coins < cost) {
    showToast('Not enough coins!');
    SoundFX.error();
    return;
  }
  state.coins -= cost;
  state.upgrades[key] += 1;
  if (key === 'boots') {
    state.maxEnergy += 25;
    state.energy += 25;
  }
  SoundFX.upgrade();
  showToast(`Upgraded ${up.name} to Lv.${state.upgrades[key]}!`);
  renderAndSave();
}

function renderMarket() {
  marketListEl.innerHTML = '';
  Object.entries(CROPS).forEach(([key, crop]) => {
    const count = state.inventory[key] || 0;
    const price = getCropSellPrice(key);
    const mult = state.marketMultipliers[key];
    const trendClass = mult >= 1.1 ? 'trend-up' : mult <= 0.9 ? 'trend-down' : '';
    const trendIcon = mult >= 1.1 ? '▲' : mult <= 0.9 ? '▼' : '•';

    const row = document.createElement('div');
    row.className = 'market-row';
    row.innerHTML = `
      <div class="market-info">
        <span class="market-title">${crop.icon} ${crop.name} (x${count})</span>
        <span class="market-sub">Price: ${price}g <span class="${trendClass}">${trendIcon} ${Math.round(mult * 100)}%</span></span>
      </div>
      <button class="small-btn" ${count === 0 ? 'disabled' : ''}>Sell</button>
    `;
    row.querySelector('button').addEventListener('click', () => sellCrop(key));
    marketListEl.appendChild(row);
  });
}

function renderUpgrades() {
  upgradesListEl.innerHTML = '';
  Object.entries(UPGRADES).forEach(([key, up]) => {
    const level = state.upgrades[key];
    const isMax = level >= up.maxLevel;
    const cost = Math.round(up.baseCost * Math.pow(1.6, level));

    const card = document.createElement('div');
    card.className = 'upgrade-card';
    card.innerHTML = `
      <div class="upgrade-info">
        <span class="upgrade-title">${up.name} (Lv.${level}/${up.maxLevel})</span>
        <span class="upgrade-sub">${up.desc}</span>
      </div>
      <button class="small-btn" ${isMax ? 'disabled' : ''}>${isMax ? 'MAX' : cost + 'g'}</button>
    `;
    card.querySelector('button').addEventListener('click', () => buyUpgrade(key));
    upgradesListEl.appendChild(card);
  });
}

function renderQuest() {
  const q = state.quest;
  const crop = CROPS[q.cropKey];
  if (q.claimed) {
    questBannerEl.className = 'quest-banner done';
    questBannerEl.innerHTML = `<span>✅ Daily Quest Completed! Come back tomorrow for a new one.</span>`;
    return;
  }
  const ready = q.progress >= q.target;
  questBannerEl.className = `quest-banner ${ready ? 'done' : ''}`;
  questBannerEl.innerHTML = `
    <span>🎯 Quest: Harvest ${q.progress}/${q.target} ${crop.icon} ${crop.name} (Reward: ${q.reward}g)</span>
    ${ready ? '<button id="claim-quest-btn" class="small-btn">Claim!</button>' : ''}
  `;
  const claimBtn = document.getElementById('claim-quest-btn');
  if (claimBtn) {
    claimBtn.addEventListener('click', () => {
      state.coins += q.reward;
      q.claimed = true;
      SoundFX.upgrade();
      showToast(`Quest Complete! +${q.reward}g`);
      renderAndSave();
    });
  }
}

function render() {
  const weather = getWeather();
  document.body.className = weather.className;

  dayDisplayEl.textContent = state.day;
  coinsDisplayEl.textContent = `${state.coins}g`;
  harvestDisplayEl.textContent = state.harvested;
  energyDisplayEl.textContent = `${state.energy}/${state.maxEnergy}`;
  energyBarEl.style.width = `${(state.energy / state.maxEnergy) * 100}%`;
  seasonBadgeEl.textContent = SEASONS[state.seasonIndex].label;
  weatherBadgeEl.textContent = weather.label;

  const plotEls = farmGridEl.children;
  state.plots.forEach((plot, idx) => {
    const el = plotEls[idx];
    el.classList.toggle('watered', plot.watered);
    el.classList.toggle('fertilized', plot.fertilized);

    const icons = `<div class="plot-icons"><span>${plot.fertilized ? '🧪' : ''}</span><span>${plot.watered ? '💧' : ''}</span></div>`;

    if (!plot.cropKey) {
      el.classList.remove('ready');
      el.innerHTML = icons;
      return;
    }

    const crop = CROPS[plot.cropKey];
    const ratio = Math.min(1, plot.progress / crop.growTime);
    const emoji = ratio < 0.35 ? '🌱' : ratio < 1 ? '🌿' : crop.icon;
    el.classList.toggle('ready', ratio >= 1);

    el.innerHTML = `
      ${icons}
      <span class="crop-emoji">${emoji}</span>
      <div class="progress-bar">
        <div class="progress-fill" style="width: ${ratio * 100}%"></div>
      </div>
    `;
  });

  renderQuest();
  renderMarket();
  renderUpgrades();
}

function renderAndSave() {
  render();
  Storage.save(state);
}

// Growth Loop
setInterval(() => {
  let changed = false;
  const speedMult = (1 + state.upgrades.greenhouse * 0.25) * getWeather().growthMod;

  state.plots.forEach(plot => {
    if (!plot.cropKey) return;
    const growTime = CROPS[plot.cropKey].growTime;
    if (plot.progress < growTime) {
      const rate = (plot.watered ? 2 : 1) * speedMult;
      plot.progress = Math.min(growTime, plot.progress + rate);
      changed = true;
    }
  });
  if (changed) renderAndSave();
}, 1000);

// Tabs
document.querySelectorAll('.tab-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById(`tab-${btn.dataset.tab}`).classList.add('active');
  });
});

// Static Tools
document.querySelectorAll('#tab-tools .tool-btn[data-tool]').forEach(btn => {
  btn.addEventListener('click', () => selectTool(btn.dataset.tool));
});

document.getElementById('sell-all-btn').addEventListener('click', sellAll);
document.getElementById('next-day-btn').addEventListener('click', advanceDay);
document.getElementById('mute-btn').addEventListener('click', (e) => {
  e.target.textContent = SoundFX.toggleMute() ? '🔇' : '🔊';
});
document.getElementById('reset-btn').addEventListener('click', () => {
  if (confirm('Reset your entire farm progress?')) {
    Storage.clear();
    state = createInitialState();
    buildSeedButtons();
    render();
    showToast('Farm reset!');
  }
});

// Init
buildSeedButtons();
buildGrid();
render();
