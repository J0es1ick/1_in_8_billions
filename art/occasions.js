import { VISIT_NAMES, paintPlace } from "./places.js";
import { walk, dog, cat, look } from "./people.js";

export const SCENE_NAMES = {
  ...VISIT_NAMES,
  illness: "В больнице",
  checkup: "На обследовании",
  wedding: "Свадьба",
  moving: "Новоселье",
  work: "На работе",
  school: "В классе",
  study: "За занятиями",
  graduation: "Выпускной",
  dog: "Встреча с собакой",
  cat: "Встреча с котёнком",
  child: "Пополнение в семье",
  farewell: "Прощание с близким",
  death: "Памяти героя",
  retirement: "Первый день на пенсии",
};

// Design each set on a 76-pixel-high stage. Snap all edges to the canvas grid.
export function paintOccasion(ctx, m, w, h, time) {
  const type = m.moment;
  if (!SCENE_NAMES[type]) return false;
  if (VISIT_NAMES[type]) return paintPlace(ctx, m, w, h, time);
  const u = h / 76,
    width = w / u,
    mid = width / 2,
    step = Math.min(1, time / 1.6);
  function r(x, y, ww, hh, c) {
    ctx.fillStyle = c;
    const left = Math.round(x * u),
      top = Math.round(y * u);
    ctx.fillRect(
      left,
      top,
      Math.round((x + ww) * u) - left,
      Math.round((y + hh) * u) - top,
    );
  }
  const hero = m.actor ?? m;
  function actor(who, x, feet, size = 1, clock = time) {
    walk(ctx, who, x * u, feet * u, u * size, clock);
  }
  function room(wall, trim, floor) {
    r(0, 0, width, 76, wall);
    r(0, 45, width, 13, trim);
    r(0, 56, width, 2, "#454859");
    r(0, 58, width, 18, floor);
    for (let x = 0; x < width; x += 22) r(x, 70, 1, 6, trim);
  }
  function windowPane(x, y, ww, hh) {
    r(x - 2, y - 2, ww + 4, hh + 4, "#586878");
    r(x, y, ww, hh, "#9ac8d5");
    r(x + 2, y + 2, ww - 4, 4, "#d5e7e1");
    r(x + ww / 2 - 1, y, 2, hh, "#647787");
    r(x, y + hh * 0.55, ww, 1, "#647787");
  }
  function flowers(x, y) {
    for (let i = 0; i < 5; i++) {
      r(x + i * 2, y + (i % 2), 2, 2, i % 2 ? "#cf8197" : "#fce0b0");
      r(x + i * 2, y + 2 + (i % 2), 1, 2, "#688b77");
    }
  }
  if (type === "illness" || type === "checkup") {
    room("#b8d3cd", "#8bb4ad", "#a9b9bc");
    for (let x = mid - 44; x < width; x += 95) windowPane(x, 11, 25, 20);
    for (let x = 0; x < width; x += 8) r(x, 0, 1, 4, "#a1bab6");
    r(mid - 62, 11, 15, 15, "#f5efe2");
    r(mid - 56, 13, 4, 11, "#c66e6a");
    r(mid - 60, 17, 12, 4, "#c66e6a");
    r(mid + 30, 23, 25, 15, "#536574");
    r(mid + 32, 25, 21, 10, "#283e4c");
    for (let i = 0; i < 17; i++) {
      const pulse = (i + Math.floor(time * 6)) % 10;
      r(
        mid + 34 + i,
        30 + (pulse === 3 ? -4 : pulse === 4 ? 2 : 0),
        1,
        pulse === 3 ? 4 : 1,
        "#97dfad",
      );
    }
    r(mid + 41, 38, 2, 17, "#596571");
    if (type === "illness") {
      // The pillow and blanket leave the sleeping patient's face visible.
      r(mid - 15, 42, 13, 5, "#f5eedb");
      const face = look(hero);
      r(mid - 12, 39, 9, 7, face.skin);
      r(mid - 13, 38, 9, 2, face.hair);
      r(mid - 7, 41, 3, 1, "#665356");
      r(mid - 3, 43, 22, 5, "#8ab6ca");
    } else actor(hero, mid + 5, 65, 1.2, 0);
    r(mid - 15, 47, 40, 5, "#edf3e5");
    r(mid - 15, 51, 36, 7, "#8ab6ca");
    r(mid - 17, 55, 45, 4, "#677d8c");
    r(mid - 16, 48, 2, 16, "#677d8c");
    r(mid + 25, 44, 2, 20, "#677d8c");
    r(mid - 13, 62, 4, 3, "#454a52");
    r(mid + 22, 62, 4, 3, "#454a52");
    r(mid + 20, 21, 1, 26, "#647785");
    r(mid + 15, 21, 7, 1, "#647785");
    r(mid + 14, 23, 5, 7, "#e6eee4");
    r(mid + 16, 30, 1, 12, "#f1f1dc");
    actor(
      { seed: 27, age: 42, coat: "#f6f3df", seam: "#95b6b5" },
      mid - 33 + step * 12,
      63,
      1.2,
    );
    r(mid - 29 + step * 12, 50 + Math.sin(time * 4), 5, 6, "#726657");
  } else if (type === "wedding") {
    room("#d8b5b1", "#ae8994", "#ceb59c");
    r(mid - 20, 56, 40, 20, "#b7707c");
    r(mid - 18, 56, 2, 20, "#e8c8a0");
    r(mid + 16, 56, 2, 20, "#e8c8a0");
    for (let x = mid - 35; x <= mid + 35; x += 69) {
      r(x, 17, 5, 39, "#f2debd");
      r(x - 2, 54, 9, 3, "#e9d7bb");
    }
    for (let i = 0; i < 15; i++) {
      const x = mid - 35 + i * 5,
        y = 18 - Math.round(Math.sin((Math.PI * i) / 14) * 7);
      r(x, y, 6, 4, "#72917a");
      if (i % 2 === 0) flowers(x, y - 1);
    }
    const partner = m.partner ??
      m.companions?.find((p) => p.role === "Муж" || p.role === "Жена") ?? {
        seed: hero.seed + 7,
        age: hero.age,
      };
    actor(
      { ...hero, coat: "#f2dfc1" },
      mid - 18 + 12 * step,
      61,
      1.23,
      step < 1 ? time : 0,
    );
    actor(
      { ...partner, coat: "#636784" },
      mid + 19 - 12 * step,
      61,
      1.23,
      step < 1 ? time + 0.4 : 0,
    );
    for (let i = 0; i < 24; i++) {
      const x = mid - 48 + ((i * 19) % 96) + Math.sin(time * 2 + i) * 2;
      r(x, (i * 13 + time * 13) % 62, 2, 1, i % 2 ? "#ffefc6" : "#bf7386");
    }
    flowers(mid - 4, 48 + Math.sin(time * 3));
  } else if (type === "moving") {
    room("#cebb9e", "#a18d77", "#a78c73");
    windowPane(mid - 45, 15, 25, 21);
    r(mid + 14, 13, 23, 45, "#655b62");
    r(mid + 16, 15, 18 - 12 * step, 43, "#a87556");
    for (let i = 0; i < 4; i++) {
      const x = mid - 38 + (i % 2) * 14,
        y = 55 - Math.floor(i / 2) * 10;
      r(x, y, 13, 10, "#be895b");
      r(x + 5, y, 2, 8, "#edcd97");
    }
    actor(hero, mid - 8 + step * 13, 63, 1.2);
    r(mid - 14 + step * 13, 46, 13, 10, "#c99665");
    r(mid - 9 + step * 13, 46, 2, 6, "#f3d5a0");
  } else if (["school", "study", "graduation", "work"].includes(type)) {
    const work = type === "work";
    room(
      work ? "#9dabb8" : "#c8bc9c",
      work ? "#798a9b" : "#9f977c",
      work ? "#a5a4aa" : "#a39381",
    );
    windowPane(mid - 54, 13, 22, 18);
    r(mid - 19, 10, 42, 22, work ? "#526577" : "#6b6555");
    r(mid - 17, 12, 38, 18, work ? "#bbd3d7" : "#537766");
    for (let i = 0; i < 3; i++)
      r(
        mid - 13,
        16 + i * 4,
        5 + ((time * 5 + i * 7) % 19),
        1,
        work ? "#647e94" : "#e2dcb4",
      );
    actor(hero, mid, 64, 1.24, time * 0.5);
    for (let i = 0; i < 3; i++) {
      const x = mid - 41 + i * 30;
      r(x, 53, 24, 3, "#795f57");
      r(x + 2, 56, 2, 8, "#6a5857");
      r(x + 20, 56, 2, 8, "#6a5857");
    }
    r(
      mid - 6 + Math.sin(time * 3) * 2,
      50,
      11,
      3,
      type === "graduation" ? "#efd28a" : "#ece6d1",
    );
  } else if (type === "dog" || type === "cat") {
    room("#a4cbd3", "#87ac91", "#b5bb88");
    for (let x = 4; x < width; x += 16) {
      r(x, 37, 3, 19, "#a58b70");
      r(x, 41, 16, 2, "#b59b7a");
    }
    actor(hero, mid - 9, 63, 1.25, 0);
    const x = mid + 48 - 37 * step;
    (type === "dog" ? dog : cat)(
      ctx,
      x * u,
      (63 - Math.abs(Math.sin(time * 5)) * 2) * u,
      1.3 * u,
      time,
    );
    r(
      mid + 3 + Math.sin(time * 2) * 5,
      54 - Math.abs(Math.sin(time * 4)) * 7,
      3,
      3,
      "#d58155",
    );
  } else if (type === "child") {
    room("#c9bac8", "#aa98ad", "#c7b093");
    windowPane(mid + 18, 13, 23, 24);
    actor(hero, mid - 16, 64, 1.25, time * 0.4);
    const sway = Math.sin(time * 3) * 2;
    r(mid + sway, 48, 24, 10, "#b48768");
    r(mid + 2 + sway, 45, 20, 6, "#e7c8ab");
    r(mid + 6 + sway, 45, 5, 4, "#ce9b78");
    r(mid + 2 + sway, 58, 2, 6, "#8a6757");
    r(mid + 19 + sway, 58, 2, 6, "#8a6757");
  } else if (type === "death" || type === "farewell") {
    room("#434757", "#373d4c", "#535561");
    r(mid - 11, 25, 22, 25, "#92795e");
    r(mid - 9, 27, 18, 21, "#c6b8a0");
    r(mid - 4, 31, 8, 8, "#716571");
    r(mid - 6, 39, 12, 6, "#716571");
    r(mid - 22, 50, 44, 4, "#7f6b62");
    flowers(mid + 9, 48);
    for (let i = 0; i < 7; i++) {
      const x = mid - 27 + i * 8;
      r(x, 54, 3, 6, "#e1d2b6");
      r(x, 51 - Math.round(Math.sin(time * 7 + i)), 2, 3, "#f3bc78");
    }
  } else {
    room("#a5bec9", "#91a895", "#c5b294");
    windowPane(mid + 15, 12, 30, 22);
    actor(hero, mid, 63, 1.25, time * 0.4);
    r(mid + 9, 53, 17, 3, "#916e5e");
    r(mid + 11, 56, 2, 8, "#795c50");
  }
  return true;
}
