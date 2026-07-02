// Sky Leap — tunable game constants.
// All physics values are expressed in virtual-resolution units per second.

const VIEW = {
  WIDTH: 400,
  HEIGHT: 700,
};

const PHYSICS = {
  GRAVITY: 2000,          // downward accel (units/s^2)
  JUMP_VELOCITY: -1000,   // impulse applied on landing (negative = up)
  MOVE_SPEED: 520,        // max horizontal speed from steering (units/s)
  MOVE_ACCEL: 4000,       // how quickly steering ramps horizontal velocity
  MOVE_FRICTION: 2600,    // decel when no steer input
};

const PLAYER = {
  WIDTH: 46,
  HEIGHT: 46,
  START_X: VIEW.WIDTH / 2,
  START_Y: VIEW.HEIGHT - 140,
};

// Branches grow inward from a trunk on the left or right edge, so the player
// zig-zags up the tree. MIN/MAX_WIDTH are branch lengths.
const TRUNK = {
  WIDTH: 34,        // visible bark column width at each edge
  INNER: 22,        // x where a left branch begins (right branch ends at W-INNER)
};

const BRANCH = {
  MIN_WIDTH: 78,
  MAX_WIDTH: 150,
  HEIGHT: 18,
  // Vertical gap between successive branches. Grows with difficulty.
  MIN_GAP: 70,
  MAX_GAP: 118,
  HARD_MIN_GAP: 96,
  HARD_MAX_GAP: 150,
};

const ACORN = {
  SIZE: 22,
  SPAWN_CHANCE: 0.28,     // chance a branch also spawns an acorn above it
  POINTS: 25,
};

const HAWK = {
  WIDTH: 58,
  HEIGHT: 40,
  SPEED: 130,             // horizontal patrol speed (units/s)
  // Altitude (in meters) at which hawks start appearing, and how frequency ramps.
  START_METERS: 45,
  BASE_CHANCE: 0.05,
  MAX_CHANCE: 0.32,
};

const SCORE = {
  METERS_PER_UNIT: 0.06,  // world units climbed -> "meters" shown to player
};

const DIFFICULTY = {
  // Meters over which the game ramps from easy to hard spawn parameters.
  RAMP_METERS: 260,
};

// Sky palette shifts with altitude: warm day at the bottom, crisp deep blue up
// high (where stars fade in). Each stop is [top, bottom] of the gradient.
const SKY = {
  LOW: ['#6cc0ec', '#dff2ff'],
  MID: ['#4da4dd', '#bfe6fa'],
  HIGH: ['#2b5f9e', '#7fb4e0'],
  MID_AT: 160,     // meters where LOW has fully blended into MID
  HIGH_AT: 420,    // meters where MID has fully blended into HIGH
  STARS_FROM: 240, // meters where stars begin to appear
};

const COLORS = {
  skyTop: '#6cc0ec',
  skyBottom: '#dff2ff',
  sun: '#fff2b0',
  sunGlow: 'rgba(255,242,176,0.45)',
  cloud: 'rgba(255,255,255,0.9)',
  hillFar: '#a9d9a0',
  hillNear: '#7cc06f',
  treeFar: '#8fce88',
  trunk: '#7a5230',
  trunkDark: '#5c3c20',
  trunkLight: '#8f6438',
  branch: '#7a5230',
  branchDark: '#5c3c20',
  leafDark: '#3f8a2f',
  leaf: '#55b23f',
  leafLight: '#7fd45f',
  acorn: '#a9702f',
  acornCap: '#5c3a1a',
  hawk: '#5a4632',
  squirrel: '#b5651d',
  squirrelDark: '#8f4d14',
  squirrelLight: '#d08040',
  squirrelBelly: '#f2d9b0',
  earPink: '#e8a58a',
  berry: '#d24b5a',
  star: '#fff7d6',
  text: '#2b2b2b',
  popup: '#fff0b8',
};
