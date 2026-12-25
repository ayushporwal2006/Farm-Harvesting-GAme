const GRID_SIZE = 36; // Expanded 6x6 farm grid
const FERTILIZER_COST = 12;
const WATER_ENERGY_COST = 4;
const PLANT_ENERGY_COST = 5;

const CROPS = {
  wheat:      { name: 'Wheat',      icon: '🌾', seedCost: 5,  basePrice: 12, growTime: 6,  bestSeason: 'autumn' },
  carrot:     { name: 'Carrot',     icon: '🥕', seedCost: 10, basePrice: 24, growTime: 9,  bestSeason: 'spring' },
  strawberry: { name: 'Strawberry', icon: '🍓', seedCost: 16, basePrice: 38, growTime: 11, bestSeason: 'spring' },
  tomato:     { name: 'Tomato',     icon: '🍅', seedCost: 20, basePrice: 48, growTime: 13, bestSeason: 'summer' },
  corn:       { name: 'Corn',       icon: '🌽', seedCost: 28, basePrice: 68, growTime: 15, bestSeason: 'summer' },
  pumpkin:    { name: 'Pumpkin',    icon: '🎃', seedCost: 42, basePrice: 105, growTime: 19, bestSeason: 'autumn' },
  turnip:     { name: 'Frost Turnip', icon: '🥔', seedCost: 30, basePrice: 78, growTime: 14, bestSeason: 'winter' }
};

const SEASONS = [
  { id: 'spring', label: '🌸 Spring' },
  { id: 'summer', label: '☀️ Summer' },
  { id: 'autumn', label: '🍂 Autumn' },
  { id: 'winter', label: '❄️ Winter' }
];

const WEATHER_TYPES = [
  { id: 'sunny',  label: '☀️ Sunny',  className: '',       autoWater: false, growthMod: 1.0 },
  { id: 'rainy',  label: '🌧️ Rainy',  className: 'rainy',  autoWater: true,  growthMod: 1.2 },
  { id: 'sunset', label: '🌅 Sunset', className: 'sunset', autoWater: false, growthMod: 1.0 },
  { id: 'storm',  label: '⛈️ Storm',  className: 'storm',  autoWater: true,  growthMod: 1.4 }
];

const UPGRADES = {
  sprinklers: {
    name: 'Auto-Sprinklers',
    desc: 'Water 6 random plots automatically every morning',
    baseCost: 80,
    maxLevel: 6
  },
  boots: {
    name: 'Comfy Boots',
    desc: '+25 Max Energy per level',
    baseCost: 60,
    maxLevel: 4
  },
  goldenSeeds: {
    name: 'Golden Seeds',
    desc: '+20% crop sell value per level',
    baseCost: 110,
    maxLevel: 5
  },
  greenhouse: {
    name: 'Growth Lamps',
    desc: '+25% faster crop growth speed per level',
    baseCost: 95,
    maxLevel: 4
  }
};
