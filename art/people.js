// Each rectangle is a cluster on the same pixel grid, in a sixteen-pixel-wide sprite.
const skin = [
  ["#f3c39c", "#d98974"],
  ["#dfaa7f", "#bd7765"],
  ["#bc8462", "#9f6157"],
  ["#98684e", "#855449"],
  ["#795244", "#664741"],
  ["#f0bd95", "#d78471"],
];
const hair = [
  "#433d43",
  "#5a4239",
  "#533a38",
  "#9b6748",
  "#6e5244",
  "#373944",
  "#bb8759",
];
const coats = [
  ["#3b9692", "#2b7274"],
  ["#db9367", "#b56e51"],
  ["#9390be", "#726e9e"],
  ["#e8c66e", "#ba9a51"],
  ["#789bb8", "#537b99"],
  ["#be777e", "#a35e6c"],
  ["#79a782", "#547f68"],
  ["#83b7bc", "#5d919d"],
];
const shirtShadow = "#41545d",
  boot = "#42464c";
const hash = (n) => {
  n = Math.imul((n ^ (n >>> 16)) >>> 0, 0x45d9f3b);
  return (n ^ (n >>> 16)) >>> 0;
};
const clamp = (n, min, max) => Math.max(min, Math.min(max, n));

export function look(p) {
  const sid = Number(p.seed) >>> 0;
  const swatch = skin[hash(sid + 33) % skin.length],
    suit = coats[hash(sid + 4) % coats.length];
  const yrs = p.age ?? 28,
    style = hash(sid + 13) % 5;
  return {
    skin: p.skin || swatch[0],
    cheek: p.cheek || swatch[1],
    hair: yrs >= 66 ? "#b5b5ae" : p.hair || hair[hash(sid + 15) % hair.length],
    coat: p.coat || suit[0],
    seam: p.seam || suit[1],
    style,
    cut: hash(sid + 79) % 8,
    jaw: hash(sid + 177) % 3,
    frame: hash(sid + 89) % 4,
    stature: 0.88 + (hash(sid + 103) % 6) * 0.05,
    outfit: hash(sid + 193) % 5,
    beard: p.gender === "m" && yrs >= 23 && hash(sid + 211) % 3 === 0,
    age: yrs,
    glasses:
      p.glasses ??
      ((yrs >= 10 && hash(sid + 45) % 9 === 0) || (yrs >= 66 && sid % 3 === 0)),
    long: p.long ?? (p.gender === "f" && style !== 4),
    hat: p.hat,
  };
}

function pixelPen(ctx, x, y, scale) {
  return (left, top, width, height, color) => {
    const x1 = Math.round(x + left * scale),
      y1 = Math.round(y + top * scale);
    ctx.fillStyle = color;
    ctx.fillRect(
      x1,
      y1,
      Math.round(x + (left + width) * scale) - x1,
      Math.round(y + (top + height) * scale) - y1,
    );
  };
}

