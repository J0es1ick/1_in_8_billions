const lines = {
  play: "M7 4l12 8-12 8z",
  pause: "M6 4h4v16H6z M14 4h4v16h-4z",
  left: "M15 5l-7 7 7 7",
  candle: "M8 11h8v10H8z M12 11V8 M12 2q-6 6 0 6t0-6z M5 21h14",
  tree: "M12 4v6m-7 5v-4h14v4M2 16h6v4H2zm14 0h6v4h-6zM9 2h6v4H9z",
  globe:
    "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z M3 12h18 M12 3c-5 5-5 13 0 18 5-5 5-13 0-18z",
  book: "M3 4h5c2 0 3 1 4 2 1-1 2-2 4-2h5v14h-5c-2 0-3 1-4 2-1-1-2-2-4-2H3z M12 6v14",
  sound: "M3 9h4l5-4v14l-5-4H3z M15 8q5 4 0 8m3-11q8 7 0 14",
  mute: "M3 9h4l5-4v14l-5-4H3z M16 9l5 6m0-6-5 6",
  settings:
    "M9 3h6l.5 2.8 2.3 1.3 2.6-1 2 4-2.1 1.7v2.5l2.1 1.7-2 3.8-2.8-.9-2.2 1.2L15 22H9l-.6-2.8-2.2-1.3-2.6 1-2-3.9L4 13.3v-2.6L1.6 9l2-3.7 2.7.9 2.1-1.3z M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0z",
  calendar: "M3 6h18v15H3z M3 10h18 M7 3v5m10-5v5",
  chev: "M7 10l5 5 5-5",
  right: "M9 5l7 7-7 7",
  arrow: "M4 12h15m-6-6 6 6-6 6",
  pin: "M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0z M14 10a2 2 0 1 1-4 0 2 2 0 0 1 4 0z",
  expand: "M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5",
  user: "M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0z M4 21v-2q0-5 8-5t8 5v2",
  heart: "M3 9C3 3 10 3 12 8c2-5 9-5 9 1 0 4-5 7-9 11-4-4-9-7-9-11z",
  smile: "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z M8 14q4 5 8 0m-8-5h.2m7.6 0h.2",
  star: "m12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z",
  spark: "m12 3 2.1 6.9L21 12l-6.9 2.1L12 21l-2.1-6.9L3 12l6.9-2.1z",
  coin: "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z M14.5 8h-4l-1 2 1 2h3l1.5 2-1 2H9m3-10v2m0 8v2",
  people:
    "M14 7a3 3 0 1 1-6 0 3 3 0 0 1 6 0z M4 20v-2q0-5 7-5t7 5v2 M17 4q5 1 2 6m0 4q3 1 3 5",
  clock: "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z M12 6v6l4 2",
  branch:
    "M7 19V5m0 10 10-6V5 M9 4a2 2 0 1 1-4 0 2 2 0 0 1 4 0zm10 0a2 2 0 1 1-4 0 2 2 0 0 1 4 0z",
  leaf: "M3 20Q5 5 20 3q-1 15-13 15m-4 3L15 9",
  sprout: "M12 21v-9M12 16Q2 16 3 6q10 0 9 10zm0-4q-1-10 9-10 0 10-9 10z",
  hands: "M2 15l5-3 5 1h2q3 2 0 3h-4m5-1 5-3q3-1 1 2l-6 6H8l-5 2",
  brief: "M3 7h18v13H3z M8 7V4h8v3 M3 12q9 5 18 0",
  tool: "M3 18l9-9q-1-7 7-7l-4 5 2 2 5-4q0 8-7 8l-9 9z",
  music: "M9 17V5l11-2v12 M9 17q0 4-4 4t-2-4q2-2 6-1m11-1q0 4-4 4t-2-4q2-2 6-1",
  flask: "M9 3h6m-5 1v6L3 20h18l-7-10V4M7 15h10",
  flag: "M4 22V3q4-2 8 0t8 0v11q-4 2-8 0t-8 0",
  trend: "M2 18l7-7 5 5 8-11 M16 5h6v6",
  shop: "M3 10l2-6h14l2 6-2 3-3-2-4 2-4-2-3 2z M5 13v7h14v-7",
  home: "M2 11l10-9 10 9 M5 10v11h14V10 M10 21v-7h4v7",
  key: "M13 9a5 5 0 1 1 1 5L7 21H3v-4z",
  compass: "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z m-5-4-3 7-5 2 3-7z",
  door: "M4 3h12v18H4z M10 12h2",
  check: "m4 12 5 5L20 6",
  x: "M5 5l14 14m0-14L5 19",
  plus: "M12 4v16M4 12h16",
  info: "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z M12 10v6m0-9v.5",
  sun: "M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0z M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M20 4l-2 2M6 18l-2 2",
  fast: "m3 6 8 6-8 6zm9 0 8 6-8 6z",
  save: "M3 3h15l3 3v15H3zM7 3v6h10V3M7 21v-8h10v8",
  down: "M12 3v12m-5-5 5 5 5-5M3 16v4h18v-4",
  search: "M16 10a6 6 0 1 1-12 0 6 6 0 0 1 12 0zm-2 5 7 7",
  hourglass: "M5 3h14M5 21h14M7 3v3l5 6-5 6v3m10-18v3l-5 6 5 6v3",
  lock: "M5 10h14v11H5z M8 10V7a4 4 0 0 1 8 0v3",
  layers: "m12 3 10 5-10 5L2 8z M2 12l10 5 10-5M2 16l10 5 10-5",
  dice: "M3 3h18v18H3z M7 7h1m8 0h1m-5 5h1m-6 5h1m8 0h1",
  grid: "M3 3h7v7H3zm11 0h7v7h-7zM3 14h7v7H3zm11 0h7v7h-7z",
  feather: "M3 21l12-12M7 17l1-7 8-8 5 5-9 9z",
  wallet: "M3 6h17v14H3z M3 6l15-4v4m-5 6h8v5h-8z",
  moon: "M20 15A9 9 0 0 1 9 3q-7 1-7 9a9 9 0 0 0 18 3z",
};
export const icon = (name, size = 18) =>
  `<svg class="icon" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${lines[name] || lines.spark}"/></svg>`;
