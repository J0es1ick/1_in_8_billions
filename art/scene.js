import { paintPlace } from "./places.js";
import { paintOccasion, SCENE_NAMES } from "./occasions.js";
import { paintCast, drawPortrait } from "./people.js";

export { drawPortrait };
const round = Math.round;
const mod = (x, m) => ((x % m) + m) % m;
const clip = (n, min, max) => Math.max(min, Math.min(max, n));
const TILE = 528;
const phaseByView = { title: 0, life: 0 };

const colors = {
  title: {
    sky: ["#91bdeb", "#a4cbee", "#b9d9f0", "#d3e6ed"],
    ridge: "#b8cde0",
    face: "#a9c2d9",
    hill: "#91b5c5",
    near: "#83ada9",
    tree: "#6a9290",
    grass: "#9fc87e",
    light: "#bedb8e",
    earth: "#ab8872",
    soil: "#997862",
  },
  mountain: {
    sky: ["#96c3df", "#b1d6e8", "#c7e2e9", "#e0ebdf"],
    ridge: "#a9bfd3",
    face: "#94acc4",
    hill: "#809fa8",
    near: "#82aa9d",
    tree: "#668d83",
    grass: "#a1c58b",
    light: "#bdd696",
    earth: "#aa866e",
    soil: "#96785f",
  },
  urban: {
    sky: ["#9fc9e3", "#b2d7e5", "#c8e1e4", "#e4e9dc"],
    ridge: "#bfced8",
    face: "#b2c5d0",
    hill: "#a7bdc5",
    near: "#94b1ac",
    tree: "#7fa496",
    grass: "#aebdb0",
    light: "#d6ddc9",
    earth: "#8b9697",
    soil: "#77858a",
  },
  coast: {
    sky: ["#9ccfe7", "#b8e0eb", "#cde8ed", "#e0eee8"],
    ridge: "#c2d9dc",
    face: "#b8ced4",
    hill: "#a5c9cb",
    near: "#80b7bf",
    tree: "#83a89a",
    grass: "#bbd291",
    light: "#d6e1a5",
    earth: "#c9af88",
    soil: "#b99776",
  },
  island: {
    sky: ["#93cde4", "#a9dfe6", "#c1e8e6", "#e3efd9"],
    ridge: "#b8d3ce",
    face: "#a9cdc7",
    hill: "#92bfb7",
    near: "#6bb8bc",
    tree: "#77a38c",
    grass: "#c1d78c",
    light: "#dce6a1",
    earth: "#d7bb89",
    soil: "#c6a477",
  },
  desert: {
    sky: ["#a7c8df", "#bdd8e3", "#d5e1df", "#efe5d2"],
    ridge: "#d8c9bb",
    face: "#cdbbae",
    hill: "#cab18f",
    near: "#d2aa82",
    tree: "#90a58b",
    grass: "#dfc588",
    light: "#ebd59e",
    earth: "#c49a76",
    soil: "#af866a",
  },
  plains: {
    sky: ["#9dcced", "#b4deed", "#cde8e8", "#e2ead5"],
    ridge: "#bfd8cf",
    face: "#b4cec6",
    hill: "#a1c2b1",
    near: "#94b694",
    tree: "#7a9d80",
    grass: "#a7c982",
    light: "#c2dc94",
    earth: "#b49172",
    soil: "#a27c62",
  },
  tropical: {
    sky: ["#a1cfe1", "#b8dde4", "#cce8e5", "#e2ebd6"],
    ridge: "#b3d2c6",
    face: "#a4c6bc",
    hill: "#87b2a4",
    near: "#74a491",
    tree: "#5f8d7e",
    grass: "#a7c980",
    light: "#c4dc91",
    earth: "#ab896d",
    soil: "#977861",
  },
};