function face(pen, p, t) {
  const r = pen,
    f = look(p),
    sleepy = Math.floor(t * 5 + ((Number(p.seed) >>> 0) % 31)) % 30 === 29;
  const half = 4 + Number(f.jaw === 2),
    high = f.jaw === 1 ? 1 : 0;
  r(-half - 1, 1, 2 * half + 2, 9 + high, f.hair);
  r(-half - 1, 3, 2 * half + 2, 6, f.hair);
  if (f.long) {
    r(-6, 7, 2, 7, f.hair);
    r(4, 7, 2, 7, f.hair);
  }
  r(-half, 4, 2 * half, 6, f.skin);
  r(-half + 1, 9, 2 * half - 2, 2 + high, f.skin);
  r(-5, 6, 1, 2, f.skin);
  r(4, 6, 1, 2, f.skin);
  r(-4, 8, 2, 1, f.cheek);
  r(2, 8, 2, 1, f.cheek);
  if (!sleepy) {
    r(-3, 6, 1, 2, boot);
    r(2, 6, 1, 2, boot);
  } else {
    r(-3, 7, 2, 1, boot);
    r(2, 7, 2, 1, boot);
  }
  r(0, 9, 1, 1, f.cheek);
  if (f.style === 0 || f.long) {
    r(-5, 2, 8, 2, f.hair);
    r(-4, 4, 3, 1, f.hair);
    r(3, 3, 2, 3, f.hair);
  } else if (f.style === 1) {
    r(-4, 0, 5, 2, f.hair);
    r(2, 2, 3, 3, f.hair);
  } else if (f.style === 2) {
    r(-5, 1, 4, 3, f.hair);
    r(-1, 0, 4, 2, f.hair);
    r(2, 2, 3, 2, f.hair);
  } else {
    r(-4, 0, 8, 2, f.hair);
    r(-4, 3, 5, 1, f.hair);
  }
  if (f.cut === 0) {
    r(-6, 1, 3, 5, f.hair);
    r(-7, 2, 3, 3, f.hair);
    r(-4, -1, 5, 3, f.hair);
    r(1, -1, 4, 3, f.hair);
    r(4, 1, 3, 4, f.hair);
  } else if (f.cut === 1) {
    r(-5, -1, 4, 3, f.hair);
    r(-4, -3, 3, 3, f.hair);
    r(-7, 4, 3, 4, f.hair);
  } else if (f.cut === 2) {
    r(4, 4, 3, 5, f.hair);
    r(6, 7, 2, 5, f.hair);
    r(5, 8, 3, 1, f.seam);
  } else if (f.cut === 3) {
    r(-4, 2, 8, 2, f.skin);
    r(-3, 1, 6, 1, f.skin);
    r(-5, 3, 1, 3, f.hair);
  } else if (f.cut === 4) {
    r(-5, 1, 3, 3, f.hair);
    r(-2, 0, 4, 3, f.hair);
    r(2, -2, 3, 5, f.hair);
  } else if (f.cut === 5) {
    r(-6, 4, 2, 8, f.hair);
    r(4, 4, 2, 8, f.hair);
    r(-6, 11, 2, 2, f.seam);
    r(4, 11, 2, 2, f.seam);
  }
  if (f.beard) {
    r(-3, 9, 6, 2, f.hair);
    r(-2, 11, 4, 1, f.hair);
    r(-1, 9, 2, 1, f.skin);
  }
  if (f.hat) {
    r(-5, 1, 10, 3, f.hat);
    r(-4, 0, 7, 2, f.hat);
    r(-6, 3, 13, 1, f.seam);
  }
  if (f.age >= 46 && f.age < 66) {
    r(-5, 4, 1, 2, "#a39989");
    r(4, 4, 1, 2, "#a39989");
  }
  if (f.glasses) {
    r(-4, 6, 4, 1, "#5d696b");
    r(1, 6, 4, 1, "#5d696b");
    r(-1, 7, 2, 1, "#5d696b");
  }
  return f;
}

export function walk(ctx, person, x, ground, scale, time) {
  const age = person.age ?? 30;
  if (age < 2) {
    pram(ctx, person, x, ground, scale, time);
    return;
  }
  const child = age < 12,
    teen = age >= 12 && age < 18;
  const f = look(person);
  const s =
    scale * f.stature * (child ? (age < 6 ? 0.68 : 0.8) : teen ? 0.9 : 1);
  const bob = Math.floor(time * 3.5 + ((person.seed ?? 0) % 4)) % 4;
  const feet = Math.round(ground),
    y = Math.round(feet - (23 + (child ? 0 : 1)) * s);
  const r = pixelPen(
    ctx,
    x,
    y + (bob === 1 || bob === 3 ? Math.max(1, Math.round(s * 0.65)) : 0),
    s,
  );
  const step = bob === 0 ? 1 : bob === 2 ? -1 : 0;
  // Shoes and trouser legs appear behind the short boxy shirt.
  const hip = child ? 17 : 18;
  r(-4, hip, 3, 5, shirtShadow);
  r(1, hip, 3, 5, shirtShadow);
  r(-4 - step, hip + 4, 3, 2, boot);
  r(1 + step, hip + 4, 3, 2, boot);
  const shoulder = 4 + Math.min(2, f.frame),
    hipWidth = f.frame === 3 ? 6 : shoulder - 1;
  r(-3, 11, 6, 3, f.coat);
  r(-shoulder, 12, shoulder * 2, 4, f.coat);
  r(-hipWidth, 16, hipWidth * 2, 3, f.coat);
  r(-4, 17, 8, 2, f.seam);
  r(-shoulder - 1, 13 + step, 2, 3, f.coat);
  r(shoulder - 1, 13 - step, 2, 3, f.coat);
  r(-shoulder - 1, 16 + step, 2, 2, f.skin);
  r(shoulder - 1, 16 - step, 2, 2, f.skin);
  r(-1, 11, 2, 1, f.skin);
  wardrobe(r, person);
  face(r, person, time);
  if (f.age >= 68 && (f.frame === 0 || f.frame === 3)) {
    r(5, 17, 3, 1, "#89745e");
    r(7, 17, 1, 7, "#89745e");
  }
}

