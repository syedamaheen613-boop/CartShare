# CartShare – Collaborative Shopping Cart

CartShare is a front-end web app that lets roommates, office teams or travel groups build **one shared shopping cart** together. Create a room, share its 6-letter code, and everyone in the room sees items being added and removed live, along with an activity log, a free-delivery tracker and a printable receipt that splits the bill.

> Internship Studio – Web Design project ("The CartShare Challenge")

**Live demo:** `https://syedamaheen613-boop.github.io/CartShare/` *(update after deploying)*

---

## Features

| Area | What it does |
|---|---|
| **Authentication** | Sign up / log in with HTML forms + JavaScript validation. Accounts are stored in `localStorage` (passwords are hashed). |
| **Rooms** | Create a room (name, free-delivery minimum, group budget) or join one with a 6-character code. Invite links (`?room=CODE`) auto-join after login. |
| **Product catalog** | 34 grocery products with real photos in 4 categories (fruits, vegetables, dairy, juices), with category filters, live search and sorting by name/price. |
| **Shared cart** | Add, remove and change quantities. Each line shows **who added it** (avatars). Adding something already in the cart triggers a **duplicate warning**. |
| **Real-time sync** | Every change is saved to `localStorage`; other tabs pick it up through the `storage` event (plus `BroadcastChannel`) and re-render instantly. |
| **Activity feed & toasts** | Live log of joins, adds, removals, clears and prints, with toast notifications for actions by other members. |
| **Presence** | Green dot on members who currently have the room open (heartbeat every 5 s). |
| **Delivery & budget tracking** | Progress bar toward the free-delivery minimum (a $4.99 fee is added until it's reached) and a budget meter that turns red when the group overspends. |
| **Invite sharing** | "Copy invite" uses the **Clipboard API** (with a fallback) to copy the code and link. |
| **Printable receipt** | Receipt modal with receipt number, line items, who added what, totals and a **per-person split**. `window.print()` + a dedicated `print.css` (`@media print`) print only the receipt. |
| **Responsive UI** | Bootstrap 5 grid, Flexbox and CSS Grid. On phones and tablets the cart becomes a slide-in panel with a cart badge in the header. |

## Tech stack

- **HTML5**: semantic structure, forms with built-in validation
- **CSS3**: custom properties, Flexbox, Grid, animations, print media rules
- **Bootstrap 5.3** + Bootstrap Icons (bundled locally in `assets/vendor`)
- **JavaScript (ES6+)**: modules written as IIFEs, DOM rendering, event delegation
- **Web Storage**: `localStorage` for shared data, `sessionStorage` for the per-tab login

No build step and no backend. It runs anywhere static files can be served.

## Folder structure

```
CartShare/
├── index.html              # Single-page app shell (auth, lobby, room views, modals)
├── README.md
├── css/
│   ├── fonts.css           # Self-hosted Rubik font
│   ├── style.css           # Main responsive styles
│   └── print.css           # @media print – receipt only
├── js/
│   ├── products.js         # Product catalog & categories
│   ├── storage.js          # localStorage/sessionStorage wrapper + cross-tab sync
│   ├── auth.js             # Register / login / logout
│   ├── room.js             # Create / join rooms, activity log, presence, invite links
│   ├── cart.js             # Cart operations, totals, delivery fee, per-person split
│   ├── ui.js               # Rendering helpers, toasts, receipt HTML
│   └── app.js              # Controller: events, routing, sync handling
└── assets/
    ├── img/logo.svg
    ├── img/products/       # Product photos (34 jpg)
    ├── fonts/              # woff2 font files
    └── vendor/             # Bootstrap 5 + Bootstrap Icons
```

## Running locally

**Option 1: just open it.** Double-click `index.html`. Everything, including cross-tab sync, works from `file://` in Chrome/Edge.

**Option 2: local server (recommended).**
```bash
# Python
python -m http.server 5500
# or Node
npx serve .
```
Then open `http://localhost:5500`. In VS Code you can also right-click `index.html` → **Open with Live Server**.

## Simulating multiple users

The logged-in user is kept in `sessionStorage`, which is separate for each tab, while the cart lives in `localStorage`, which all tabs share. That means:

1. **Tab 1:** sign up as *Maheen* → create a room → copy the invite.
2. **Tab 2:** open the same URL (or paste the invite link) → sign up as *Zuha* → join with the code.
3. Add items in either tab and watch the cart, activity feed, toasts and delivery bar update in the other tab immediately.

> Because the data lives in the browser, users have to be in the **same browser on the same device** (different tabs or windows). Syncing across devices needs a backend; see *Future enhancements*.

## Deployment

**GitHub Pages**
1. Push this folder to a public GitHub repository (with `index.html` at the root).
2. Go to **Settings → Pages → Build and deployment → Deploy from a branch → `main` / root**.
3. The site will be live at `https://<username>.github.io/<repo>/`.

**Netlify / Vercel:** drag-and-drop the folder (Netlify Drop), or import the repo with no build command and output directory `/`.

Submission name format: `BatchID_FullName_CartShare`

## Future enhancements

- **Backend integration:** Node.js + Express + MongoDB for real accounts and stored rooms
- **Real-time sync across devices:** Firebase Realtime Database or WebSockets (Socket.IO)
- **Checkout:** payment gateway, order history and per-person payment requests

## Credits

Product photos come from the [Grocery Store Dataset](https://github.com/marcusklasson/GroceryStoreDataset) by Marcus Klasson (MIT License, see `assets/img/products/LICENSE.txt`).

## Notes

This is a front-end prototype. Hashing passwords in the browser is **not** real security; production apps must authenticate on a server.