function ctxTile(width, height) {
  const c = document.createElement("canvas");
  c.width = width;
  c.height = height;
  const ctx = c.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  return { c, ctx };
}
function rect(ctx, x, y, w, h, color) {
  if (w <= 0 || h <= 0) return;
  ctx.fillStyle = color;
  ctx.fillRect(round(x), round(y), round(w), round(h));
}
function random(seed) {
  let n = seed >>> 0;
  return () => {
    n = (Math.imul(n, 1664525) + 1013904223) >>> 0;
    return n / 0x100000000;
  };
}
function stepped(ctx, x, y, w, h, c) {
  rect(ctx, x + 2, y, w - 4, h, c);
  rect(ctx, x, y + 2, w, h - 4, c);
  rect(ctx, x + 1, y + 1, w - 2, h - 2, c);
}
function cloud(ctx, x, y, kind = 0, s = 1) {
  const fill = "#f6f5e7",
    shade = "#dce7e6";
  const r = (i, j, w, h, c) => rect(ctx, x + i * s, y + j * s, w * s, h * s, c);
  if (kind === 0) {
    r(0, 7, 34, 3, shade);
    r(4, 5, 29, 4, fill);
    r(9, 2, 12, 5, fill);
    r(12, 0, 6, 4, fill);
    r(19, 4, 8, 3, fill);
    r(2, 7, 35, 2, fill);
    r(8, 10, 21, 1, shade);
  } else if (kind === 1) {
    r(1, 8, 45, 2, shade);
    r(8, 5, 32, 4, fill);
    r(13, 2, 12, 6, fill);
    r(16, 0, 6, 4, fill);
    r(26, 3, 8, 5, fill);
    r(29, 2, 3, 4, fill);
    r(4, 7, 39, 2, fill);
    r(0, 9, 47, 1, shade);
  } else {
    r(0, 4, 26, 2, shade);
    r(4, 2, 19, 3, fill);
    r(8, 0, 7, 3, fill);
    r(1, 4, 26, 1, fill);
  }
}
function pine(ctx, x, y, h, c, c2) {
  const u = Math.max(1, round(h / 12));
  rect(ctx, x - u, y - u * 2, u * 2, u * 2, c);
  for (const [dx, dy, w, b] of [
    [0, 0, 1, 3],
    [-1, 2, 3, 3],
    [-2, 4, 5, 2],
    [-1, 6, 3, 2],
    [-3, 7, 7, 2],
    [-4, 9, 9, 2],
  ]) {
    rect(ctx, x + dx * u, y - (12 - dy) * u, w * u, b * u, c);
  }
  if (c2) {
    rect(ctx, x - 2 * u, y - 8 * u, 2 * u, u, c2);
    rect(ctx, x - 3 * u, y - 5 * u, 3 * u, u, c2);
  }
}
function broadTree(ctx, x, y, h, c1 = "#779e86", c2 = "#93b499") {
  const u = clip(round(h / 16), 1, 3);
  rect(ctx, x - u, y - 6 * u, 2 * u, 6 * u, "#948a71");
  stepped(ctx, x - 6 * u, y - 13 * u, 12 * u, 9 * u, c1);
  stepped(ctx, x - 4 * u, y - 16 * u, 8 * u, 8 * u, c1);
  rect(ctx, x - 4 * u, y - 14 * u, 5 * u, 3 * u, c2);
  rect(ctx, x - 6 * u, y - 11 * u, 4 * u, 3 * u, c2);
}
function palm(ctx, x, y, h, green = "#689887", light = "#88b19a") {
  const u = clip(round(h / 19), 1, 2);
  rect(ctx, x, y - 9 * u, 2 * u, 9 * u, "#ab8b67");
  rect(ctx, x + u, y - 15 * u, 2 * u, 7 * u, "#ab8b67");
  rect(ctx, x + 2 * u, y - 18 * u, 2 * u, 5 * u, "#ab8b67");
  for (const [dx, dy, w, b, c] of [
    [-5, -20, 7, 2, light],
    [-8, -18, 6, 2, light],
    [-9, -16, 3, 2, green],
    [-5, -17, 7, 2, green],
    [-7, -15, 3, 3, green],
    [2, -20, 6, 2, light],
    [8, -18, 3, 2, light],
    [10, -16, 2, 2, green],
    [3, -17, 5, 2, green],
    [6, -15, 4, 2, green],
    [9, -13, 2, 3, green],
    [2, -22, 2, 4, green],
  ]) {
    rect(ctx, x + dx * u, y + dy * u, w * u, b * u, c);
  }
}
function cottage(ctx, x, y, u = 1, warm = false, modern = false) {
  const r = (a, b, w, h, c) => rect(ctx, x + a * u, y + b * u, w * u, h * u, c);
  const wall = warm ? "#ddbc91" : "#e7d7b2",
    side = warm ? "#cba57d" : "#cbbf9e";
  const roof = modern ? "#749d9c" : warm ? "#c08b6d" : "#b18b7c";
  r(1, -11, 17, 11, wall);
  r(14, -11, 4, 11, side);
  r(12, -18, 2, 6, "#bba389");
  if (modern) {
    r(-1, -13, 20, 3, roof);
    r(2, -16, 9, 3, roof);
    r(4, -16, 6, 2, "#9db9b3");
  } else {
    for (let i = 0; i < 5; i++) r(4 - i, -15 + i, 10 + i * 2, 1, roof);
    r(-1, -10, 20, 1, "#a38b79");
  }
  r(3, -8, 4, 4, "#8fa9aa");
  r(10, -6, 3, 6, "#a58c79");
  r(4, -8, 1, 3, "#b8c6b8");
}
function urbanBlock(ctx, x, y, w, h, era, index, near) {
  const wall = ["#bac7be", "#cbbfac", "#afc2c6", "#c3c3b9"][index % 4],
    side = ["#a6b7b1", "#b7ab9e", "#a0b4b9", "#adb5ac"][index % 4];
  rect(ctx, x, y - h, w, h, wall);
  rect(ctx, x + w - 4, y - h, 4, h, side);
  rect(ctx, x - 1, y - h, w + 2, 2, side);
  if (era === "past") {
    rect(ctx, x + 3, y - h - 3, w - 6, 3, wall);
    rect(ctx, x + w - 6, y - h - 5, 2, 3, side);
  }
  if (era === "future") {
    rect(ctx, x + w * 0.25, y - h - 4, w * 0.52, 4, wall);
    rect(ctx, x + w * 0.5, y - h - 10, 1, 6, side);
  }
  for (let yy = y - h + 4; yy < y - 3; yy += 5)
    for (let xx = x + 3; xx < x + w - 3; xx += 4)
      rect(ctx, xx, yy, 2, 2, near ? "#91aaa8" : "#a5b8bb");
  if (near) {
    rect(ctx, x + 3, y - 5, w - 7, 2, index % 2 ? "#af9582" : "#96ada6");
    rect(ctx, x + w / 2, y - 4, 3, 4, side);
  }
}
function desertHouse(ctx, x, y, size = 1) {
  const r = (a, b, w, h, c) =>
    rect(ctx, x + a * size, y + b * size, w * size, h * size, c);
  r(0, -11, 15, 11, "#d8b88f");
  r(-1, -12, 17, 2, "#c6a67e");
  r(10, -11, 5, 11, "#cbae86");
  r(12, -8, 13, 8, "#e2c69c");
  r(11, -9, 15, 2, "#c7aa83");
  r(6, -5, 3, 5, "#aa987d");
  r(2, -9, 3, 3, "#96a59a");
  r(19, -6, 3, 3, "#a7ac96");
}
function cactus(ctx, x, y) {
  rect(ctx, x, y - 11, 2, 11, "#93a18b");
  rect(ctx, x - 3, y - 7, 4, 2, "#93a18b");
  rect(ctx, x - 3, y - 9, 1, 2, "#93a18b");
  rect(ctx, x + 1, y - 5, 4, 2, "#93a18b");
  rect(ctx, x + 4, y - 9, 1, 5, "#93a18b");
}