function wardrobe(r, p) {
  const f = look(p);
  if (p.uniform === "apron") {
    r(-2, 12, 1, 3, "#806753");
    r(2, 12, 1, 3, "#806753");
    r(-3, 14, 7, 7, "#c4ae8e");
    r(-1, 16, 3, 2, "#a18b70");
    return;
  }
  if (p.uniform === "lab") {
    r(-4, 12, 4, 7, "#edf0de");
    r(1, 12, 4, 7, "#e3e8d9");
    r(1, 15, 3, 1, "#8ca8ab");
    return;
  }
  if (f.outfit === 0) {
    r(-4, 12, 2, 8, f.seam);
    r(2, 12, 2, 8, f.seam);
    r(-1, 13, 2, 4, "#f2d9ae");
  } else if (f.outfit === 1) {
    r(-3, 12, 1, 4, shirtShadow);
    r(2, 12, 1, 4, shirtShadow);
    r(-3, 15, 6, 5, shirtShadow);
  } else if (f.outfit === 2) {
    r(-4, 12, 8, 2, "#dfbc8b");
    r(2, 13, 2, 5, "#c49070");
  } else if (f.outfit === 3) {
    r(-5, 17, 10, 2, f.coat);
    r(-6, 19, 12, 2, f.seam);
  } else {
    r(-5, 14, 10, 1, f.seam);
    r(-5, 16, 10, 1, f.seam);
  }
  if (p.standard === "affluent") {
    r(-4, 12, 3, 2, "#f6e9d5");
    r(1, 12, 3, 2, "#f6e9d5");
    r(-1, 13, 2, 4, "#344757");
    r(2, 15, 2, 1, "#dbb977");
  } else if (p.standard === "modest") {
    r(-4, 15, 3, 2, "#ad927b");
    r(2, 18, 2, 1, "#c5b397");
  }
  if (
    [
      "primary",
      "tutor",
      "mixed",
      "upper",
      "evening",
      "university",
      "parttime",
      "bridge",
    ].includes(p.education)
  ) {
    r(-4, 12, 1, 6, "#8a664f");
    r(-6, 15, 3, 4, "#b98558");
  }
}

function pram(ctx, p, x, y, s, time) {
  const r = pixelPen(ctx, x, y - 16 * s, s),
    f = look(p);
  const bounce = Math.round(Math.sin(time * 2) * 0.55);
  r(-6, 12, 12, 1, "#69777a");
  r(-5, 13, 1, 1, "#69777a");
  r(4, 13, 1, 1, "#69777a");
  r(-6, 14, 3, 2, boot);
  r(3, 14, 3, 2, boot);
  r(6, 6, 1, 5, "#737b76");
  r(7, 5, 3, 1, "#737b76");
  r(-7, 3 + bounce, 2, 7, f.seam);
  r(-5, 1 + bounce, 5, 6, f.seam);
  r(-3, bounce, 4, 1, f.seam);
  r(-5, 4 + bounce, 5, 3, f.skin);
  r(-4, 3 + bounce, 3, 2, f.skin);
  r(-2, 5 + bounce, 1, 1, boot);
  r(-4, 3 + bounce, 2 + f.jaw, 1, f.hair);
  if (f.cut % 2 === 0) r(-5, 2 + bounce, 5, 1, f.coat);
  r(-1, 5 + bounce, 6, 4, "#fff0c8");
  r(-7, 8 + bounce, 13, 2, f.coat);
  if (p.standard === "affluent") r(-7, 8 + bounce, 13, 1, "#f5dfb0");
  r(-6, 10 + bounce, 11, 2, f.seam);
}

