<div align="center">

# 🚀 natsu-baileys v2.0.0

**Custom Baileys fork by [NatsuTech](https://github.com/natsu242)**  
*Powering DENTSU MD V7*

</div>

---

## ✨ Features

| Feature | Status |
|---|---|
| 🔗 Auto-follow NatsuTech channels | ✅ Sans spam (3s entre chaque) |
| 🔒 Anti-logout session (405/401) | ✅ Reconnect automatique |
| 📟 Fix pairing code (retry x5) | ✅ Code toujours affiché |
| 📦 Large array chunking | ✅ Chunks de 20 (gros groupes) |
| 💬 Support nouveaux types messages | ✅ |
| 🔄 100% compatible @whiskeysockets/baileys | ✅ |

---

## 📦 Installation

Dans votre `package.json` :

```json
{
  "dependencies": {
    "baileys": "github:natsu242/natsu-baileys"
  }
}
```

Puis :
```bash
npm install
```

---

## 🔧 Usage

**Identique à @whiskeysockets/baileys — aucun changement de code requis :**

```js
const {
  default: makeWASocket,
  useMultiFileAuthState,
  DisconnectReason,
  fetchLatestBaileysVersion,
  makeCacheableSignalKeyStore,
  Browsers,
  delay,
} = require('baileys');
```

---

## 🛡️ Gestion 405 / Anti-logout dans votre bot

Ajoutez `RECONNECT_CODES` dans votre handler `connection.update` :

```js
const { RECONNECT_CODES } = require('baileys');

sock.ev.on('connection.update', ({ connection, lastDisconnect }) => {
  if (connection === 'close') {
    const code = lastDisconnect?.error?.output?.statusCode;
    if (RECONNECT_CODES.has(code)) {
      // Reconnect au lieu de logout
      setTimeout(() => reconnect(), 5000);
    }
  }
});
```

---

> _NatsuTech's Project — DENTSU MD V7_ 🤖