// Continuous tiled ridges are rendered once. Adjacent tiles meet at equal elevations.
const profiles = [
  [
    [0, 0.73],
    [0.05, 0.66],
    [0.1, 0.64],
    [0.155, 0.47],
    [0.2, 0.59],
    [0.24, 0.55],
    [0.3, 0.66],
    [0.37, 0.59],
    [0.44, 0.68],
    [0.53, 0.69],
    [0.64, 0.57],
    [0.69, 0.62],
    [0.78, 0.49],
    [0.86, 0.61],
    [0.91, 0.56],
    [1, 0.73],
  ],
  [
    [0, 0.72],
    [0.07, 0.65],
    [0.12, 0.68],
    [0.2, 0.63],
    [0.3, 0.73],
    [0.41, 0.69],
    [0.5, 0.68],
    [0.62, 0.72],
    [0.68, 0.65],
    [0.74, 0.69],
    [0.82, 0.64],
    [0.9, 0.69],
    [1, 0.72],
  ],
  [
    [0, 0.77],
    [0.1, 0.75],
    [0.21, 0.78],
    [0.33, 0.74],
    [0.44, 0.77],
    [0.56, 0.75],
    [0.69, 0.78],
    [0.78, 0.73],
    [0.9, 0.76],
    [1, 0.77],
  ],
];
function sample(points, frac) {
  let n = 1;
  while (n < points.length - 1 && points[n][0] < frac) n++;
  const a = points[n - 1],
    b = points[n];
  return [a[1] + ((b[1] - a[1]) * (frac - a[0])) / (b[0] - a[0]), b[1] > a[1]];
}

function paintRidge(ctx, h, terrain, layer, p) {
  const curve = profiles[layer],
    title = terrain === "title",
    peak = terrain === "mountain" || title;
  const valley = ["coast", "island", "plains", "urban"].includes(terrain);
  const desert = terrain === "desert";
  for (let x = 0; x < TILE; x += 2) {
    const [alt, down] = sample(curve, x / TILE);
    let frac = alt;
    if (valley) frac = 0.75 + (alt - 0.72) * 0.55;
    if (terrain === "tropical") frac = 0.73 + (alt - 0.72) * 0.78;
    if (desert && layer === 0)
      frac = 0.75 - Math.min(0.13, Math.max(0, 0.74 - alt) * 1.05);
    const y = round((frac * h) / 2) * 2,
      color = [p.ridge, p.hill, p.near][layer];
    rect(ctx, x, y, 2, h - y, color);
    if (peak && layer === 0 && down) {
      const depth = Math.max(0, (0.69 - frac) * h * 0.37);
      if (depth > 1) rect(ctx, x, y, 2, depth, p.face);
    }
  }
}

