// The menu uses the same low-resolution canvas and clock as the live scenes.
// Keep the skyline anchored to the viewport so the travellers stay in the clearing.
const round = Math.round;
const wrap = (n, width) => ((n % width) + width) % width;
function brush(ctx) {
  return (x, y, w, h, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(round(x), round(y), round(w), round(h));
  };
}

export function valley(w, h, tile, random) {
  const sky = tile(w, h), hills = tile(w, h), mist = tile(w, h);
  const rng = random(127);
  const light = round(w * (w < h ? 0.84 : 0.81));
  const horizon = round(h * 0.614), lake = round(h * 0.73);
  const ground = round(h * 0.83), radius = Math.max(6, round(Math.min(h * 0.073, w * 0.08)));
  const r = brush(sky.ctx), land = brush(hills.ctx), cloud = brush(mist.ctx);

  // Dusk in stepped bands. The sun sets behind the peaks, away from the title.
  const stops = [
    [0, [22, 23, 58]], [0.21, [49, 48, 101]], [0.41, [103, 78, 145]],
    [0.55, [214, 113, 144]], [0.64, [255, 170, 114]], [0.76, [255, 211, 138]],
  ];
  for (let y = 0; y <= lake; y += 3) {
    const k = Math.max(1, stops.findIndex(([level]) => level >= y / h));
    const [a, start] = stops[k - 1], [b, end] = stops[k];
    const t = (y / h - a) / (b - a);
    const rgb = start.map((v, i) => round(v + (end[i] - v) * t));
    r(0, y, w, 3, "rgb(" + rgb.join(",") + ")");
  }
  const stars = [];
  for (let i = 0; i < (w * h) / 450; i++) {
    const x = round(rng() * w), y = round(rng() * h * 0.45);
    if (y > h * .12 && x > w * .5 - Math.min(w * .47, h * .45)
        && x < w * .5 + Math.min(w * .47, h * .45)) continue;
    r(x, y, 1, 1, i % 3 ? "#cfbbf69c" : "#ffe9ca");
    if (i % 7 === 0) stars.push([x, y]);
  }
  for (const [scale, tone] of [[2.3,"#ffb97919"], [1.65,"#ffbe8030"], [1.28,"#ffcd8844"], [1,"#fff2b0"]]) {
    const size = round(radius * scale);
    for (let y = -size; y <= size; y++) {
      const x = round(Math.sqrt(size * size - y * y));
      r(light - x, horizon + y, x * 2 + 1, 1, tone);
    }
  }
  for (let i = 0; i < w / 12; i++) {
    const x = round(rng() * w), y = round(h * (0.32 + rng() * 0.31));
    const length = 8 + round(rng() * 32);
    const tone = y < h * 0.48 ? "#cb87c456" : "#ffc39396";
    cloud(x, y, length, 1, tone);
    cloud(x + 3, y - 2, length * 0.63, 2, tone);
    cloud(x + 6, y - 4, length * 0.34, 2, tone);
    cloud(x - 5, y + 2, length * 0.45, 1, tone);
  }

  const pine = (x, y, height, tone, rim) => {
    const u = Math.max(1, round(height / 18));
    land(x - u, y - height, 2 * u, height, tone);
    for (let j = 0; j < 5; j++) {
      for (let row = 0; row < 4; row++) {
        const half = round((1 + j * 0.3) * row * u * 0.83) + 1;
        const yy = y - height + round((j * 3 + row) * height / 17);
        land(x - half, yy, half * 2 + 1, Math.ceil(height / 17), tone);
        if (row && rim) land(x + (x < light ? half - u : -half), yy, u + 1, 1, rim);
      }
    }
  };
  // Three planes and a ribbon of water reflecting the sky.
  for (const [i, tone] of ["#ac6588", "#704d83", "#423c70"].entries()) {
    for (let x = 0; x < w; x += 2) {
      const v = x / w;
      const edge = Math.pow(Math.abs(v - 0.55) * 2, 1.65);
      const peaks = Math.abs(Math.sin(v * 12 + i * 7)) * 0.052 + Math.sin(v * 47 + i) * 0.012;
      const y = round(h * (0.658 + i * 0.043 - peaks - edge * 0.102) + rng());
      land(x, y, 2, lake - y + 2, tone);
      if (i === 2 && rng() < 0.55) pine(x, y + 3, 3 + rng() * 5, tone);
    }
  }
  land(0, lake, w, ground - lake, "#796397");
  for (let i = 0; i < w / 2; i++) {
    const x = rng() * w, y = round(lake + rng() * (ground - lake));
    land(x, y, 2 + rng() * 7, 1, Math.abs(x - light) < radius * 1.3 ? "#f8ad90" : "#ab78a1");
  }
  for (let x = 0; x < w; x += 2) {
    const y = round(ground - h * (0.045 + 0.096 * Math.pow((x / w - 0.53) * 2, 2) + Math.sin(x / w * 13) * 0.012));
    land(x, y, 2, ground - y + 2, "#33365e");
    if (rng() < 0.43 && (x < w * 0.29 || x > w * 0.87)) pine(x, y + 2, 5 + rng() * 11, "#33365e");
  }
  for (const side of [0, 1]) {
    for (const [pos, size] of [[0.13,0.16],[0.085,0.23],[0.034,0.34],[0,0.25],[0.17,0.12]]) {
      pine(round(w * Math.abs(side - pos)), ground, Math.min(h * size, w * size * 0.84), "#202342", "#654467");
    }
  }
  for (const pos of [0.15, 0.21, 0.84, 0.89]) {
    const x = round(pos * w), y = ground - round(h * 0.041);
    const n = Math.max(3, Math.min(7, round(w / 55)));
    land(x, y - n, 2 * n, n, "#3c3051");
    land(x + 2, y - n + 2, 2, 2, "#ffc879");
    land(x + 2 * n - 3, y - n + 2, 1, 2, "#ffad68");
    for (let j = 0; j <= n; j++) land(x - 1 + j, y - n - j, (n + 1 - j) * 2, 1, "#281f43");
  }
  land(0, ground - 3, w, h, "#191932");
  land(0, ground - 3, w, 5, "#4e4659");
  land(0, ground, w, 2, "#936261");
  land(0, ground + 2, w, round(h * 0.047), "#765265");
  for (let i = 0; i < w; i++) {
    const x = round(rng() * w), y = round(ground + 2 + rng() * h * 0.046);
    land(x, y, 1 + rng() * 3, 1, i % 2 ? "#946269" : "#513e5c");
    const grass = round(ground + h * 0.047 + rng() * 5);
    land(x, grass - rng() * 4, 2, 6, "#25233f");
    if (i % 7 === 0) land(x, grass - 4, 1, 1, "#f5b467");
    if (i % 3 === 0) land(x, ground - 3 - rng() * 2, 2, 2, "#4e4659");
  }
  return { sky: sky.c, hills: hills.c, mist: mist.c, stars, ground };
}

export function drawValley(ctx, w, h, t, layers) {
  const { sky, hills, mist, stars, ground } = layers;
  const r = brush(ctx);
  ctx.drawImage(sky, 0, 0);
  stars.forEach(([x, y], i) => {
    if (Math.sin(t * 2 + i * 17) > 0.5) {
      r(x - 1, y, 3, 1, "#ffe9bb");
      r(x, y - 1, 1, 3, "#ffe9bb");
    }
  });
  const drift = round(t * 0.8) % w;
  ctx.drawImage(mist, -drift, 0);
  ctx.drawImage(mist, w - drift, 0);
  ctx.drawImage(hills, 0, 0);
  for (let i = 0; i < w / 17; i++) {
    const x = wrap(33 * i + t * 1.6, w);
    const y = ground - (1 + Math.sin(i * 83 + t * 0.9)) * h * 0.054 - 2;
    if (Math.sin(i + t * 2) > -0.3) r(x, y, 1, 1, "#ffd18b");
  }
}
