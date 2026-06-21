/**
 * natsu-baileys
 * Custom Baileys wrapper — NatsuTech / DENTSU MD V7
 * Re-exports everything from @trashcore/baileys
 */

module.exports = require('@trashcore/baileys');

// Named exports for convenience
const base = require('@trashcore/baileys');

Object.keys(base).forEach((key) => {
  if (key !== 'default') {
    module.exports[key] = base[key];
  }
});

if (base.default) {
  module.exports.default = base.default;
}
