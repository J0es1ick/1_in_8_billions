const base = new URL("./", self.location.href);
const PREFIX = "vetvi-offline-" + base.pathname + ":";
const VERSION = "20261213-r19";
const CACHE = PREFIX + VERSION;
const assets = [
  "./data/world-facts.js",
  "./ui/world-note.js",
  "./game/close-circle.js",
  "./game/life-settings.js",
  "./art/places.js",
  "./game/pastimes.js",
  "./game/leadership.js",
  "./art/occasions.js",
  "./game/real-estate.js",
  "./game/shopping.js",
  "./ui/interface.css",
  "./game/calendar.js",
  "./game/education.js",
  "./game/moments.js",
  "./",
  "./index.html",
  "./art/leaf.svg",
  "./art/scene.js",
  "./art/valley.js",
  "./art/people.js",
  "./ui/moving.js",
  "./game/relocation.js",
  "./ui/management.css",
  "./ui/life.css",
  "./ui/life-view.js",
  "./ui/dialogs.js",
  "./ui/sheets.css",
  "./game/shared-wallet.js",
  "./game/year-events.js",
  "./ui/management.js",
  "./game/business.js",
  "./game/business-events.js",
  "./game/living.js",
  "./game/employment.js",
  "./game/relationships.js",
  "./data/professions.js",
  "./data/currencies.js",
  "./data/wealth.js",
  "./data/income-distribution.js",
  "./data/cities.js",
  "./data/city-rows.js",
  "./data/countries.js",
  "./data/conflict.js",
  "./data/biography.js",
  "./data/stories.js",
  "./data/social.js",
  "./game/lifeline.js",
  "./game/directions.js",
  "./game/birthplace.js",
  "./game/household.js",
  "./game/preview.js",
  "./game/crossroads.js",
  "./game/turning-points.js",
  "./game/people.js",
  "./game/simulation.js",
  "./game/world-data.js",
  "./ui/app.js",
  "./ui/budget.css",
  "./ui/character.js",
  "./ui/birth-reveal.js",
  "./ui/origins.css",
  "./ui/birth.css",
  "./ui/property.js",
  "./ui/money.js",
  "./ui/archive.js",
  "./ui/chronicles.js",
  "./ui/keepsakes.js",
  "./ui/icons.js",
  "./ui/memorial.js",
  "./ui/style.css",
  "./ui/world.css",
  "./ui/title.js",
];
self.addEventListener("install", (e) =>
  e.waitUntil(
    caches
      .open(CACHE)
      .then((c) => c.addAll(assets))
      .then(() => self.skipWaiting()),
  ),
);
self.addEventListener("activate", (e) =>
  e.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith(PREFIX) && k !== CACHE)
            .map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  ),
);
const known = new Set(assets.map((file) => new URL(file, base).href));
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  const url = new URL(e.request.url);
  if (url.origin !== base.origin) return;
  url.search = "";
  url.hash = "";
  if (!known.has(url.href)) return;
  e.respondWith(
    (async () => {
      const cache = await caches.open(CACHE);
      try {
        const response = await fetch(e.request);
        if (response.ok) await cache.put(url.href, response.clone());
        return response;
      } catch {
        const stored = await cache.match(url.href);
        return stored ?? Response.error();
      }
    })(),
  );
});
