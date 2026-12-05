import { birthPool, player } from "../game/simulation.js";
import { citiesFor } from "../data/cities.js";
import { COUNTRIES } from "../data/countries.js";

const percentFormat = new Intl.NumberFormat("ru-RU", {
  maximumSignificantDigits: 3,
});
export const chanceText = (fraction) =>
  percentFormat.format(fraction * 100) + "%";
export const ruleText = (rule) =>
  rule === "population" ? "По численности населения" : "По числу рождений";
function reelRows(s, pool) {
  const chosen = pool.find((e) => e.country.code === player(s).birthplace);
  if (player(s).birthDraw.manual) return [chosen];
  const rows = [];
  for (let i = 0; i < 14; i++) {
    const candidates = pool.filter(
      (e) =>
        e.country.code !== rows.at(-1)?.country.code &&
        (i !== 13 || e.country.code !== chosen.country.code),
    );
    let draw = Math.random() * candidates.reduce((sum, e) => sum + e.weight, 0);
    rows.push(
      candidates.find((e) => (draw -= e.weight) < 0) ??
        candidates.at(-1) ??
        chosen,
    );
  }
  return [...rows, chosen];
}
let cityPixels;
function mapDots() {
  if (cityPixels) return cityPixels;
  cityPixels = new Uint8Array(180 * 90);
  for (const c of COUNTRIES)
    for (const city of citiesFor(c.code)) {
      const x = Math.min(179, Math.max(0, Math.floor((city.lon + 180) / 2))),
        y = Math.min(89, Math.max(0, Math.floor((90 - city.lat) / 2)));
      cityPixels[y * 180 + x] =
        city.population > 5e5 ? 2 : Math.max(cityPixels[y * 180 + x], 1);
    }
  return cityPixels;
}
export function paintGlobe(canvas, longitude, latitude, lock) {
  const ctx = canvas.getContext("2d"),
    map = mapDots(),
    rad = Math.PI / 180,
    tilt = latitude * rad;
  const ct = Math.cos(tilt),
    st = Math.sin(tilt),
    radius = 30;
  ctx.clearRect(0, 0, 68, 68);
  for (let y = -radius; y <= radius; y++)
    for (let x = -radius; x <= radius; x++) {
      const nx = x / radius,
        ny = -y / radius,
        z2 = 1 - nx * nx - ny * ny;
      if (z2 < 0) continue;
      const z = Math.sqrt(z2),
        lat = Math.asin(ny * ct + z * st) / rad,
        lon =
          ((Math.atan2(nx, z * ct - ny * st) / rad + longitude + 540) % 360) -
          180;
      const dot =
        map[
          Math.min(89, Math.floor((90 - lat) / 2)) * 180 +
            Math.min(179, Math.floor((lon + 180) / 2))
        ];
      const light = z * 0.75 - nx * 0.25 + ny * 0.2,
        grid =
          Math.abs(((lon + 180) % 30) - 15) > 14.2 ||
          Math.abs(((lat + 90) % 30) - 15) > 14.25;
      ctx.fillStyle =
        dot === 2
          ? "#ffdd8a"
          : dot
            ? light > 0.45
              ? "#b2d899"
              : "#77a998"
            : grid
              ? "#4c8497"
              : light > 0.65
                ? "#396e86"
                : light > 0.32
                  ? "#30586e"
                  : "#253e55";
      ctx.fillRect(34 + x, 33 + y, 1, 1);
    }
  if (lock) {
    ctx.fillStyle = "#243449";
    ctx.fillRect(31, 30, 7, 7);
    ctx.fillStyle = "#ffe7a9";
    ctx.fillRect(33, 30, 3, 7);
    ctx.fillRect(31, 32, 7, 3);
  }
}
// Returns a cleanup for early skip, Escape, or switching dialogs.
export function showCountryReel(s, modal, done) {
  const draw = player(s).birthDraw,
    pool = birthPool(s.era, s.world, draw.rule),
    rows = reelRows(s, pool);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches,
    manual = draw.manual;
  const duration = reduced ? 0 : manual ? 850 : 3200,
    last = rows.at(-1);
  modal(
    manual ? "Страна рождения" : "Где вы родитесь?",
    `<div class="reveal-stage"><div class="reveal-stars" aria-hidden="true"></div><canvas width="68" height="68" class="reveal-globe" aria-hidden="true"></canvas><div class="reveal-mode">${manual ? "Страна выбрана вручную" : ruleText(draw.rule)}</div><div class="reel-window" aria-hidden="true"><div class="reel-tape">${rows.map((e) => `<div class="reel-country"><span>${e.country.iso2}</span><strong>${e.country.name}</strong><b>${chanceText(manual ? 1 : e.chance)}</b></div>`).join("")}</div></div><p>${manual ? "Вероятность при заданной стране" : "Вероятность рождения в стране"}</p></div><button class="outline reel-skip" data-do="finishReel">Показать результат</button>`,
  );
  const stage = document.querySelector(".reveal-stage"),
    tape = stage.querySelector(".reel-tape"),
    canvas = stage.querySelector("canvas");
  const height = stage
    .querySelector(".reel-country")
    .getBoundingClientRect().height;
  const total = (rows.length - 1) * height,
    lat = s.city?.lat ?? 0,
    lon = s.city?.lon ?? 0;
  let frame = 0,
    timer = 0,
    lastPaint = -1;
  const start = performance.now();
  function paint(now) {
    const t = duration ? Math.min(1, (now - start) / duration) : 1,
      ease = 1 - Math.pow(1 - t, 2.1);
    tape.style.transform = "translateY(" + -ease * total + "px)";
    if (now - lastPaint > 60 || t === 1) {
      paintGlobe(
        canvas,
        lon - (manual ? 25 : 430) * (1 - ease),
        lat * ease,
        t === 1,
      );
      lastPaint = now;
    }
    if (t < 1) {
      frame = requestAnimationFrame(paint);
      return;
    }
    stage.classList.add("settled");
    stage.setAttribute(
      "aria-label",
      last.country.name + " · " + chanceText(manual ? 1 : draw.chance),
    );
    timer = setTimeout(done, reduced ? 100 : manual ? 220 : 650);
  }
  paint(start);
  return () => {
    cancelAnimationFrame(frame);
    clearTimeout(timer);
  };
}
