/* =========================================================
   storage.js – thin wrapper around Web Storage + cross-tab sync
   ---------------------------------------------------------
   localStorage   → shared data (users, rooms, carts, activity).
                    Shared by every tab of the same origin.
   sessionStorage → "who am I in THIS tab" (current user & room).
                    Per tab, so two tabs can be two different users,
                    which is how we simulate a group on one computer.
   ========================================================= */
const Store = (() => {
  const PREFIX = "cartshare:";
  const KEYS = {
    users: PREFIX + "users",
    room: code => PREFIX + "room:" + code,
    presence: code => PREFIX + "presence:" + code,
    lastUser: PREFIX + "lastUser"
  };
  const SESSION = { user: PREFIX + "session:user", room: PREFIX + "session:room" };

  function read(key, fallback = null) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (err) {
      console.warn("CartShare: could not read", key, err);
      return fallback;
    }
  }

  function write(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      channel && channel.postMessage({ key });   // extra nudge for browsers that skip storage events
      return true;
    } catch (err) {
      console.error("CartShare: could not save", key, err);
      UI && UI.toast("Storage is full or blocked – changes may not be saved.", "danger");
      return false;
    }
  }

  /**
   * Read-modify-write helper. Always re-reads the latest value first,
   * so an update from another tab is never overwritten by stale data.
   */
  function update(key, fn, fallback = null) {
    const current = read(key, fallback);
    const next = fn(current);
    if (next !== undefined) write(key, next);
    return next;
  }

  // ---- Session (per tab) ----
  const session = {
    get user() { return sessionStorage.getItem(SESSION.user); },
    set user(v) { v ? sessionStorage.setItem(SESSION.user, v) : sessionStorage.removeItem(SESSION.user); },
    get room() { return sessionStorage.getItem(SESSION.room); },
    set room(v) { v ? sessionStorage.setItem(SESSION.room, v) : sessionStorage.removeItem(SESSION.room); }
  };

  // ---- Cross-tab sync ----
  const listeners = [];
  const channel = "BroadcastChannel" in window ? new BroadcastChannel("cartshare") : null;

  function onChange(fn) { listeners.push(fn); }
  function emit(key) { listeners.forEach(fn => fn(key)); }

  // Fires in every OTHER tab when localStorage changes.
  window.addEventListener("storage", e => { if (e.key && e.key.startsWith(PREFIX)) emit(e.key); });
  if (channel) channel.onmessage = e => e.data && e.data.key && emit(e.data.key);

  return { KEYS, read, write, update, session, onChange };
})();
