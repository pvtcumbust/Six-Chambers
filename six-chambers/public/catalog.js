/*
 * Item catalog, shared by the server (prices, rarities, drops) and the browser (names and look).
 * Loaded with <script src="catalog.js"> in the page and require()d by server.js.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.SIX_CATALOG = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var RARITIES = ['common', 'uncommon', 'rare', 'epic', 'legendary'];
  var RARITY_NAME = { common: 'Common', uncommon: 'Uncommon', rare: 'Rare', epic: 'Epic', legendary: 'Legendary' };
  var RARITY_COLOR = { common: '#9aa6a0', uncommon: '#5fbf7a', rare: '#4f8dff', epic: '#b266ff', legendary: '#ffb02e' };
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

    /* ---- accessories (bought directly) ---- */
    { id: 'acc_bandana', slot: 'acc', name: 'Bandana',       rarity: 'common',   price: 10,  vis: { kind: 'bandana', color: 0xa81f1f } },
    { id: 'acc_bowtie',  slot: 'acc', name: 'Bow Tie',       rarity: 'common',   price: 12,  vis: { kind: 'bowtie',  color: 0xb3261e } },
    { id: 'acc_shades',  slot: 'acc', name: 'Shades',        rarity: 'uncommon', price: 15,  vis: { kind: 'shades',  color: 0x050505 } },
    { id: 'acc_eyepatch',slot: 'acc', name: 'Eyepatch',      rarity: 'uncommon', price: 20,  vis: { kind: 'eyepatch',color: 0x0a0a0a } },
    { id: 'acc_monocle', slot: 'acc', name: 'Monocle',       rarity: 'rare',     price: 30,  vis: { kind: 'monocle', color: 0xd1a84b } },
    { id: 'acc_chain',   slot: 'acc', name: 'Gold Chain',    rarity: 'epic',     price: 60,  vis: { kind: 'chain',   color: 0xe0b84e } },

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

    { id: 'skin_molten',   slot: 'skin', name: 'Molten Core',   rarity: 'legendary', vis: { body: 0x1a0a05, metal: 0.7,  rough: 0.3,  trim: 0xffa24d, glow: 0xff5a00, glowI: 0.9, pulse: true } },
    { id: 'skin_aurora',   slot: 'skin', name: 'Aurora',        rarity: 'legendary', vis: { body: 0x070a16, metal: 0.9,  rough: 0.15, trim: 0xffffff, glow: 0x4de1ff, glowI: 0.9, cycle: true } }
  ];

  // basis points (out of 10000) per rarity
  var crates = [
    { id: 'crate_std', name: 'Standard Crate', price: 25,  odds: { common: 5500, uncommon: 2800, rare: 1100, epic: 500, legendary: 100 } },
    { id: 'crate_pro', name: 'Premium Crate',  price: 100, odds: { common: 0,    uncommon: 4500, rare: 3500, epic: 1500, legendary: 500 } }
  ];

  var byId = {}; items.forEach(function (it) { byId[it.id] = it; });
  var crateById = {}; crates.forEach(function (c) { crateById[c.id] = c; });

  return {
    version: 1,
    WIN_COINS: 5,
    RARITIES: RARITIES, RARITY_NAME: RARITY_NAME, RARITY_COLOR: RARITY_COLOR, REFUND: REFUND,
    items: items, crates: crates, byId: byId, crateById: crateById,
    SLOTS: ['hat', 'acc', 'skin'],
    DEFAULT_SKIN: 'skin_std'
  };
});