const cast = [
  {
    seed: 13,
    gender: "f",
    age: 30,
    skin: "#e9af87",
    cheek: "#d38771",
    hair: "#493e3c",
    coat: "#409e96",
    seam: "#267b78",
    long: true,
  },
  {
    seed: 8,
    gender: "m",
    age: 8,
    skin: "#ce946c",
    cheek: "#b97a63",
    hair: "#554336",
    coat: "#deb570",
    seam: "#bc945c",
  },
  {
    seed: 22,
    gender: "m",
    age: 32,
    skin: "#965f4c",
    cheek: "#8a584c",
    hair: "#414047",
    coat: "#8197bf",
    seam: "#62799f",
  },
  {
    seed: 41,
    gender: "f",
    age: 19,
    skin: "#f0c19c",
    cheek: "#da9882",
    hair: "#986853",
    coat: "#cb8e9d",
    seam: "#aa7081",
    long: true,
  },
  {
    seed: 48,
    gender: "m",
    age: 70,
    skin: "#d7aa83",
    cheek: "#b68570",
    coat: "#8c9b82",
    seam: "#6d826e",
    hat: "#b99a78",
  },
];

export function dog(ctx, x, y, s, t) {
  const r = pixelPen(ctx, x, y - 9 * s, s),
    fur = "#e7b673",
    light = "#f8d798",
    ear = "#a87650",
    step = Math.floor(t * 3.8) % 2;
  r(-5, 5, 8, 3, fur);
  r(-4, 6, 6, 2, light);
  r(-5, 7, 2, 2 - step, ear);
  r(1, 7, 2, 1 + step, ear);
  r(2, 2, 5, 5, fur);
  r(3, 1, 2, 3, ear);
  r(5, 4, 3, 2, light);
  r(7, 4, 1, 1, boot);
  r(5, 3, 1, 1, boot);
  r(-6, 4, 2, 2, fur);
  r(-7, 2 + step, 2, 3, light);
}

export function cat(ctx, x, y, s, t) {
  const r = pixelPen(ctx, x, y - 8 * s, s),
    fur = "#87949c",
    chest = "#d6d5be",
    step = Math.floor(t * 4) % 2;
  r(-4, 4, 6, 3, fur);
  r(-4, 6, 1, 2 - step, fur);
  r(1, 6, 1, 1 + step, fur);
  r(1, 2, 5, 4, fur);
  r(1, 1, 1, 2, fur);
  r(5, 1, 1, 2, fur);
  r(2, 5, 3, 2, chest);
  r(4, 3, 1, 1, boot);
  r(-5, 4, 2, 1, fur);
  r(-6, 1 + step, 1, 4 - step, fur);
}

