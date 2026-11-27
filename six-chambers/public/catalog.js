/*
 * Item catalog, shared by the server (prices, rarities, drops) and the browser (names and look).
 * Loaded with <script src="catalog.js"> in the page and require()d by server.js.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.SIX_CATALOG = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var RARITIES = ['common', 'uncommon', 'rare', 'epic', 'legendary'];   // the ones crates can drop; 'admin' items are only ever given
  var RARITY_NAME = { common: 'Common', uncommon: 'Uncommon', rare: 'Rare', epic: 'Epic', legendary: 'Legendary', admin: 'Admin' };
  var RARITY_COLOR = { common: '#9aa6a0', uncommon: '#5fbf7a', rare: '#4f8dff', epic: '#b266ff', legendary: '#ffb02e', admin: '#ff4fa3' };
  // coins returned when a crate drops a skin you already own
  var REFUND = { common: 2, uncommon: 5, rare: 12, epic: 30, legendary: 80 };

  var items = [
    /* ---- hats (bought directly) ---- */
    { id: 'hat_beanie',  slot: 'hat', name: 'Beanie',        rarity: 'common',   price: 10,  vis: { kind: 'beanie',  color: 0x7a2b2b, band: 0x3a1414 } },
    { id: 'hat_bowler',  slot: 'hat', name: 'Bowler',        rarity: 'common',   price: 15,  vis: { kind: 'bowler',  color: 0x1c1c20, band: 0x0a0a0c } },
    { id: 'hat_fedora',  slot: 'hat', name: 'Fedora',        rarity: 'uncommon', price: 20,  vis: { kind: 'fedora',  color: 0x6b5a45, band: 0x2a1f14 } },
    { id: 'hat_tophat',  slot: 'hat', name: 'Top Hat',       rarity: 'uncommon', price: 30,  vis: { kind: 'tophat',  color: 0x0c0c0e, band: 0xb3261e } },
    { id: 'hat_cowboy',  slot: 'hat', name: 'Cowboy Hat',    rarity: 'rare',     price: 40,  vis: { kind: 'cowboy',  color: 0x8a6a3c, band: 0x3b2410 } },
    { id: 'hat_crown',   slot: 'hat', name: 'Gold Crown',    rarity: 'epic',     price: 100, vis: { kind: 'crown',   color: 0xd1a84b, band: 0xb3261e } },

    { id: 'hat_party',   slot: 'hat', name: 'Party Hat',     rarity: 'common',   price: 8,   vis: { kind: 'party',   color: 0xe63e8c, band: 0xffe14d } },
    { id: 'hat_cap',     slot: 'hat', name: 'Ball Cap',      rarity: 'common',   price: 12,  vis: { kind: 'cap',     color: 0x2c5fa8, band: 0xf0f0f0 } },
    { id: 'hat_beret',   slot: 'hat', name: 'Beret',         rarity: 'common',   price: 14,  vis: { kind: 'beret',   color: 0x7a1f3d, band: 0x2a0a14 } },
    { id: 'hat_chef',    slot: 'hat', name: 'Chef Hat',      rarity: 'uncommon', price: 25,  vis: { kind: 'chef',    color: 0xf2f2ee, band: 0xd8d8d0 } },
    { id: 'hat_pirate',  slot: 'hat', name: 'Pirate Hat',    rarity: 'rare',     price: 45,  vis: { kind: 'pirate',  color: 0x1a1a1f, band: 0xd1a84b } },
    { id: 'hat_wizard',  slot: 'hat', name: 'Wizard Hat',    rarity: 'rare',     price: 55,  vis: { kind: 'wizard',  color: 0x3a2a7a, band: 0xd1a84b } },
    { id: 'hat_viking',  slot: 'hat', name: 'Viking Helmet', rarity: 'epic',     price: 80,  vis: { kind: 'viking',  color: 0x8a8f94, band: 0xe8e0c8 } },

    /* ---- accessories (bought directly) ---- */
    { id: 'acc_bandana', slot: 'acc', name: 'Bandana',       rarity: 'common',   price: 10,  vis: { kind: 'bandana', color: 0xa81f1f } },
    { id: 'acc_bowtie',  slot: 'acc', name: 'Bow Tie',       rarity: 'common',   price: 12,  vis: { kind: 'bowtie',  color: 0xb3261e } },
    { id: 'acc_shades',  slot: 'acc', name: 'Shades',        rarity: 'uncommon', price: 15,  vis: { kind: 'shades',  color: 0x050505 } },
    { id: 'acc_eyepatch',slot: 'acc', name: 'Eyepatch',      rarity: 'uncommon', price: 20,  vis: { kind: 'eyepatch',color: 0x0a0a0a } },
    { id: 'acc_monocle', slot: 'acc', name: 'Monocle',       rarity: 'rare',     price: 30,  vis: { kind: 'monocle', color: 0xd1a84b } },
    { id: 'acc_chain',   slot: 'acc', name: 'Gold Chain',    rarity: 'epic',     price: 60,  vis: { kind: 'chain',   color: 0xe0b84e } },

    { id: 'acc_mustache',  slot: 'acc', name: 'Mustache',     rarity: 'common',   price: 10,  vis: { kind: 'mustache',  color: 0x2a1a10 } },
    { id: 'acc_necktie',   slot: 'acc', name: 'Necktie',      rarity: 'common',   price: 14,  vis: { kind: 'necktie',   color: 0x1f3f8a } },
    { id: 'acc_scarf',     slot: 'acc', name: 'Scarf',        rarity: 'uncommon', price: 20,  vis: { kind: 'scarf',     color: 0xc2452d } },
    { id: 'acc_headphones',slot: 'acc', name: 'Headphones',   rarity: 'uncommon', price: 25,  vis: { kind: 'headphones',color: 0x1a1a1a } },
    { id: 'acc_goggles',   slot: 'acc', name: 'Aviator Goggles', rarity: 'rare',  price: 40,  vis: { kind: 'goggles',   color: 0x6b4a2a } },

    /* ---- gun skins (from crates only; the default is free) ---- */
    { id: 'skin_std',      slot: 'skin', name: 'Standard Issue', rarity: 'common',    price: 0, free: true, vis: { body: 0x2d363a, metal: 0.85, rough: 0.35, trim: 0x3a4448 } },

    { id: 'skin_rust',     slot: 'skin', name: 'Rusted',        rarity: 'common',    vis: { body: 0x6b3b24, metal: 0.45, rough: 0.9,  trim: 0x4a2716 } },
    { id: 'skin_olive',    slot: 'skin', name: 'Olive Drab',    rarity: 'common',    vis: { body: 0x4b5232, metal: 0.4,  rough: 0.8,  trim: 0x333822 } },
    { id: 'skin_slate',    slot: 'skin', name: 'Slate',         rarity: 'common',    vis: { body: 0x4a5560, metal: 0.6,  rough: 0.55, trim: 0x2f3841 } },
    { id: 'skin_sand',     slot: 'skin', name: 'Desert Sand',   rarity: 'common',    vis: { body: 0xa89369, metal: 0.35, rough: 0.75, trim: 0x7a6a49 } },

    { id: 'skin_steel',    slot: 'skin', name: 'Brushed Steel', rarity: 'uncommon',  vis: { body: 0x9aa3a8, metal: 0.95, rough: 0.35, trim: 0x6d767b } },
    { id: 'skin_midnight', slot: 'skin', name: 'Midnight',      rarity: 'uncommon',  vis: { body: 0x14213d, metal: 0.85, rough: 0.3,  trim: 0x0a1226 } },
    { id: 'skin_crimson',  slot: 'skin', name: 'Crimson',       rarity: 'uncommon',  vis: { body: 0x7a1620, metal: 0.65, rough: 0.35, trim: 0x4d0d14 } },
    { id: 'skin_forest',   slot: 'skin', name: 'Forest',        rarity: 'uncommon',  vis: { body: 0x1f4d2e, metal: 0.6,  rough: 0.4,  trim: 0x12301c } },

    { id: 'skin_gold',     slot: 'skin', name: 'Gold Plated',   rarity: 'rare',      vis: { body: 0xd1a84b, metal: 1.0,  rough: 0.22, trim: 0xf0cf7a } },
    { id: 'skin_chrome',   slot: 'skin', name: 'Chrome',        rarity: 'rare',      vis: { body: 0xe6ecef, metal: 1.0,  rough: 0.08, trim: 0xffffff } },
    { id: 'skin_cobalt',   slot: 'skin', name: 'Cobalt',        rarity: 'rare',      vis: { body: 0x1d4fd6, metal: 0.9,  rough: 0.2,  trim: 0x8fb0ff } },

    { id: 'skin_violet',   slot: 'skin', name: 'Neon Violet',   rarity: 'epic',      vis: { body: 0x2a0e4a, metal: 0.8,  rough: 0.25, trim: 0xb266ff, glow: 0x7a2dff, glowI: 0.55 } },
    { id: 'skin_toxic',    slot: 'skin', name: 'Toxic',         rarity: 'epic',      vis: { body: 0x0e2a14, metal: 0.8,  rough: 0.25, trim: 0x39ff6a, glow: 0x1fd24a, glowI: 0.55 } },
    { id: 'skin_bloodmoon',slot: 'skin', name: 'Blood Moon',    rarity: 'epic',      vis: { body: 0x2a0508, metal: 0.85, rough: 0.25, trim: 0xff3b3b, glow: 0xc4161c, glowI: 0.6 } },

    { id: 'skin_ash',      slot: 'skin', name: 'Ash',           rarity: 'common',    vis: { body: 0x8a8d90, metal: 0.4,  rough: 0.7,  trim: 0x5c5f62 } },
    { id: 'skin_bone',     slot: 'skin', name: 'Bone',          rarity: 'common',    vis: { body: 0xe3d9c0, metal: 0.2,  rough: 0.8,  trim: 0xb8ac8c } },
    { id: 'skin_bubblegum',slot: 'skin', name: 'Bubblegum',     rarity: 'common',    vis: { body: 0xf277b4, metal: 0.3,  rough: 0.5,  trim: 0xffb3d9 } },

    { id: 'skin_ocean',    slot: 'skin', name: 'Deep Ocean',    rarity: 'uncommon',  vis: { body: 0x0f5a73, metal: 0.7,  rough: 0.3,  trim: 0x4fd0e6 } },
    { id: 'skin_sunset',   slot: 'skin', name: 'Sunset',        rarity: 'uncommon',  vis: { body: 0xd9622b, metal: 0.6,  rough: 0.35, trim: 0xffc15a } },
    { id: 'skin_royal',    slot: 'skin', name: 'Royal Purple',  rarity: 'uncommon',  vis: { body: 0x4a1a7a, metal: 0.75, rough: 0.3,  trim: 0xd1a84b } },

    { id: 'skin_rosegold', slot: 'skin', name: 'Rose Gold',     rarity: 'rare',      vis: { body: 0xd9937c, metal: 1.0,  rough: 0.2,  trim: 0xffd0bd } },
    { id: 'skin_obsidian', slot: 'skin', name: 'Obsidian',      rarity: 'rare',      vis: { body: 0x07070a, metal: 1.0,  rough: 0.06, trim: 0x6a6a82 } },
    { id: 'skin_emerald',  slot: 'skin', name: 'Emerald',       rarity: 'rare',      vis: { body: 0x0f7a4a, metal: 0.95, rough: 0.12, trim: 0x7affc0 } },

    { id: 'skin_ice',      slot: 'skin', name: 'Frostbite',     rarity: 'epic',      vis: { body: 0x9fdcf0, metal: 0.7,  rough: 0.12, trim: 0xffffff, glow: 0x6fd8ff, glowI: 0.5, fx: 'spark', fxColor: 0xcff4ff } },
    { id: 'skin_ember',    slot: 'skin', name: 'Ember',         rarity: 'epic',      vis: { body: 0x1f0a06, metal: 0.8,  rough: 0.3,  trim: 0xff8a3c, glow: 0xff4a00, glowI: 0.6, fx: 'flame', fxColor: 0xff7a1a } },
    { id: 'skin_vapor',    slot: 'skin', name: 'Vaporwave',     rarity: 'epic',      vis: { body: 0x1a0a3a, metal: 0.85, rough: 0.2,  trim: 0xff5fd0, glow: 0x35e0ff, glowI: 0.6, cycle: true } },

    { id: 'skin_molten',   slot: 'skin', name: 'Molten Core',   rarity: 'legendary', vis: { body: 0x1a0a05, metal: 0.7,  rough: 0.3,  trim: 0xffa24d, glow: 0xff5a00, glowI: 0.9, pulse: true, fx: 'flame', fxColor: 0xff7a1a, muzzle: 0xff6a00 } },
    { id: 'skin_aurora',   slot: 'skin', name: 'Aurora',        rarity: 'legendary', vis: { body: 0x070a16, metal: 0.9,  rough: 0.15, trim: 0xffffff, glow: 0x4de1ff, glowI: 0.9, cycle: true, fx: 'spark', fxColor: 0x9ff0ff } },
    { id: 'skin_prism',    slot: 'skin', name: 'Prismatic',     rarity: 'legendary', vis: { body: 0x0b0b12, metal: 1.0,  rough: 0.08, trim: 0xffffff, glow: 0xffffff, glowI: 1.0, cycle: true, fx: 'spark', fxColor: 0xffffff } }
  ,
    /* ---- ADMIN ONLY: never sold, never in crates. Given with the admin panel. ---- */
    { id: 'hat_shrimp',  slot: 'hat', name: 'Jumbo Shrimp',  rarity: 'admin', admin: true, vis: { kind: 'shrimp', color: 0xff7a4d, band: 0xffc2a0 } },
    { id: 'hat_halo',    slot: 'hat', name: 'Halo',          rarity: 'admin', admin: true, vis: { kind: 'halo',   color: 0xffe27a, band: 0xffffff } },
    { id: 'hat_devil',   slot: 'hat', name: 'Devil Horns',   rarity: 'admin', admin: true, vis: { kind: 'devil',  color: 0xb3121a, band: 0x3a0508 } },
    { id: 'hat_cone',    slot: 'hat', name: 'Traffic Cone',  rarity: 'admin', admin: true, vis: { kind: 'cone',   color: 0xff6a00, band: 0xffffff } },
    { id: 'hat_duck',    slot: 'hat', name: 'Rubber Duck',   rarity: 'admin', admin: true, vis: { kind: 'duck',   color: 0xffd92e, band: 0xff8a1a } },
    { id: 'hat_prop',    slot: 'hat', name: 'Propeller Cap', rarity: 'admin', admin: true, vis: { kind: 'prop',   color: 0xe63e3e, band: 0x2c6fe0 } },
    { id: 'hat_flame',   slot: 'hat', name: 'Crown of Flame',rarity: 'admin', admin: true, vis: { kind: 'flame',  color: 0xff5a00, band: 0xffd23a } },

    { id: 'acc_laser',   slot: 'acc', name: 'Laser Eyes',    rarity: 'admin', admin: true, vis: { kind: 'laser',   color: 0xff2a2a } },
    { id: 'acc_clown',   slot: 'acc', name: 'Clown Nose',    rarity: 'admin', admin: true, vis: { kind: 'clown',   color: 0xe01818 } },
    { id: 'acc_wings',   slot: 'acc', name: 'Angel Wings',   rarity: 'admin', admin: true, vis: { kind: 'wings',   color: 0xf6f6ff } },
    { id: 'acc_cape',    slot: 'acc', name: 'Royal Cape',    rarity: 'admin', admin: true, vis: { kind: 'cape',    color: 0x8a0f1c } },
    { id: 'acc_shrimpt', slot: 'acc', name: 'Shrimp Necklace', rarity: 'admin', admin: true, vis: { kind: 'shrimpn', color: 0xff7a4d } },

    /* ---- ADMIN ONLY gun skins with special effects (fx = particles, muzzle = shot flash colour) ---- */
    { id: 'skin_shrimp',   slot: 'skin', name: 'Shrimp Gun',    rarity: 'admin', admin: true, vis: { body: 0xff7a4d, metal: 0.25, rough: 0.45, trim: 0xffc2a0, glow: 0xff5a7a, glowI: 0.35, shrimp: true, fx: 'bubble', fxColor: 0xffd6e4, muzzle: 0xff7fa8 } },
    { id: 'skin_inferno',  slot: 'skin', name: 'Inferno',       rarity: 'admin', admin: true, vis: { body: 0x120503, metal: 0.6,  rough: 0.4,  trim: 0xff7a1a, glow: 0xff3a00, glowI: 1.0, pulse: true, fx: 'flame', fxColor: 0xff6a10, muzzle: 0xff5a00, burn: true } },
    { id: 'skin_midas',    slot: 'skin', name: 'Midas Touch',   rarity: 'admin', admin: true, vis: { body: 0xf0c64a, metal: 1.0,  rough: 0.12, trim: 0xfff0a8, glow: 0xffc830, glowI: 0.5, fx: 'coin', fxColor: 0xffd84a, muzzle: 0xffd84a } },
    { id: 'skin_glitch',   slot: 'skin', name: 'Glitch',        rarity: 'admin', admin: true, vis: { body: 0x050a08, metal: 0.7,  rough: 0.3,  trim: 0x00ff9c, glow: 0x00ff9c, glowI: 0.8, glitch: true, fx: 'electric', fxColor: 0x39ffb0, muzzle: 0x39ffb0 } },
    { id: 'skin_void',     slot: 'skin', name: 'Void',          rarity: 'admin', admin: true, vis: { body: 0x020006, metal: 1.0,  rough: 0.05, trim: 0x7a2dff, glow: 0x4a00c8, glowI: 0.7, pulse: true, fx: 'smoke', fxColor: 0x5a1fd0, muzzle: 0x7a2dff } },
    { id: 'skin_plasma',   slot: 'skin', name: 'Plasma Rifle',  rarity: 'admin', admin: true, vis: { body: 0x06121c, metal: 0.9,  rough: 0.15, trim: 0x4de1ff, glow: 0x00d0ff, glowI: 1.0, cycle: false, fx: 'electric', fxColor: 0x7aeaff, muzzle: 0x4de1ff } },
    { id: 'skin_rainbow',  slot: 'skin', name: 'Rainbow Blaster', rarity: 'admin', admin: true, vis: { body: 0xffffff, metal: 0.5, rough: 0.2, trim: 0xffffff, glow: 0xff0000, glowI: 0.9, cycle: true, fx: 'spark', fxColor: 0xffffff, muzzle: 0xffffff, rainbow: true } }
  ];

  // basis points (out of 10000) per rarity
  var crates = [
    { id: 'crate_std', name: 'Standard Crate', price: 25,  odds: { common: 5500, uncommon: 2800, rare: 1100, epic: 500, legendary: 100 } },
    { id: 'crate_pro', name: 'Premium Crate',  price: 100, odds: { common: 0,    uncommon: 4500, rare: 3500, epic: 1500, legendary: 500 } }
  ];

  var byId = {}; items.forEach(function (it) { byId[it.id] = it; });
  var crateById = {}; crates.forEach(function (c) { crateById[c.id] = c; });

  return {
    version: 2,
    WIN_COINS: 5,
    RARITIES: RARITIES, RARITY_NAME: RARITY_NAME, RARITY_COLOR: RARITY_COLOR, REFUND: REFUND,
    items: items, crates: crates, byId: byId, crateById: crateById,
    SLOTS: ['hat', 'acc', 'skin'],
    DEFAULT_SKIN: 'skin_std'
  };
});