function nightSky(w, h) {
  const out = ctxTile(w, h);
  const ctx = out.ctx;
  const colors = ["#171e42", "#22294f", "#30355a", "#43445f", "#58556a"];
  for (let i = 0; i < colors.length; i++) {
    const y = Math.floor((i * h * 0.7) / colors.length);
    rect(ctx, 0, y, w, h - y, colors[i]);
  }
  const rng = random(73 + w + h);
  for (let i = 0; i < Math.max(16, (w * h) / 360); i++) {
    const x = Math.floor(rng() * w),
      y = Math.floor(rng() * h * 0.54);
    rect(ctx, x, y, i % 8 === 0 ? 2 : 1, 1, i % 3 ? "#aeb2c8" : "#e8dcbf");
    if (i % 15 === 0) rect(ctx, x, y - 1, 1, 3, "#ded8ca");
  }
  const x = Math.round(w * 0.79),
    y = Math.round(h * 0.15),
    u = Math.max(1, Math.round(h / 90));
  rect(ctx, x + u, y, 4 * u, 7 * u, "#eddcb4");
  rect(ctx, x, y + u, 6 * u, 5 * u, "#eddcb4");
  rect(ctx, x + 3 * u, y, 2 * u, 4 * u, "#22294f");
  rect(ctx, x + 4 * u, y, 2 * u, 3 * u, "#22294f");
  return out.c;
}
// Recolor each cached scenery layer once. Transparent pixels keep the parallax layers independent.
function shadeAtNight(canvas) {
  const ctx = canvas.getContext("2d");
  const frame = ctx.getImageData(0, 0, canvas.width, canvas.height),
    p = frame.data;
  const windows = new Set([
    0x91aaa8, 0xa5b8bb, 0x8fa9aa, 0xb8c6b8, 0x96a59a, 0xa7ac96,
  ]);
  for (let i = 0; i < p.length; i += 4) {
    if (!p[i + 3]) continue;
    const rgb = (p[i] << 16) | (p[i + 1] << 8) | p[i + 2];
    if (windows.has(rgb)) {
      p[i] = 229;
      p[i + 1] = 195;
      p[i + 2] = 126;
    } else {
      p[i] = p[i] * 0.4 + 8;
      p[i + 1] = p[i + 1] * 0.42 + 10;
      p[i + 2] = p[i + 2] * 0.48 + 19;
    }
  }
  ctx.putImageData(frame, 0, 0);
}
function skyLayer(w, h, p, terrain) {
  const out = ctxTile(w, h),
    ctx = out.ctx;
  const sky = p.sky;
  // A small series of flat, barely perceptible blue bands preserves the limited palette.
  rect(ctx, 0, 0, w, h, sky[0]);
  const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const levels = 24;
  for (let i = 0; i < levels; i++) {
    const pos = (i / (levels - 1)) * 3,
      j = Math.min(2, Math.floor(pos)),
      mix = pos - j;
    const a = rgb(sky[j]),
      b = rgb(sky[j + 1]);
    const c =
      "rgb(" + a.map((v, k) => round(v + (b[k] - v) * mix)).join(",") + ")";
    const top = round((h * 0.77 * i) / levels);
    rect(ctx, 0, top, w, Math.ceil((h * 0.77) / levels) + 1, c);
  }
  const sunX = round(w * (terrain === "title" ? 0.83 : 0.75)),
    sunY = round(h * (terrain === "title" ? 0.225 : 0.17));
  const u = clip(round(Math.min(w, h) / 65), 1, 4);
  const r = (x, y, ww, hh, c) =>
    rect(ctx, sunX + x * u, sunY + y * u, ww * u, hh * u, c);
  r(-3, -5, 6, 10, "#f9edca");
  r(-5, -3, 10, 6, "#f9edca");
  r(-4, -4, 8, 8, "#f9edca");
  return out.c;
}
function buildTile(h, terrain, era, which, p, housing, settlement, standard) {
  const metro = settlement === "metro";
  const { c, ctx } = ctxTile(TILE, h),
    rng = random(831 + terrain.charCodeAt(0) + which.length * 3),
    ground = round(h * 0.835);
  const wide = (x, y, f) => {
    for (const xx of [x, x - TILE, x + TILE])
      if (xx > -90 && xx < TILE + 90) f(xx, y);
  };
  if (which === "clouds") {
    const title = terrain === "title";
    const pattern = [
      [25, 0.12, 0, 1.2],
      [113, 0.047, 2, 0.69],
      [194, 0.2, 1, 1.15],
      [314, 0.091, 2, 1],
      [395, 0.32, 0, 0.82],
      [473, 0.13, 1, 1.05],
      [81, 0.37, 2, 0.7],
    ];
    for (const [x, a, k, s] of pattern)
      wide(x, round(a * h), (xx, y) =>
        cloud(ctx, xx, y, k, clip(h / (title ? 195 : 115), 0.6, 1.7) * s),
      );
  } else if (which === "far") {
    paintRidge(ctx, h, terrain, 0, p);
    if (terrain === "urban")
      for (let x = 1, i = 0; x < TILE; x += 13, i++) {
        const ww = 9 + round(rng() * 11),
          hh =
            h *
            (metro
              ? (era === "past" ? 0.2 : 0.32) + rng() * 0.28
              : 0.1 + rng() * 0.14);
        wide(x, round(h * 0.71), (xx, y) =>
          urbanBlock(ctx, xx, y, ww, hh, era, i, false),
        );
      }
  } else if (which === "middle") {
    paintRidge(ctx, h, terrain, 1, p);
    if (metro) {
      for (let x = -4, i = 0; x < TILE; x += 23, i++) {
        const height = h * (0.21 + rng() * 0.32),
          width = 17 + round(rng() * 10);
        wide(x, h * 0.77, (xx, y) =>
          urbanBlock(ctx, xx, y, width, height, era, i, true),
        );
      }
    }
    if (terrain === "tropical" || terrain === "island")
      for (let x = 4; x < TILE; x += 7 + round(rng() * 8))
        wide(x, h * 0.72 + rng() * 5, (xx, y) =>
          broadTree(ctx, xx, y, 5 + rng() * 4, p.hill, p.hill),
        );
    if (terrain === "mountain" || terrain === "title")
      for (let x = 2; x < TILE; x += 7 + round(rng() * 13))
        wide(x, h * (0.72 + rng() * 0.036), (xx, y) =>
          pine(ctx, xx, y, 5 + rng() * 4, p.hill),
        );
  } else if (which === "near") {
    paintRidge(ctx, h, terrain, 2, p);
    if (terrain === "title" || terrain === "mountain") {
      const pineClusters = [
        [8, 5],
        [62, 2],
        [129, 3],
        [215, 2],
        [316, 4],
        [402, 3],
        [497, 3],
      ];
      for (const [x, count] of pineClusters)
        for (let i = 0; i < count; i++) {
          const a = x + 7 * i,
            height = 9 + rng() * 9;
          wide(a, h * 0.79, (xx, y) =>
            pine(ctx, xx, y, height, p.tree, i % 3 ? null : p.near),
          );
        }
      if (terrain === "mountain") {
        [60, 189, 330, 450].forEach((x) =>
          cottage(ctx, x, h * 0.805, 0.72, false, era === "future"),
        );
      }
      if (terrain === "title") {
        // The far bank stays small and quiet behind the walking figures.
        for (let x = 0; x < TILE; x += 3) {
          const arch = Math.sin((x * Math.PI * 4) / TILE);
          const yy = round(h * (0.805 + arch * 0.008));
          rect(ctx, x, yy, 3, 2, "#93b7a0");
          rect(ctx, x, yy + 2, 3, 3, "#a0bb9b");
        }
        for (const [x, n] of [
          [5, 3],
          [224, 2],
          [461, 3],
        ]) {
          for (let i = 0; i < n; i++)
            pine(
              ctx,
              x + i * 5,
              h * 0.829,
              12 + (i === 1 ? 3 : 0),
              "#6a9588",
              "#82a89a",
            );
        }
      }
    } else if (terrain === "urban") {
      for (let x = 4, i = 0; x < TILE; x += 29, i++) {
        const hh = metro ? h * (0.19 + rng() * 0.18) : 10 + rng() * 11;
        wide(x, h * 0.803, (xx, y) =>
          urbanBlock(ctx, xx, y, 14 + round(rng() * 8), hh, era, i, true),
        );
      }
      for (const x of [23, 92, 152, 239, 331, 414, 492])
        wide(x, h * 0.813, (xx, y) => broadTree(ctx, xx, y, 12));
    } else if (terrain === "desert") {
      for (const x of [16, 72, 194, 216, 321, 470])
        wide(x, h * 0.798, (xx, y) => desertHouse(ctx, xx, y, 0.8));
      for (const x of [49, 68, 137, 256, 338, 422, 501])
        wide(x, h * 0.8, (xx, y) =>
          x % 2 ? palm(ctx, xx, y, 16) : cactus(ctx, xx, y),
        );
    } else if (terrain === "island" || terrain === "coast") {
      rect(ctx, 0, h * 0.752, TILE, h * 0.08, p.near);
      for (let i = 0; i < 60; i++)
        rect(
          ctx,
          rng() * TILE,
          h * (0.76 + rng() * 0.06),
          3 + rng() * 7,
          1,
          "#b1d5cc",
        );
      for (const x of [18, 88, 205, 339, 446]) {
        const y = round(h * 0.771);
        rect(ctx, x, y, 9, 1, "#8a9b93");
        rect(ctx, x + 3, y - 5, 1, 5, "#aabbac");
        for (let a = 0; a < 4; a++)
          rect(ctx, x + 4, y - 4 + a, a + 1, 1, "#f3ecd9");
      }
      if (terrain === "island")
        for (const x of [30, 39, 161, 272, 378, 493])
          wide(x, h * 0.825, (xx, y) => palm(ctx, xx, y, 16));
      else
        for (const x of [49, 148, 247, 374, 489])
          wide(x, h * 0.808, (xx, y) =>
            cottage(ctx, xx, y, 0.75, false, era === "future"),
          );
    } else if (terrain === "tropical") {
      for (const x of [14, 50, 104, 162, 239, 282, 356, 422, 490])
        wide(x, h * 0.805, (xx, y) => palm(ctx, xx, y, 16 + rng() * 5));
      for (const x of [71, 195, 328, 441])
        wide(x, h * 0.805, (xx, y) =>
          cottage(ctx, xx, y, 0.8, true, era === "future"),
        );
      for (let x = 0; x < TILE; x += 3) {
        const y = h * 0.79 + Math.sin(x * 0.033) * h * 0.009;
        rect(ctx, x, y, 3, 1, "#a1b995");
      }
    } else {
      for (const x of [13, 55, 143, 218, 277, 403, 484])
        wide(x, h * 0.8, (xx, y) => broadTree(ctx, xx, y, 12));
      for (const x of [70, 170, 310, 430])
        wide(x, h * 0.81, (xx, y) =>
          cottage(ctx, xx, y, 0.85, false, era === "future"),
        );
    }
    if (standard && terrain !== "title") {
      // The household's street sits in front of the regional scenery.
      for (let x = 13; x < TILE; x += 92) {
        const y = round(h * 0.828),
          city = terrain === "urban";
        const height = city ? (metro ? 23 : 16) : 12;
        const rich = standard === "affluent",
          modest = standard === "modest";
        const width = rich ? 31 : modest ? 15 : 22;
        const wall = rich ? "#d7c4a1" : modest ? "#ac9891" : "#b6b9a5";
        rect(ctx, x, y - height, width, height, wall);
        rect(
          ctx,
          x - 1,
          y - height - 2,
          width + 2,
          3,
          rich ? "#637b88" : "#836e68",
        );
        for (let wy = y - height + 3; wy < y - 4; wy += 6)
          for (let wx = x + 3; wx < x + width - 3; wx += rich ? 7 : 6)
            rect(ctx, wx, wy, rich ? 5 : 3, 3, rich ? "#f3dda3" : "#758e94");
        rect(ctx, x + 2, y - 6, 4, 6, "#635e60");
        if (rich) {
          rect(ctx, x - 2, y - 8, width + 4, 2, "#e6d8b7");
          broadTree(ctx, x + width + 4, y, 10, "#658b77", "#a5b585");
        } else if (modest) {
          rect(ctx, x + width, y - 7, 9, 2, "#899899");
          rect(ctx, x + width + 7, y - 5, 1, 5, "#786d68");
        }
      }
    }
    if (era === "future" && terrain !== "title" && terrain !== "urban") {
      for (const x of [93, 364]) {
        rect(ctx, x, h * 0.72, 2, h * 0.075, "#83a6aa");
        rect(ctx, x - 5, h * 0.715, 14, 2, "#83a6aa");
        rect(ctx, x - 2, h * 0.695, 8, 3, "#9fbac1");
      }
    }
  } else if (which === "street") {
    const grass = terrain === "urban" ? h * 0.855 : h * 0.867,
      edge = round(grass);
    rect(ctx, 0, ground - 2, TILE, h - ground + 2, p.grass);
    rect(ctx, 0, ground - 2, TILE, 2, p.light);
    rect(ctx, 0, edge, TILE, h - edge, p.earth);
    if (terrain === "urban") {
      rect(ctx, 0, edge, TILE, 2, p.soil);
      for (let x = 2; x < TILE; x += 36)
        rect(ctx, x, edge + (h - edge) * 0.55, 12, 1, "#c6c6ad");
      for (let x = 2; x < TILE; x += 29)
        rect(ctx, x, ground - 1, 1, 4, "#9caaa1");
    } else {
      for (let x = 0; x < TILE;) {
        const w = 4 + round(rng() * 10),
          drop = round(rng() * 3);
        rect(ctx, x, edge, w, drop + 1, p.grass);
        if (drop > 1 && w > 6) rect(ctx, x + 2, edge + drop, w - 4, 1, p.grass);
        x += w;
      }
      const amount = terrain === "title" ? 92 : 57;
      for (let i = 0; i < amount; i++) {
        const x = round(rng() * TILE),
          y = round(edge + 6 + rng() * Math.max(1, h - edge - 7));
        rect(ctx, x, y, 1 + round(rng() * 3), 1, i % 3 ? p.soil : "#b8967c");
      }
      for (let x = 6; x < TILE; x += 8 + round(rng() * 14)) {
        const y = round(ground + rng() * Math.max(1, edge - ground - 2));
        rect(ctx, x, y, 3, 1, p.light);
        if (x % 3 === 0) rect(ctx, x + 1, y - 1, 1, 1, p.light);
        if (terrain !== "desert" && x % 3 === 1) {
          rect(ctx, x, y - 2, 1, 2, "#77976e");
          rect(ctx, x - 1, y - 3, 3, 1, x % 2 ? "#f3e4aa" : "#e5b29c");
        }
      }
      if (terrain === "title") {
        for (const xx of [13, 44, 99, 171, 218, 287, 367, 431, 487]) {
          const yy = ground + 1;
          rect(ctx, xx, yy - 2, 1, 3, "#82a46d");
          rect(ctx, xx - 1, yy - 3, 3, 1, "#f4d795");
          rect(ctx, xx + 3, yy, 1, 2, "#82a46d");
          rect(ctx, xx + 2, yy - 1, 3, 1, "#edc5b1");
        }
      }
    }
    if (terrain !== "title" && housing === "street") {
      for (const x of [47, 312]) {
        const y = ground - 2;
        for (let a = 0; a < 8; a++)
          rect(ctx, x + 8 - a, y - 8 + a, 2 * a + 1, 1, "#c89871");
        rect(ctx, x + 6, y - 4, 4, 4, "#846f65");
      }
    }
  }
  return c;
}
const dry = new Set(
  "EGY MAR DZA TUN SAU ARE IRQ JOR KWT QAT OMN YEM IRN BHR LBY SDN NER MLI MRT NAM".split(
    " ",
  ),
);
const hot = new Set(
  "IND BGD LKA IDN PHL THA VNM MYS KHM NGA GHA CMR COD KEN UGA BRA COL ECU".split(
    " ",
  ),
);
export function terrainFor(m) {
  if (m.mode === "title") return "title";
  if (m.settlement === "metro" || m.settlement === "town") return "urban";
  const value = m.terrain ?? m.city?.terrain;
  if (Object.hasOwn(colors, value)) return value;
  if (dry.has(m.country)) return "desert";
  if (hot.has(m.country)) return "tropical";
  return "plains";
}
function tiled(ctx, img, offset, w) {
  const start = -mod(Math.floor(offset), img.width);
  for (let x = start; x < w; x += img.width) ctx.drawImage(img, x, 0);
}
function travel(ctx, m, region, w, h, t) {
  const ground = round(h * 0.835),
    title = region === "title";
  const birds = title ? 4 : 3;
  for (let i = 0; i < birds; i++) {
    const x = mod(w * (title ? 0.2 : 0.42) + i * 6 + t * 0.96, w + 24) - 8;
    const y =
      h * (title ? 0.3 : 0.235) + Math.sin(i * 2 + t * 0.2) * 2 + (i % 2);
    const flap = round(Math.sin(t * 2.4 + i));
    rect(ctx, x - 2, y + flap, 2, 1, "#9cb6c6");
    rect(ctx, x, y + 1, 1, 1, "#9cb6c6");
    rect(ctx, x + 1, y + flap, 2, 1, "#9cb6c6");
  }
  if (!title && region === "urban") {
    if (m.settlement === "metro") {
      const y = ground - 12,
        x = w - mod(t * 11, w + 70);
      rect(ctx, 0, y + 6, w, 2, "#738595");
      for (let i = 0; i < 3; i++) {
        rect(ctx, x + i * 20, y, 19, 6, "#7397ab");
        for (let j = 2; j < 16; j += 5)
          rect(ctx, x + i * 20 + j, y + 1, 3, 2, "#fae4a8");
        rect(ctx, x + i * 20, y + 4, 19, 1, "#c78b70");
      }
    }
    const x = mod(w * 0.13 + t * 7, w + 28) - 16,
      y = ground - 7;
    const tone =
      m.era === "past" ? "#bf9280" : m.era === "future" ? "#91bcb8" : "#a0adbd";
    rect(ctx, x + 1, y, 10, 3, tone);
    rect(ctx, x + 3, y - 2, 6, 2, tone);
    rect(ctx, x + 4, y - 2, 3, 2, "#c3d6d1");
    if (m.era !== "future") {
      rect(ctx, x + 2, y + 3, 2, 1, "#6e7f83");
      rect(ctx, x + 8, y + 3, 2, 1, "#6e7f83");
    }
  } else if (!title && m.era === "future") {
    const x = mod(w * 0.13 + t * 3.5, w + 20) - 8,
      y = h * 0.36 + Math.sin(t * 0.4);
    rect(ctx, x, y, 6, 1, "#92adb8");
    rect(ctx, x + 2, y - 1, 3, 1, "#b7d1d4");
  }
}

