/* =========================================================
   auth.js – LocalStorage-based registration & login
   NOTE: This is a front-end prototype. Passwords are hashed
   before saving, but real apps must authenticate on a server.
   ========================================================= */
const Auth = (() => {

  /** Small, dependency-free string hash (FNV-1a, 32-bit) – demo only. */
  function hash(str) {
    let h = 0x811c9dc5;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 0x01000193);
    }
    return (h >>> 0).toString(16).padStart(8, "0");
  }

  const normalise = u => String(u || "").trim().toLowerCase();

  function getUsers() { return Store.read(Store.KEYS.users, {}); }

  function getUser(username) { return getUsers()[normalise(username)] || null; }

  function register(name, username, password) {
    const id = normalise(username);
    if (!/^[a-z0-9_]{3,16}$/.test(id)) throw new Error("Username must be 3–16 letters, numbers or underscores.");
    if (String(password).length < 4) throw new Error("Password must be at least 4 characters.");
    if (!String(name).trim()) throw new Error("Please enter a display name.");

    let created = false;
    Store.update(Store.KEYS.users, users => {
      if (users[id]) return undefined;            // taken – don't write
      users[id] = {
        username: id,
        name: String(name).trim().slice(0, 24),
        pass: hash(id + ":" + password),
        color: pickColor(id),
        createdAt: Date.now()
      };
      created = true;
      return users;
    }, {});
    if (!created) throw new Error("That username is already taken.");
    return login(id, password);
  }

  function login(username, password) {
    const user = getUser(username);
    if (!user || user.pass !== hash(user.username + ":" + password)) {
      throw new Error("Incorrect username or password.");
    }
    Store.session.user = user.username;
    localStorage.setItem(Store.KEYS.lastUser, user.username);
    return user;
  }

  function logout() {
    Store.session.user = null;
    Store.session.room = null;
  }

  function current() {
    const id = Store.session.user;
    return id ? getUser(id) : null;
  }

  const PALETTE = ["#4f46e5", "#0ea5e9", "#14b8a6", "#f59e0b", "#ec4899", "#8b5cf6", "#ef4444", "#22c55e"];
  function pickColor(id) {
    let n = 0;
    for (const c of id) n = (n + c.charCodeAt(0)) % PALETTE.length;
    return PALETTE[n];
  }

  return { register, login, logout, current, getUser };
})();
