// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical
// area; the renderer scales it to the window, so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** One in-game day, and the days in a season: a year is 4 seasons of 15 days. */
export const DAY_SECONDS = 5;
export const DAYS_PER_SEASON = 15;
export const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
/** Growth speed by season: spring rains, summer sun, autumn chill, winter frost. */
export const SEASON_GROWTH = [1.3, 1.0, 0.7, 0.4];

/** The three crops: grow time in seconds at growth 1.0, harvest value, seed price. */
export const CROPS = [
  { name: 'Sunpetal', grow: 12, value: 15, price: 5, flower: '#ffd94d', leaf: '#3f9e4d' },
  { name: 'Moonberry', grow: 20, value: 30, price: 10, flower: '#b678e8', leaf: '#2f7d5c' },
  { name: 'Emberoot', grow: 28, value: 50, price: 15, flower: '#ff7a3c', leaf: '#c25e2e' },
];

/** Emberoot sleeps through winter: it never grows while the season is Winter. */
export const WINTER_SLEEPER = 2;

export const START_COINS = 40;
export const START_SEEDS = [3, 2, 1];
/** Free seed delivery at the start of every season after the first. */
export const SEASON_DELIVERY = [2, 1, 1];

/** Watering: how long one watering keeps a bed wet, and how fast growth runs wet vs dry. */
export const WATER_SECONDS = 8;
export const WET_GROWTH = 1.6;
export const DRY_GROWTH = 0.4;
/** Seconds a planted, unwatered bed survives before it wilts. */
export const WILT_SECONDS = 25;
/** How often a weed may sprout, and the most weeds at once. */
export const WEED_INTERVAL = 9;
export const WEED_MAX = 3;

/** The beds: 4 columns by 3 rows in the right-hand garden. */
export const BEDS = { cols: 4, rows: 3, x: 244, y: 88, w: 238, h: 168, gapX: 14, gapY: 12 };
/** The seed cards in the left panel, one row per crop. */
export const SEED_CARDS = { x: 16, y: 150, w: 200, h: 74, gap: 12 };

export const PALETTE = {
  backdrop: '#2c4a22',
  grass: '#3d6b2f',
  grassDark: '#33592a',
  soil: '#6b4a2f',
  soilWet: '#4e3423',
  soilDry: '#7d5a38',
  panel: '#22401e',
  panelEdge: '#4d7a3a',
  text: '#f4ffe9',
  muted: '#b8d3a4',
  coin: '#ffd94d',
  water: '#6ec6ff',
  weed: '#8fae3e',
  wilt: '#8a6d4b',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'four-seasons-farm.best';
