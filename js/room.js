/* =========================================================
   room.js – create / join / leave rooms, activity log, presence
   Room object saved at  cartshare:room:<CODE>
   {
     code, name, owner, createdAt, deliveryMin, budget,
     members: [username],
     items:   [{ productId, qtyBy: { username: qty }, addedBy, addedAt }],
     activity:[{ id, user, type, text, ts }]
   }
   ========================================================= */
const Room = (() => {
  const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";   // no 0/O/1/I to avoid confusion
  const MAX_ACTIVITY = 60;

  function makeCode() {
    let code;
    do {
      code = Array.from({ length: 6 }, () => CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]).join("");
    } while (Store.read(Store.KEYS.room(code)));
    return code;
  }

  const cleanCode = c => String(c || "").trim().toUpperCase().replace(/[^A-Z0-9]/g, "");

  function get(code) { return Store.read(Store.KEYS.room(cleanCode(code))); }

  function create(user, { name, deliveryMin, budget }) {
    const code = makeCode();
    const room = {
      code,
      name: String(name).trim().slice(0, 40),
      owner: user.username,
      createdAt: Date.now(),
      deliveryMin: Math.max(0, Number(deliveryMin) || 0),
      budget: Math.max(0, Number(budget) || 0),
      members: [user.username],
      items: [],
      activity: []
    };
    pushActivity(room, user.username, "create", `created the room “${room.name}”`);
    Store.write(Store.KEYS.room(code), room);
    return room;
  }

  function join(user, rawCode) {
    const code = cleanCode(rawCode);
    if (code.length !== 6) throw new Error("Room codes are 6 characters long.");
    const room = mutate(code, r => {
      if (!r.members.includes(user.username)) {
        r.members.push(user.username);
        pushActivity(r, user.username, "join", "joined the room");
      }
    });
    if (!room) throw new Error(`No room found with code ${code}.`);
    return room;
  }

  function leave(user, code) {
    mutate(code, r => pushActivity(r, user.username, "leave", "left the room"));
  }

  /** Apply a change to the freshest copy of a room and save it. */
  function mutate(code, fn) {
    let result = null;
    Store.update(Store.KEYS.room(cleanCode(code)), room => {
      if (!room) return undefined;
      fn(room);
      result = room;
      return room;
    });
    return result;
  }

  function pushActivity(room, user, type, text) {
    room.activity.unshift({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), user, type, text, ts: Date.now() });
    room.activity.length = Math.min(room.activity.length, MAX_ACTIVITY);
  }

  function roomsFor(username) {
    const out = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith("cartshare:room:")) {
        const r = Store.read(key);
        if (r && r.members.includes(username)) out.push(r);
      }
    }
    return out.sort((a, b) => (b.activity[0]?.ts || b.createdAt) - (a.activity[0]?.ts || a.createdAt));
  }

  // ---- Presence: each open tab pings every few seconds ----
  const ONLINE_WINDOW = 12000;
  function heartbeat(code, username) {
    Store.update(Store.KEYS.presence(code), p => { p[username] = Date.now(); return p; }, {});
  }
  function online(code) {
    const p = Store.read(Store.KEYS.presence(code), {});
    const now = Date.now();
    return Object.keys(p).filter(u => now - p[u] < ONLINE_WINDOW);
  }
  function goOffline(code, username) {
    Store.update(Store.KEYS.presence(code), p => { delete p[username]; return p; }, {});
  }

  function inviteLink(code) {
    const url = new URL(window.location.href);
    url.search = "?room=" + code;
    url.hash = "";
    return url.toString();
  }

  return { create, join, leave, get, mutate, pushActivity, roomsFor, heartbeat, online, goOffline, inviteLink, cleanCode };
})();