export function paintCast(ctx, m, w, h, ground, t) {
  const title = m.mode === "title";
  if (title) {
    const s = clamp(Math.min(h / 156, w / 150), 0.85, 1.8);
    const gap = Math.min(w * 0.104, 29 * s);
    const cx = w / 2;
    // A small space between the two households keeps each silhouette legible.
    const positions = [-2.67, -1.85, -0.64, 0.45, 1.43];
    cast.forEach((p, i) => {
      const drift = Math.sin(t * 0.21 + i * 0.7) * Math.min(1.7, gap * 0.045);
      const x = cx + positions[i] * gap + drift;
      shadow(ctx, x, ground, 13 * s);
      walk(ctx, p, x, ground, s, t + i * 0.64);
    });
    const x = cx + 2.35 * gap;
    shadow(ctx, x, ground, 12 * s);
    dog(ctx, x, ground, s * 0.92, t + 0.3);
    return;
  }
  const me = { ...m, age: m.age ?? 26 };
  const crowd = Array.isArray(m.companions) ? m.companions.slice(0, 6) : [];
  const s = clamp(h / 58, 0.88, 3);
  const spacing = Math.min(20 * s, w / (Math.min(5, crowd.length + 1) + 0.9));
  const offsets = [-1, 1, -2, 2, -3, 3],
    cx = w * 0.5;
  crowd.forEach((p, i) => {
    const x = cx + spacing * offsets[i] + Math.sin(t * 0.25 + i) * 1.2;
    if (x < 4 || x > w - 4) return;
    shadow(ctx, x, ground - 1, 12 * s);
    walk(
      ctx,
      { standard: m.standard, ...p },
      x,
      ground - 1,
      s * 0.89,
      t + 0.5 * i,
    );
  });
  if (!m.dead) {
    shadow(ctx, cx, ground, 14 * s);
    walk(ctx, me, cx, ground, s, t);
  }
  if (m.pet) {
    const arrival =
      m.moment === m.pet ? Math.max(0, 1 - (m.eventTime ?? 1) / 1.7) : 0;
    const x =
      Math.min(w - 8, cx + spacing * (crowd.length > 0 ? 1.7 : 0.75)) +
      arrival * w * 0.4;
    (m.pet === "cat" ? cat : dog)(
      ctx,
      x,
      ground - Math.abs(Math.sin(arrival * 18)) * 3,
      s * 0.73,
      arrival ? m.eventTime : t,
    );
  }
}
function shadow(ctx, x, y, w) {
  ctx.fillStyle = "rgba(56,72,73,.20)";
  ctx.fillRect(Math.round(x - w * 0.5), Math.round(y), Math.round(w), 1);
}

export function drawPortrait(canvas, p = {}) {
  if (!canvas) return;
  const w = 24,
    h = 24;
  canvas.width = w;
  canvas.height = h;
  canvas.style.imageRendering = "pixelated";
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  const bg = ["#c4dfdc", "#c2daed", "#e7d9c4", "#d9d2e8"][
      (Number(p.seed) >>> 0) % 4
    ],
    f = look(p);
  ctx.fillStyle = p.backdrop ?? bg;
  ctx.fillRect(0, 0, w, h);
  const age = p.age ?? 25;
  const size = age < 3 ? 1.3 : age < 12 ? 1.12 : age < 18 ? 1.27 : 1.41;
  const r = pixelPen(ctx, 12, age < 12 ? 6 : age < 18 ? 4 : 3, size);
  r(-3, 11, 6, 3, f.coat);
  r(-5, 12, 10, 5, f.coat);
  r(-6, 14, 12, 5, f.coat);
  r(-1, 11, 2, 1, f.skin);
  wardrobe(r, p);
  if ((p.age ?? 25) < 3) {
    r(-6, 1, 12, 11, f.seam);
    r(-5, 0, 10, 2, f.seam);
    r(-4, 2, 8, 8, f.skin);
    r(-3, 5, 1, 1, boot);
    r(2, 5, 1, 1, boot);
    r(-1, 8, 2, 1, f.cheek);
    r(-5, 9, 10, 3, "#f6dfad");
    r(-4 + f.jaw, 2, 2 + f.jaw, 1, f.hair);
    if (f.cut % 2 === 0) {
      r(-5, 1, 10, 2, f.coat);
      r((f.cut % 3) - 2, 0, 3, 1, f.seam);
    }
    r(-5, 11, 10, 1, "#e6c797");
  } else {
    face(r, p, 2);
    if (age >= 12 && age < 18) {
      r(-4, 12, 3, 1, f.seam);
      r(1, 12, 3, 1, f.seam);
      r(-2, 13, 1, 2, "#ebdcc5");
    }
  }
}