const glyphs = {
  wallet: [
    ".....gggg..",
    "..gggGGGg..",
    ".yyyyyyyyy.",
    "yYYYYYYYYYy",
    "yYYYYyyyyyy",
    "yYYYYyWWWyy",
    "yYYYYyyyyyy",
    "yYYYYYYYYYy",
    ".yyyyyyyyy.",
  ],
  people: [
    "..GGG..www..",
    ".GGGGGwwwww.",
    ".GgggGwwwww.",
    "..ggg..www..",
    "............",
    ".GGGGG.rrrr.",
    "GGGGGGgrrrrr",
    "Gggggggrrrrr",
    "ggggggg.rrr.",
  ],
  candle: [
    "....Y....",
    "...YY....",
    "...YYY...",
    "...YWY...",
    "....y....",
    "..wwwww..",
    "..wWWWw..",
    "..wWWWw..",
    "..wWWWw..",
    ".yyyyyyy.",
  ],
  sprout: [
    "...............",
    "..........gggg.",
    ".........ggggg.",
    "........gGGGg..",
    "..ggg..gGGgg...",
    "..gGGgggGg.....",
    "...gGGGgg......",
    "....gggg.......",
    ".......g.......",
    ".......g.......",
    ".....ggggg.....",
  ],
  heart: [
    "...........",
    ".rrr..rrr..",
    "rwwrrrwrrr.",
    "rrrrrrrrrr.",
    ".rrrrrrrr..",
    "..rrrrrr...",
    "...rrrr....",
    "....rr.....",
  ],
  spark: [
    "......g....",
    ".....ggg...",
    ".....gGg...",
    "....ggGgg..",
    ".ggggGGGggg",
    "....ggGgg..",
    ".....gGg...",
    ".....ggg...",
    "......g....",
  ],
  book: [
    "...........",
    ".bbbb.bbbb.",
    "bwwwbbbwwbb",
    "bwbbwbwbwbb",
    "bwbbwbwbwbb",
    "bwwwbwbwwbb",
    ".bbbbbbbbb.",
    ".....b.....",
  ],
  coin: [
    "...yyy....",
    "..yYYyy...",
    ".yYWYYYy..",
    ".yYYyYYy..",
    ".yYYyYYy..",
    ".yYYYYYy..",
    "..yYYyy...",
    "...yyy....",
  ],
  globe: [
    "...bbbb....",
    "..bgggbb...",
    ".bgggbbbb..",
    ".bbbbgggb..",
    ".bbggggbb..",
    "..bbggbb...",
    "...bbbb....",
  ],
  flag: [
    "..y........",
    "..yrrrrrr..",
    "..yrrrrr...",
    "..yrrrrrr..",
    "..y........",
    "..y........",
    ".yyy.......",
  ],
  hour: [
    ".yyyyyyy.",
    "..yWWWy..",
    "..yYYWy..",
    "...yWy...",
    "....y....",
    "...yWy...",
    "..yWYWy..",
    "..yYYYy..",
    ".yyyyyyy.",
  ],
};
const colors = {
  g: "#70c5a0",
  G: "#a4e7b6",
  r: "#ef8a8e",
  w: "#ffe2ca",
  b: "#81aaca",
  W: "#fff0cf",
  y: "#c49359",
  Y: "#f3cd83",
};
export function pixel(type, size = 24) {
  const grid = glyphs[type] || glyphs.spark;
  const cells = [];
  for (let y = 0; y < grid.length; y++)
    for (let x = 0; x < grid[y].length; x++)
      if (colors[grid[y][x]])
        cells.push(
          `<rect x="${x}" y="${y}" width="1" height="1" fill="${colors[grid[y][x]]}"/>`,
        );
  return `<svg class="pixel-icon" aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 ${Math.max(...grid.map((x) => x.length))} ${grid.length}" shape-rendering="crispEdges">${cells.join("")}</svg>`;
}
const letters = {
  В: ["11110", "11001", "11001", "11110", "11001", "11001", "11110"],
  Е: ["11111", "11000", "11000", "11110", "11000", "11000", "11111"],
  Т: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  И: ["11001", "11001", "11011", "11111", "11101", "11001", "11001"],
};
export function wordmark() {
  const paths = [];
  [..."ВЕТВИ"].forEach((letter, i) =>
    letters[letter].forEach((row, y) =>
      [...row].forEach((v, x) => {
        if (v === "1") paths.push(`M${i * 7 + x} ${y}h1v1h-1z`);
      }),
    ),
  );
  return `<svg aria-label="Ветви" role="img" viewBox="0 0 33 7" width="102" height="23" fill="currentColor" shape-rendering="crispEdges"><path d="${paths.join("")}"/></svg>`;
}
