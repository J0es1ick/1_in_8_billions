import { walk, dog, cat } from "./people.js";

const visits = {
  storytime: ["nursery", "Вечерняя сказка"],
  cooking: ["kitchen", "Готовим вместе"],
  kite: ["yard", "Запуск змея"],
  bookclub: ["library", "Книга на двоих"],
  repair: ["workshop", "У верстака"],
  postcard: ["kitchen", "Письмо другу"],
  recital: ["stage", "В первом ряду"],
  tea: ["kitchen", "Разговор за чаем"],
  album: ["kitchen", "Семейный альбом"],
  gala: ["stage", "Благотворительный вечер"],
  sailing: ["marina", "Под парусом"],
  club: ["salon", "Закрытый клуб"],
  recovery: ["garden", "Время для себя"],
};
export const VISIT_NAMES = Object.fromEntries(
  Object.entries(visits).map(([id, v]) => [id, v[1]]),
);
const colors = {
  nursery: ["#c4d9d2", "#9abab1", "#b99f87"],
  classroom: ["#e0d5ae", "#aaa882", "#ac987d"],
  library: ["#cebca4", "#af967d", "#9c806f"],
  kitchen: ["#e2c4a9", "#b1b79c", "#b3917e"],
  office: ["#bbc9d3", "#8d9fa9", "#92919c"],
  studio: ["#d2c1c7", "#b09aab", "#a78c7d"],
  lab: ["#c2d9d6", "#94b7b8", "#9ca9aa"],
  workshop: ["#c5b499", "#a18f77", "#9c806d"],
  bakery: ["#e3c4a2", "#c9a487", "#bb9076"],
  stage: ["#574f6b", "#67546b", "#ab886a"],
  salon: ["#8c8493", "#716b82", "#a48471"],
};
const books = ["#79969a", "#cf806b", "#d5ae72", "#97a67d", "#9386ac"];
export function paintPlace(ctx, m, w, h, t) {
  const visit = visits[m.moment],
    place = visit?.[0] ?? m.place;
  if (!place || place === "street") return false;
  const u = h / 76,
    width = w / u,
    c = width / 2;
  const r = (x, y, ww, hh, color) => {
    ctx.fillStyle = color;
    const l = Math.round(x * u),
      top = Math.round(y * u);
    ctx.fillRect(
      l,
      top,
      Math.round((x + ww) * u) - l,
      Math.round((y + hh) * u) - top,
    );
  };
  const wave = (n = 1) => Math.sin(t * n);
  const skyline = (x, y, ww, hh) => {
    r(x, y, ww, hh, "#a6ced6");
    const city = m.settlement === "metro" || m.settlement === "town";
    for (let i = 0; i < Math.floor(ww / 6); i++) {
      const tall = city
        ? 3 + ((i * 11 + (m.seed ?? 0)) % Math.max(3, Math.floor(hh * 0.56)))
        : 2 + (i % 3) * 2;
      r(x + i * 6, y + hh - tall, 5, tall, city ? "#94a6ad" : "#8ca998");
      if (city && tall > 5)
        r(x + i * 6 + 1, y + hh - tall + 2, 2, 1, "#edd7a0");
    }
  };
  const window = (x, y, ww, hh) => {
    r(x - 2, y - 2, ww + 4, hh + 4, "#68777a");
    skyline(x, y, ww, hh);
    r(x + ww * 0.5, y, 1, hh, "#e6ddc7");
    r(x - 3, y + hh, ww + 6, 2, "#dfcfb8");
  };
  const shelf = (x, y, ww, n) => {
    for (let j = 0; j < n; j++) {
      r(x, y + j * 10, ww, 2, "#765e54");
      for (let i = 0; i < Math.floor(ww / 4); i++) {
        const ht = 4 + ((i + j) % 4);
        r(x + 2 + i * 4, y + j * 10 - ht, 3, ht, books[(i + 2 * j) % 5]);
      }
    }
  };
  const table = (x, y, ww) => {
    r(x, y, ww, 3, "#795e51");
    r(x + 2, y + 3, 2, 8, "#745f54");
    r(x + ww - 4, y + 3, 2, 8, "#745f54");
  };
  const plant = (x, y) => {
    r(x - 3, y, 7, 5, "#bd8268");
    r(x, y - 7, 1, 7, "#6a8269");
    r(x - 4, y - 6, 4, 3, "#799c76");
    r(x + 1, y - 9, 4, 4, "#638a73");
  };
  const cup = (x, y) => {
    r(x, y, 4, 3, "#f4dcc3");
    r(x + 4, y, 1, 2, "#cfae8d");
    r(x + 1 + wave(2), y - 3 - (t % 1.5), 1, 2, "#f5e5ce");
  };
  const outdoors = ["yard", "garden", "field", "shelter", "marina"].includes(
    place,
  );
  if (outdoors) {
    skyline(0, 0, width, 40);
    r(
      0,
      40,
      width,
      36,
      place === "marina"
        ? "#70a3b2"
        : place === "field"
          ? "#a9b47f"
          : "#a8bb8d",
    );
    const cloud = ((t * 2.3) % (width + 32)) - 18;
    r(cloud, 10, 18, 3, "#e7ebdf");
    r(cloud + 5, 7, 10, 3, "#e7ebdf");
    for (let i = 0; i < width; i += 39) {
      r(i + 3, 35, 2, 15, "#876f5e");
      r(i - 3, 32, 15, 7, "#80a383");
      r(i, 28, 9, 6, "#91ae8e");
    }
    r(0, 56, width, 12, place === "marina" ? "#a48670" : "#c9b398");
    r(0, 68, width, 1, "#ac9c85");
    if (place === "yard") {
      r(c - 42, 27, 3, 26, "#a9785e");
      r(c - 17, 27, 3, 26, "#a9785e");
      r(c - 42, 25, 28, 3, "#c38a64");
      const swing = wave(2) * 4;
      for (let i = 0; i < 12; i++) {
        r(c - 37 + (swing * i) / 12, 28 + i, 1, 1, "#69777a");
        r(c - 28 + (swing * i) / 12, 28 + i, 1, 1, "#69777a");
      }
      r(c - 39 + swing, 40, 13, 2, "#cb915e");
      r(c + 30, 50, 17, 4, "#ca9b76");
      r(c + 32, 49, 13, 2, "#e6c896");
    } else if (place === "field") {
      for (let x = 4; x < width; x += 8) {
        const dy = x % 3;
        r(x, 46 + dy, 1, 5, "#849052");
        r(x - 2, 46 + dy + wave(2), 4, 2, "#c7a761");
      }
    } else if (place === "shelter") {
      r(c - 36, 22, 72, 5, "#6d7981");
      r(c - 34, 27, 4, 33, "#697581");
      r(c + 31, 27, 4, 33, "#697581");
    } else if (place === "marina") {
      for (let x = 2; x < width; x += 15)
        r(x + wave(2) * 2, 47 + (x % 7), 8, 1, "#b2d2d1");
      const x = c - 32 + wave(1) * 3;
      r(x, 19, 1, 28, "#6b6460");
      for (let i = 0; i < 18; i++) r(x + 2, 22 + i, i * 0.68 + 1, 1, "#f4dfb7");
      r(x - 9, 46, 28, 3, "#976d58");
    } else {
      for (let x = 2; x < width; x += 13) {
        r(x, 48, 1, 4, "#7a9869");
        r(x - 1 + wave(1.5), 47, 3, 2, books[x % 5]);
      }
      table(c + 18, 47, 24);
    }
  } else {
    const [wall, trim, floor] = colors[place] ?? colors.kitchen;
    r(0, 0, width, 76, wall);
    r(0, 37, width, 17, trim);
    r(0, 54, width, 22, floor);
    r(0, 53, width, 2, "#887d73");
    for (let x = 0; x < width; x += 23) {
      r(x, 55, 1, 11, "#ad9786");
      r(x + 11, 67, 1, 9, "#ad9786");
    }
    r(0, 66, width, 1, "#b5a28f");
    if (place !== "stage") {
      for (let x = c - 133; x < width + 60; x += 126) window(x, 11, 30, 19);
    }
    if (place === "nursery") {
      r(c - 30, 5, 1, 8, "#8c8578");
      r(c - 40, 12, 21, 1, "#8c8578");
      for (let i = 0; i < 3; i++) {
        const x = c - 39 + i * 8 + wave(2 + i * 0.3) * 2;
        r(x, 13, 1, 6, "#ad9b84");
        r(x - 2, 19 + (i % 2), 5, 4, books[(i + 1) % 5]);
      }
      shelf(c + 18, 38, 24, 1);
      for (let i = 0; i < 4; i++)
        r(c - 38 + i * 4, 50 - (i % 2) * 3, 4, 4, books[i]);
    } else if (place === "library") {
      for (let x = c - 84; x < width; x += 78) {
        r(x, 11, 35, 34, "#91775f");
        shelf(x + 2, 22, 31, 3);
      }
    } else if (place === "classroom") {
      r(c - 27, 10, 51, 23, "#9b826b");
      r(c - 25, 12, 47, 19, "#587b6d");
      for (let i = 0; i < 4; i++)
        r(
          c - 21,
          15 + i * 3,
          8 + ((i * 7 + Math.floor(t * 0.8)) % 17),
          1,
          "#d5debb",
        );
      table(c + 35, 47, 20);
    } else if (place === "workshop" || place === "studio") {
      r(c + 13, 12, 29, 17, "#a19280");
      for (let i = 0; i < 5; i++) {
        r(c + 16 + i * 5, 15, 1, 7, "#635e61");
        r(c + 15 + i * 5, 22, 3, 4, books[i]);
      }
      table(c + 11, 39, 35);
      if (place === "studio") {
        r(c - 30, 23, 2, 29, "#796855");
        r(c - 33, 19, 19, 20, "#edd8b7");
        r(c - 30, 24, 10, 5, "#81a3a1");
        r(c - 26, 31, 9, 4, "#c28679");
      }
    } else if (place === "office" || place === "lab") {
      r(c + 17, 16, 25, 15, "#657580");
      r(c + 19, 18, 21, 11, "#b7cbd0");
      if (m.era === "past") {
        for (let i = 0; i < 3; i++)
          r(c + 21, 20 + i * 3, 7 + i * 2, 1, "#7e929a");
      } else
        for (let i = 0; i < 7; i++) {
          const ht = 2 + Math.abs(5 * Math.sin(t + i));
          r(c + 20 + i * 2, 28 - ht, 1, ht, "#73949f");
        }
      table(c + 11, 41, 34);
      if (place === "lab")
        for (let i = 0; i < 4; i++) {
          r(c + 14 + i * 6, 34, 3, 6, "#e3e9dc");
          r(c + 14 + i * 6, 37, 3, 3, books[i]);
        }
    } else if (place === "kitchen" || place === "bakery") {
      r(c + 13, 30, 35, 16, "#a5a997");
      r(c + 12, 29, 38, 3, "#e2d2b5");
      shelf(c - 51, 24, 21, 1);
      if (place === "bakery") {
        r(c + 15, 32, 19, 12, "#6c6a67");
        r(c + 17, 34, 15, 8, "#bf8c65");
      } else {
        r(c + 20, 25, 11, 4, "#788d90");
        cup(c + 38, 26);
      }
    } else if (place === "stage") {
      r(0, 0, width, 5, "#69485b");
      for (let i = 0; i < 5; i++) {
        r(i * 3, 4, 4, 38 - i * 4, i % 2 ? "#a46e79" : "#8e5a6d");
        r(width - i * 3 - 4, 4, 4, 38 - i * 4, i % 2 ? "#a46e79" : "#8e5a6d");
      }
      r(c - 34, 44, 68, 6, "#ba976e");
      for (let i = 0; i < 8; i++) r(c - 33 + i * 9, 49, 3, 1, "#ebcc92");
    } else if (place === "salon") {
      r(c - 35, 12, 19, 16, "#caa76d");
      r(c - 33, 14, 15, 12, "#807a8a");
      table(c + 16, 42, 24);
    }
    if (m.standard === "affluent") {
      plant(c + 50, 47);
      r(c - 58, 12, 9, 8, "#b29865");
      r(c - 56, 14, 5, 4, "#8da19d");
    }
  }
  const hero = m.actor ?? m;
  const visitor = m.guest ? [m.guest] : visit ? [] : (m.companions ?? []);
  const positions = [-22, 26, -40];
  function actor(p, x, feet, size, tm) {
    let clothes;
    if (place === "lab") clothes = { coat: "#dce7db", uniform: "lab" };
    else if (place === "bakery") clothes = { uniform: "apron", hat: "#f2e6cf" };
    else if (place === "workshop" || m.moment === "cooking")
      clothes = { uniform: "apron" };
    walk(
      ctx,
      {
        ...p,
        standard: p.standard ?? m.standard,
        education:
          place === "classroom" || place === "library" ? p.education : null,
        ...clothes,
      },
      x * u,
      feet * u,
      size * u,
      tm,
    );
  }
  for (let i = 0; i < visitor.length && i < 3; i++)
    actor(
      visitor[i],
      c + positions[i] + Math.sin(t * 0.6 + i) * 1.3,
      61 - (i % 2),
      1.05,
      t * 0.65 + i,
    );
  if (!m.dead || visit) actor(hero, c + wave(0.6) * 1.25, 65, 1.19, t * 0.7);
  if (
    !visit &&
    m.pet &&
    ["kitchen", "yard", "garden", "nursery"].includes(place)
  )
    (m.pet === "cat" ? cat : dog)(
      ctx,
      (c + 37 + wave(1.2) * 3) * u,
      64 * u,
      0.9 * u,
      t,
    );
  if (
    ["storytime", "bookclub", "album", "postcard"].includes(m.moment) ||
    place === "library" ||
    place === "classroom"
  ) {
    table(c - 14, 53, 28);
    r(c - 10, 51, 9, 2, "#f0d9b3");
    r(c - 1, 50, 8, 3, "#e3cbab");
    r(c - 1 + wave(2) * 2, 49, 2, 2, "#f7e8c9");
  }
  if (
    ["tea", "cooking"].includes(m.moment) ||
    ["kitchen", "bakery"].includes(place)
  ) {
    table(c - 19, 54, 35);
    cup(c - 15, 50);
    cup(c + 7, 50);
    r(c - 5, 51, 9, 2, "#e2c191");
  }
  if (m.moment === "repair" || place === "workshop") {
    table(c - 11, 53, 23);
    r(c - 6, 50, 9, 3, "#817c72");
    r(c + 4, 47 + wave(5) * 2, 5, 2, "#656c73");
  }
  if (m.moment === "kite") {
    const x = c + 18 + wave(1.3) * 4,
      y = 17 + wave(2) * 3;
    for (let i = 0; i < 20; i++)
      r(
        c + 5 + ((x - c - 5) * i) / 20,
        49 + ((y - 49) * i) / 20,
        1,
        2,
        "#938777",
      );
    r(x - 4, y - 2, 8, 4, "#cd7869");
    r(x - 2, y - 4, 4, 8, "#e1ad75");
  }
  if (m.moment === "recital" || m.moment === "gala") {
    for (let i = 0; i < 4; i++) {
      const y = 30 - ((t * 6 + i * 4) % 17);
      r(c - 20 + i * 8, y, 3, 2, "#f2d69e");
      r(c - 18 + i * 8, y - 3, 1, 4, "#f2d69e");
    }
  }
  return true;
}