const landscapes = new Map();
function getLayers(w, h, region, era, housing, night, settlement, standard) {
  const key = [
      w,
      h,
      region,
      era,
      housing === "street",
      night,
      settlement,
      standard,
    ].join("/"),
    cached = landscapes.get(key);
  if (cached) return cached;
  const p = colors[region],
    tiles = { sky: night ? nightSky(w, h) : skyLayer(w, h, p, region) };
  for (const name of ["clouds", "far", "middle", "near", "street"]) {
    tiles[name] = buildTile(
      h,
      region,
      era,
      name,
      p,
      housing,
      settlement,
      standard,
    );
    if (night) shadeAtNight(tiles[name]);
  }
  if (landscapes.size >= 8) landscapes.delete(landscapes.keys().next().value);
  landscapes.set(key, tiles);
  return tiles;
}
function paintBusiness(ctx, firm, w, h, camera, night) {
  const floors = Math.min(
    3,
    1 + Math.floor(Math.max(firm.level - 1, firm.jobs / 4) / 2),
  );
  const wing = firm.jobs >= 3 || firm.level > 1 ? 11 : 0;
  const width = 23 + wing,
    height = 10 + floors * 4,
    ground = round(h * 0.83);
  const paint = {
    service: "#638779",
    store: "#af704e",
    studio: "#8e7691",
    engineering: "#617b94",
  };
  const light = night ? "#e7b86d" : "#aeced0";
  for (
    let x = round(w * 0.74 - mod(camera * 0.65, w + width + 24));
    x < w;
    x += w + width + 24
  ) {
    rect(ctx, x, ground - height, width, height, night ? "#424754" : "#c6b59f");
    rect(
      ctx,
      x - 1,
      ground - height - 2,
      width + 2,
      3,
      paint[firm.sector] ?? "#718277",
    );
    for (let y = ground - height + 3; y < ground - 4; y += 5)
      for (let xx = x + 3; xx < x + width - 3; xx += 7)
        rect(ctx, xx, y, 4, 3, light);
    rect(ctx, x + 2, ground - 6, 5, 6, "#454850");
    if (firm.sector === "store") {
      for (let i = 0; i < width; i += 3)
        rect(ctx, x + i, ground - 8, 3, 3, i % 2 ? "#f0d9a9" : "#b56a50");
    } else if (firm.sector === "engineering" || firm.sector === "service") {
      rect(ctx, x + width - 12, ground - 7, 10, 7, "#627476");
      rect(ctx, x + width - 12, ground - 5, 10, 1, "#929d93");
    } else rect(ctx, x + 10, ground - 8, 9, 7, light);
  }
}
function paintDestination(ctx, m, w, h, camera) {
  const campus = [
    "primary",
    "mixed",
    "upper",
    "tutor",
    "university",
    "evening",
    "parttime",
    "bridge",
  ].includes(m.setting);
  const workshop = ["home", "trade"].includes(m.setting);
  if (!campus && !workshop && m.setting !== "office") return;
  const width = workshop ? 34 : campus ? 52 : 40,
    y = round(h * 0.823);
  const height = workshop ? 14 : campus ? 23 : 34;
  const x = round(w * 0.23 - mod(camera * 0.67, w + width + 24));
  for (let xx = x; xx < w; xx += w + width + 24) {
    rect(ctx, xx, y - height, width, height, m.night ? "#555365" : "#c6b6a8");
    rect(
      ctx,
      xx - 1,
      y - height - 2,
      width + 2,
      3,
      campus ? "#68899c" : workshop ? "#b78665" : "#70858a",
    );
    for (let i = 3; i < width - 4; i += 7)
      for (let j = 4; j < height - 5; j += 6)
        rect(
          ctx,
          xx + i,
          y - height + j,
          4,
          3,
          m.night ? "#efca85" : "#9bb6c0",
        );
    rect(ctx, xx + width / 2 - 3, y - 7, 6, 7, "#514f5a");
    if (campus) {
      rect(ctx, xx + width / 2 - 4, y - height - 7, 8, 8, "#e9d8b9");
      rect(ctx, xx + width / 2, y - height - 5, 1, 3, "#536076");
      rect(ctx, xx + width / 2, y - height - 3, 2, 1, "#536076");
    } else if (workshop) {
      rect(ctx, xx + 2, y - 9, 16, 9, "#60696c");
      rect(ctx, xx + 2, y - 8, 16, 2, "#a9a49a");
    }
  }
}
function paintWorld(ctx, model, region, w, h, elapsed, tiles) {
  if (
    region !== "title" &&
    paintOccasion(ctx, model, w, h, model.eventTime ?? 1.3)
  )
    return;
  if (region !== "title" && paintPlace(ctx, model, w, h, elapsed)) return;
  const title = region === "title",
    camera = elapsed * (title ? 1.9 : 4.3);
  ctx.drawImage(tiles.sky, 0, 0);
  tiled(ctx, tiles.clouds, -elapsed * 0.76 + (title ? 0 : 24), w);
  tiled(ctx, tiles.far, camera * 0.1, w);
  tiled(ctx, tiles.middle, camera * 0.28, w);
  if (region === "urban" && ["coast", "island"].includes(model.terrain)) {
    const shore = round(h * 0.71);
    rect(
      ctx,
      0,
      shore,
      w,
      round(h * 0.065),
      model.night ? "#384f64" : "#8bb7c4",
    );
    for (let x = -12; x < w; x += 17)
      rect(
        ctx,
        x + mod(elapsed * 0.7, 12),
        shore + 2,
        5,
        1,
        model.night ? "#718792" : "#bcdae0",
      );
  }
  tiled(ctx, tiles.near, camera * 0.55, w);
  if (!title) paintDestination(ctx, model, w, h, camera);
  if (!title && model.localFirm)
    paintBusiness(ctx, model.localFirm, w, h, camera, model.night);
  travel(ctx, model, region, w, h, elapsed);
  tiled(ctx, tiles.street, camera, w);
  paintCast(ctx, model, w, h, round(h * 0.849), elapsed);
}
function nativeSize(canvas, model) {
  const box = canvas.getBoundingClientRect();
  const width = Math.max(1, round(box.width) || canvas.width || 480);
  const height = Math.max(1, round(box.height) || canvas.height || 196);
  const unit =
    model.mode === "title"
      ? clip(round(Math.min(width / 230, height / 152)), 2, 5)
      : clip(round(Math.min(width / 205, height / 73)), 2, 4);
  return [Math.max(1, round(width / unit)), Math.max(1, round(height / unit))];
}
export function drawStill(canvas, model = {}) {
  if (!canvas) return;
  const [w, h] = nativeSize(canvas, model),
    region = terrainFor(model);
  canvas.width = w;
  canvas.height = h;
  canvas.style.imageRendering = "pixelated";
  const ctx = canvas.getContext("2d", { alpha: false });
  ctx.imageSmoothingEnabled = false;
  paintWorld(
    ctx,
    model,
    region,
    w,
    h,
    ((model.seed ?? 0) >>> 0) % 37,
    getLayers(
      w,
      h,
      region,
      model.era,
      model.housing,
      model.night,
      model.settlement,
      model.standard,
    ),
  );
}

