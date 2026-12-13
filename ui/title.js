const glyph = {
  О: ["011110", "110011", "110011", "110011", "110011", "110011", "011110"],
  Д: ["001110", "011110", "011010", "011010", "011010", "111111", "100001"],
  Н: ["110011", "110011", "110011", "111111", "110011", "110011", "110011"],
  А: ["011110", "110011", "110011", "111111", "110011", "110011", "110011"],
  И: ["110011", "110011", "110111", "111111", "111011", "110011", "110011"],
  З: ["011110", "110011", "000011", "001110", "000011", "110011", "011110"],
  М: ["110011", "111111", "111111", "110011", "110011", "110011", "110011"],
  Л: ["001111", "011011", "011011", "011011", "011011", "110011", "110011"],
  Р: ["111110", "110011", "110011", "111110", "110000", "110000", "110000"],
  В: ["111110", "110011", "110011", "111110", "110011", "110011", "111110"],
};
function lettering(word) {
  let x = 0;
  const cmd = [];
  for (const char of word) {
    if (char === " ") {
      x += 4;
      continue;
    }
    glyph[char].forEach((row, y) =>
      [...row].forEach((v, i) => {
        if (v === "1") cmd.push("M" + (x + i) + " " + y + "h1v1h-1z");
      }),
    );
    x += 7;
  }
  return `<svg viewBox="0 0 ${x - 1} 7" aria-hidden="true" shape-rendering="crispEdges" fill="currentColor"><path d="${cmd.join("")}"/></svg>`;
}
export const globeMark = `<svg viewBox="0 0 24 24" shape-rendering="crispEdges" fill="none" aria-hidden="true"><path fill="#263c54" d="M7 1h10v2h4v4h2v10h-2v4h-4v2H7v-2H3v-4H1V7h2V3h4z"/><path fill="#70bcd1" d="M7 3h10v2h3v3h1v8h-2v3h-3v2H8v-2H5v-4H3V8h2V5h2z"/><path fill="#a8d578" d="M7 4h7v3h-3v3H7v3H5v-3H3V8h2V5h2zm5 7h4v2h3v3h-3v3h-3v-4h-2v-3zm6-7h2v4h-3V6h1z"/><path fill="#faf1ba" d="M7 4h5v2H8v2H5V6h2z"/><path fill="#4585a8" d="M4 14h2v3h3v2h5v2H8v-2H5v-3H4z"/></svg>`;
const star = '<svg width="16" height="16" viewBox="0 0 9 9" aria-hidden="true" shape-rendering="crispEdges"><path fill="currentColor" d="M4 0h1v3h1v1h3v1H6v1H5v3H4V6H3V5H0V4h3V3h1z"/></svg>';
export function titleScreen(logo, icon) {
  return `<section class="title-world">
    <canvas id="title-art" aria-label="Семья с собакой идёт по тропе среди гор на закате"></canvas>
    <div class="sky-head">
      <div class="sky-brand">${globeMark}${logo}</div>
      <div class="sky-genre">Симулятор жизни</div>
    </div>
    <div class="title-center">
      <h1 class="pixel-head" aria-label="Одна из миллиардов">
        <span class="title-line"><i>${star}</i>${lettering("ОДНА ИЗ")}<i>${star}</i></span>
        ${lettering("МИЛЛИАРДОВ")}
      </h1>
      <p>Где вы родитесь и кем станете?</p>
      <div class="title-buttons">
        <button class="cartridge start" data-do="new">${icon("play", 20)}Начать новую жизнь</button>
        <button class="cartridge history" data-do="archive">${icon("book", 20)}Прожитые жизни</button>
      </div>
    </div>
    <div class="world-foot">
      <div><span class="world-dot"></span><span>Родилось с открытия <b id="birth-counter">0</b></span></div>
      <span class="world-scope">${icon("globe", 16)} 217 стран и территорий</span>
    </div>
  </section>`;
}
