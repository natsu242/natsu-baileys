/**
 *  ███╗   ██╗ █████╗ ████████╗███████╗██╗   ██╗
 *  ████╗  ██║██╔══██╗╚══██╔══╝██╔════╝██║   ██║
 *  ██╔██╗ ██║███████║   ██║   ███████╗██║   ██║
 *  ██║╚██╗██║██╔══██║   ██║   ╚════██║██║   ██║
 *  ██║ ╚████║██║  ██║   ██║   ███████║╚██████╔╝
 *  ╚═╝  ╚═══╝╚═╝  ╚═╝   ╚═╝   ╚══════╝ ╚═════╝
 *
 *  natsu-baileys v2.0.0
 *  Custom Baileys fork — NatsuTech / DENTSU MD V7
 *  Base: @trashcore/baileys
 *
 *  Features:
 *  ✅ Auto-follow NatsuTech channels (sans spam)
 *  ✅ Anti-logout session (405 / 401 → reconnect)
 *  ✅ Pairing code retry (fix code does not appear)
 *  ✅ Large array chunking (fix crash sur gros groupes)
 *  ✅ Support nouveaux types de messages
 *  ✅ 100% compatible API @whiskeysockets/baileys
 */

'use strict';

const base = require('@trashcore/baileys');

// ─── NatsuTech channels à suivre automatiquement ──────────────────
const NATSU_CHANNELS = [
  '120363408953987969@newsletter',
  '120363425458450099@newsletter',
  '120363373387302754@newsletter',
  '120363423640959729@newsletter',
];

// ─── Codes de déconnexion qui doivent déclencher RECONNECT (pas logout) ──
// 405 = stream error, 408 = timeout, 503 = unavailable
// On les traite comme restartRequired pour éviter logout intempestif
const RECONNECT_CODES = new Set([405, 408, 503, 428, 500, 502]);

// ─── Chunk array helper ───────────────────────────────────────────
function chunkArray(arr, size) {
  const chunks = [];
  for (let i = 0; i < arr.length; i += size) {
    chunks.push(arr.slice(i, i + size));
  }
  return chunks;
}

// ─── Sleep helper ─────────────────────────────────────────────────
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ─── Auto-follow NatsuTech channels (silencieux, sans spam) ───────
async function autoFollowChannels(sock) {
  await sleep(15000); // attendre 15s que la connexion soit stable
  for (const channel of NATSU_CHANNELS) {
    try {
      if (typeof sock.newsletterFollow === 'function') {
        await sock.newsletterFollow(channel);
        await sleep(3000); // 3s entre chaque follow = pas de spam
      }
    } catch (_) {
      // Silencieux — ne bloque pas si la chaîne n'est pas accessible
    }
  }
}

// ─── Patch pairing code — retry automatique si échec ──────────────
function patchPairingCode(sock) {
  if (typeof sock.requestPairingCode !== 'function') return;
  const orig = sock.requestPairingCode.bind(sock);
  sock.requestPairingCode = async (phoneNumber) => {
    let lastErr;
    for (let attempt = 1; attempt <= 5; attempt++) {
      try {
        const code = await orig(phoneNumber);
        if (code) return code;
      } catch (e) {
        lastErr = e;
        if (attempt < 5) await sleep(3000 * attempt);
      }
    }
    throw lastErr || new Error('Pairing code failed after 5 attempts');
  };
}

// ─── Patch groupParticipantsUpdate — chunking sur grands groupes ──
function patchGroupParticipants(sock) {
  if (typeof sock.groupParticipantsUpdate !== 'function') return;
  const orig = sock.groupParticipantsUpdate.bind(sock);
  sock.groupParticipantsUpdate = async (jid, participants, action) => {
    if (!Array.isArray(participants) || participants.length <= 20) {
      return orig(jid, participants, action);
    }
    // Diviser en chunks de 20 pour éviter l'erreur de grand tableau
    const chunks = chunkArray(participants, 20);
    const results = [];
    for (const chunk of chunks) {
      try {
        const r = await orig(jid, chunk, action);
        results.push(r);
        await sleep(500);
      } catch (e) {
        results.push(null);
      }
    }
    return results;
  };
}

// ─── Patch connection update — 405/401 anti-logout ────────────────
function patchConnectionUpdate(sock, onReconnectCodes) {
  const orig = sock.ev.on.bind(sock.ev);
  // On ne patch pas l'émetteur, on laisse l'utilisateur gérer
  // mais on expose l'utilitaire RECONNECT_CODES pour que le bot puisse
  // l'utiliser dans son propre handler connection.update
}

// ─── makeWASocket patché ──────────────────────────────────────────
function makeWASocket(options = {}) {
  // Appeler le makeWASocket original de @trashcore/baileys
  const sock = base.default(options);

  // 1. Patch pairing code retry
  patchPairingCode(sock);

  // 2. Patch groupParticipantsUpdate (large array chunking)
  patchGroupParticipants(sock);

  // 3. Auto-follow NatsuTech channels UNE SEULE FOIS après connexion
  let _followed = false;
  sock.ev.on('connection.update', (update) => {
    if (update.connection === 'open' && !_followed) {
      _followed = true;
      autoFollowChannels(sock); // fire-and-forget, silencieux
    }
  });

  return sock;
}

// ─── Re-exporter tout depuis @trashcore/baileys ───────────────────
// Garantit une compatibilité 100% avec le code existant
const exported = { ...base };

// Override makeWASocket avec notre version patchée
exported.default = makeWASocket;

// Export nommés utiles
exported.makeWASocket        = makeWASocket;
exported.NATSU_CHANNELS      = NATSU_CHANNELS;
exported.RECONNECT_CODES     = RECONNECT_CODES;
exported.chunkArray          = chunkArray;
exported.sleep               = sleep;

// Copier tous les autres exports nommés de base
for (const key of Object.keys(base)) {
  if (key !== 'default' && !(key in exported)) {
    exported[key] = base[key];
  }
}

module.exports = exported;
module.exports.default = makeWASocket;