// Backgrounds are cached independently of the life clock. The camera scrolls cached
// layers at three speeds; only small character sprites are rebuilt on each frame.
export function mountScene(canvas, initialModel = {}) {
  let model = { ...initialModel },
    region,
    key,
    tiles,
    playing = true,
    shown = true,
    raf = 0,
    stamp = 0,
    lastFrame = -110;
  const view = initialModel.mode === "title" ? "title" : "life";
  let elapsed = phaseByView[view] || 0;
  let seen = initialModel.cues?.at(-1)?.id ?? 0;
  let queue = [],
    eventTime = 0;
  function receive(patch) {
    if (patch.lifeId !== model.lifeId) {
      queue = [];
      seen = 0;
      eventTime = 0;
    }
    const fresh = (patch.cues ?? []).filter((c) => c.id > seen);
    if (fresh.length) {
      seen = fresh.at(-1).id;
      const milestones = fresh.filter(
        (c) => c.major !== false && SCENE_NAMES[c.type],
      );
      if (milestones.length) {
        if (queue[0]?.major === false) eventTime = 0;
        queue = queue.filter((c) => c.major !== false).concat(milestones);
      } else if (!queue.length) {
        const latest = fresh.filter((c) => SCENE_NAMES[c.type]).at(-1);
        if (latest) queue.push(latest);
      }
    }
  }
  const ctx = canvas.getContext("2d", { alpha: false });
  canvas.style.imageRendering = "pixelated";
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  let w = 0,
    h = 0;
  function fit() {
    // Use CSS pixels so high-DPI devices show the same square pixel silhouettes.
    const [nw, nh] = nativeSize(canvas, model);
    if (nw === w && nh === h) return;
    w = nw;
    h = nh;
    canvas.width = w;
    canvas.height = h;
    ctx.imageSmoothingEnabled = false;
    key = "";
    rebuild();
    paint();
  }
  function rebuild() {
    region = terrainFor(model);
    const next = [
      region,
      model.era,
      model.housing,
      model.night,
      model.settlement,
      model.standard,
      w,
      h,
    ].join(":");
    if (next === key || w < 1 || h < 1) return;
    key = next;
    tiles = getLayers(
      w,
      h,
      region,
      model.era,
      model.housing,
      model.night,
      model.settlement,
      model.standard,
    );
  }
  function paint() {
    if (!tiles || !playing) return;
    const moment = queue[0]?.type ?? (model.dead ? "death" : "");
    canvas.dataset.occasion = moment;
    canvas.dataset.place = model.place ?? "";
    const caption = canvas.parentElement?.querySelector(".scene-event-label");
    if (caption) {
      const location = SCENE_NAMES[moment] ?? model.placeLabel ?? "";
      const guest = queue[0]?.guest?.name;
      const named =
        guest ?? (!moment ? model.companions?.find((p) => p.name)?.name : "");
      const text = named ? location + " · " + named : location;
      const guests =
        queue[0]?.guest?.name ??
        (model.companions ?? []).map((p) => p.name ?? p.role).join(", ");
      caption.title = guests ? "Рядом · " + guests : "";
      if (caption.textContent !== text) caption.textContent = text;
      caption.hidden = !text;
    }
    paintWorld(
      ctx,
      {
        ...model,
        moment,
        actor: queue[0]?.actor,
        guest: queue[0]?.guest,
        partner: queue[0]?.partner,
        eventTime: reduce.matches ? 1.3 : eventTime,
      },
      region,
      w,
      h,
      elapsed,
      tiles,
    );
  }
  function frame(now) {
    if (!playing) return;
    if (!document.hidden && shown && !model.covered) {
      if (stamp) {
        const dt = clip((now - stamp) / 1000, 0, 0.125);
        if (queue.length) {
          eventTime += dt;
          if (eventTime >= (queue[0].major === false ? 1.4 : 3.2)) {
            queue.shift();
            eventTime = 0;
            lastFrame = -110;
          }
        }
        if (!reduce.matches && !model.paused)
          elapsed +=
            dt *
            (view === "title"
              ? 1
              : clip(Math.sqrt(model.speed || 1), 0.65, 2.3));
        phaseByView[view] = elapsed;
      }
      if (now - lastFrame >= 80) {
        paint();
        lastFrame = now;
      }
    }
    stamp = now;
    if (!model.covered && ((!model.paused && !reduce.matches) || queue.length))
      raf = requestAnimationFrame(frame);
  }
  function schedule() {
    cancelAnimationFrame(raf);
    stamp = 0;
    paint();
    if (
      playing &&
      !model.covered &&
      ((!model.paused && !reduce.matches) || queue.length) &&
      shown &&
      !document.hidden
    )
      raf = requestAnimationFrame(frame);
  }
  const resize =
    typeof ResizeObserver === "undefined" ? null : new ResizeObserver(fit);
  const observer =
    typeof IntersectionObserver === "undefined"
      ? null
      : new IntersectionObserver((entries) => {
          shown = entries[0].isIntersecting;
          schedule();
        });
  resize?.observe(canvas);
  observer?.observe(canvas);
  reduce.addEventListener("change", schedule);
  document.addEventListener("visibilitychange", schedule);
  fit();
  schedule();
  return {
    presenting() {
      return Boolean(
        queue.length &&
        queue[0].major !== false &&
        shown &&
        !model.covered &&
        !document.hidden,
      );
    },
    replay(event) {
      if (!SCENE_NAMES[event?.type]) return;
      queue = [
        { ...event, major: true },
        ...queue.filter((c) => c.major !== false && c.id !== event.id),
      ];
      eventTime = 0;
      schedule();
    },
    update(patch) {
      receive(patch);
      model = { ...model, ...patch };
      rebuild();
      schedule();
    },
    destroy() {
      playing = false;
      cancelAnimationFrame(raf);
      resize?.disconnect();
      observer?.disconnect();
      reduce.removeEventListener("change", schedule);
      document.removeEventListener("visibilitychange", schedule);
    },
  };
}
