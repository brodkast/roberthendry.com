// Every number that decides how the game plays lives here.
// Balance is checked with test/duels.cjs (small fights) and test/matches.cjs (whole matches).
(function (root) {
  const CFG = {
    squads: 8, cap: 30, worldR: 2050, size: 4500,

    // One entry per animal. dmg is per bullet; card is how many join from one chest card.
    kinds: {
      chicken:  { name: 'Chicken',  hp: 75,  speed: 262, r: 14, gun: 'musket',   dmg: 24, cd: 2.0,  range: 305, shotV: 900, card: 3 },
      fox:      { name: 'Fox',      hp: 118, speed: 275, r: 16, gun: 'bow',      dmg: 21, cd: 1.0,  range: 280, shotV: 640, card: 2 },
      pig:      { name: 'Pig',      hp: 300, speed: 252, r: 20, gun: 'shotgun',  dmg: 9.5,  cd: 1.45, range: 165, shotV: 760, pellets: 5, spread: 0.3, card: 1 },
      squirrel: { name: 'Squirrel', hp: 78,  speed: 285, r: 13, gun: 'revolver', dmg: 9,  cd: 0.17, range: 235, shotV: 820, clip: 6, reload: 1.35, card: 2 },
      dog:      { name: 'Sheepdog', hp: 260, speed: 212, r: 19 },
      crow:     { name: 'Crow',     hp: 26,  speed: 120, r: 13, dmg: 5, cd: 1.1, range: 34 },
    },
    // fox beats chicken, chicken beats squirrel, squirrel beats pig, pig beats fox.
    beats: { fox: 'chicken', chicken: 'squirrel', squirrel: 'pig', pig: 'fox' },
    strong: 1.6, weak: 0.62,

    // What the sheepdog can carry. ammo -1 never runs out.
    dogGuns: {
      slingshot: { name: 'Slingshot',     dmg: 13, cd: 0.5,  range: 280, shotV: 620, ammo: -1 },
      double:    { name: 'Double-barrel', dmg: 10, cd: 0.95, range: 215, shotV: 800, ammo: 8, pellets: 11, spread: 0.42, knock: 170 },
      rifle:     { name: 'Long rifle',    dmg: 62, cd: 1.15, range: 560, shotV: 1300, ammo: 8, pierce: 3 },
      dynamite:  { name: 'Dynamite',      dmg: 85, cd: 1.0,  range: 330, ammo: 4, radius: 125, fuse: 0.85, lob: true, knock: 330 },
      beehive:   { name: 'Beehive',       dmg: 17, cd: 1.0,  range: 320, ammo: 3, radius: 95, last: 5.5, fuse: 0.6, lob: true },
    },

    // One ability per animal, one button per ability.
    abilities: {
      chicken:  { name: 'Flap',   cd: 13, time: 1.5, speed: 215 },           // airborne: nothing hits them; muskets loaded on landing
      fox:      { name: 'Dash',   cd: 9,  time: 0.36, speed: 860, dmg: 30 },
      pig:      { name: 'Charge', cd: 11, time: 0.85, speed: 430, dmg: 26, knock: 300, armor: 0.5 },
      squirrel: { name: 'Stash',  cd: 15, heal: 0.3, max: 10 },              // each drops an acorn that heals whoever eats it
    },
    sprint: { mul: 1.65, time: 1.0, cd: 5 },
    crowdSlow: 0.0055,        // each animal makes the squad this much slower
    moveFire: 0.6,            // fire rate while the squad is on the move
    regenWait: 5, regen: 0.045,

    // Corn buys chests. The price goes up by chestStep each time.
    startCorn: 6, chestBase: 4, chestStep: 2, chestMax: 26, chestTime: 0.55, pickTime: 9,
    cornOnMap: 190, crates: 60, crateCorn: 3, crowFlocks: 13, chests: 50, goldChests: 5, guns: 16,
    dropCorn: 3, restock: 0.3,

    // The flood: [start, end, share of the valley still dry at the end], then harm per second (share of full health).
    flood: [
      { from: 40,  to: 66,  dry: 0.74, harm: 0.07 },
      { from: 88,  to: 114, dry: 0.51, harm: 0.10 },
      { from: 134, to: 158, dry: 0.32, harm: 0.14 },
      { from: 174, to: 196, dry: 0.16, harm: 0.19 },
      { from: 208, to: 240, dry: 0.0,  harm: 0.26 },
    ],

    // Rival levels. nerve is the odds they want before attacking; think is seconds between decisions;
    // grace is how many seconds they stay shy of the player at the start.
    levels: {
      easy:   { name: 'Greenhorn', nerve: [1.7, 2.6], think: [0.7, 1.2],  ability: 0.25, misjudge: 0.45, dmg: 0.54, grace: 110 },
      normal: { name: 'Regular',   nerve: [1.15, 2.0], think: [0.4, 0.8], ability: 0.55, misjudge: 0.28, dmg: 0.68, grace: 70 },
      hard:   { name: 'Ornery',    nerve: [0.95, 1.5], think: [0.2, 0.4], ability: 0.9,  misjudge: 0.12, dmg: 1.2, grace: 0 },
    },
    names: ['MudcatMabel', 'cornpone_77', 'HollerHank', 'BiscuitThief', 'granny_sixgun', 'PossumKing', 'Dewey_Dell', 'swampwater', 'TaterTess', 'JugbandJoe', 'no1_haybaler', 'OleRusty', 'PickleBarrel', 'crawdaddy_', 'SkeeterB', 'MooseMcGraw', 'ButterbeanBill', 'lil_thresher'],
    colors: ['#d8432f', '#2f7fb5', '#e8a51f', '#4b9a57', '#8a56a3', '#e27a9b', '#38a39a', '#8a6242'],
  };
  root.CFG = CFG;
  if (typeof module !== 'undefined') module.exports = CFG;
})(typeof window !== 'undefined' ? window : globalThis);
