import { worldNote } from "./world-note.js";
import { placeKind } from "../game/relocation.js";
import { drawStill, drawPortrait } from "../art/scene.js";
import { icon } from "./icons.js";
import { COUNTRIES } from "../data/countries.js";
import { jobName } from "../game/employment.js";
import { ageText } from "../game/people.js";
import { player, age, annualBudget, worth } from "../game/simulation.js";
import { areaName } from "../game/birthplace.js";
import { currentCity } from "../game/lifeline.js";

const safe = (x) =>
  String(x ?? "").replace(
    /[&<>"']/g,
    (ch) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        ch
      ],
  );
const loc = (code) => COUNTRIES.find((c) => c.code === code)?.name ?? code;
import { money as cash, moneyText } from "./money.js";
export function peersView(s) {
  return `<p class="sheet-intro">Эти четверо родились в одну секунду с героем. Откройте карточку, чтобы увидеть работу, семью и события жизни каждого.</p>${peerCards(s)}`;
}
export function peerCards(s) {
  return `<div class="peer-grid">${s.peers
    .map((p, i) => {
      const who = player(p);
      return `<button data-do="peer" data-value="${i}" class="peer-card"><div class="peer-picture"><canvas data-peer-scene="${i}" aria-hidden="true"></canvas></div><div class="peer-copy"><div class="event-label">${safe(currentCity(p))} · ${safe(loc(p.country))}</div><h2>${safe(who.name + " " + who.surname)}</h2><p>${p.dead ? "Жизнь завершена" : age(p) < 16 ? "Растёт в семье" : safe(jobName(p))} · ${ageText(age(p))}</p><small>${safe(p.log[0].title)} ${icon("right", 12)}</small></div></button>`;
    })
    .join("")}</div>`;
}
export function peerDetail(s, p) {
  const who = player(p),
    events = p.log.filter((e) => e.owner === p.active);
  return `<div class="replay-still"><canvas data-one-peer></canvas></div><p class="bio-place">${safe(currentCity(p))}${who.birthArea === "rural" ? " · окрестности" : ""}, ${safe(loc(p.country))} · ${ageText(age(p))}</p>${who.birthArea ? '<p class="field-note">При рождении · ' + areaName(who.birthArea) + "</p>" : ""}<div class="record-numbers"><div><small>Род занятий</small><b>${safe(jobName(p))}</b></div><div><small>${age(p) < 18 ? "Капитал семьи" : "Личный капитал"}</small><b>${cash(worth(p))}</b></div><div><small>Зарплата героя в год</small><b>${cash(annualBudget({ ...p, world: s.world }).pay)}</b></div></div><h3>Семья</h3><p>${safe(p.people[who.partner]?.name ? "Партнёр · " + p.people[who.partner].name : "Партнёра нет")} · Детей: ${Object.values(p.people).filter((child) => child.parents.includes(who.id)).length}</p><h3>Своя история</h3><div class="life-history" tabindex="0">${events.map((e) => `<div class="archive-line"><b>${e.year}${e.month == null ? "" : " · " + (e.month + 1) + "-й мес."}</b><span>${safe(e.title)}<small>${safe(moneyText(e.text))}</small>${worldNote(e.fact, safe)}</span></div>`).join("")}</div>`;
}
export function peerModel(p) {
  const me = player(p);
  return {
    age: age(p),
    gender: me.gender,
    seed: me.seed,
    country: p.country,
    terrain: p.city?.terrain,
    settlement: placeKind(p.city),
    standard: p.livingStandard,
    education: me.education?.track,
    era: p.era,
    housing: p.housing,
    companions: [...me.parents, me.partner]
      .filter((id) => p.people[id]?.died === null)
      .slice(-2)
      .map((id) => ({ ...p.people[id], age: age(p, p.people[id]) })),
  };
}
export function archiveView(rows) {
  const live = rows.filter((r) => r.end === null),
    done = rows.filter((r) => r.end !== null);
  const list = (records) =>
    records
      .map(
        (r) =>
          `<button class="shelf-item" data-do="${r.end === null ? "resume" : "record"}" data-value="${safe(r.id)}"><canvas class="shelf-portrait" data-record-face="${safe(r.id)}"></canvas><span><b>${safe(r.name)}</b><small>${safe(r.city)} · ${safe(loc(r.country))} · ${r.year}${r.end ? "–" + r.end : ""}</small></span><em>${r.end === null ? "Продолжить" : "Открыть альбом"} ${icon("right", 13)}</em></button>`,
      )
      .join("");
  return `<div class="peer-intro"><div class="groups"><button class="outline" data-do="transfer">${icon("down", 14)} Перенос</button><button class="outline" data-do="memorial">${icon("candle", 16)} Мемориал</button></div></div>${live.length ? `<h2 class="shelf-title">Можно продолжить</h2><div class="shelf">${list(live)}</div>` : ""}<h2 class="shelf-title">Завершённые истории</h2><div class="shelf">${done.length ? list(done) : '<div class="shelf-empty">Здесь появятся альбомы после завершения жизни.</div>'}</div>`;
}
export function drawRecords(root, rows) {
  for (const c of root.querySelectorAll("[data-record-face]")) {
    const r = rows.find((r) => r.id === c.dataset.recordFace);
    if (r)
      drawPortrait(c, {
        age: r.age,
        seed: r.seed,
        gender: r.gender,
        country: r.country,
      });
  }
}
export function recordView(r, i) {
  const frame = r.album[i];
  return `<div class="peer-intro"><div><h1>${safe(r.name)}</h1><p>${r.year} — ${r.end ?? "…"} · ${safe(r.city)}${r.area === "rural" ? " · сельские окрестности" : ""} · ${safe(loc(r.country))}</p></div></div><div class="record-grid"><section class="card"><div class="film-frame"><canvas id="film-image"></canvas><b id="film-label">${frame.year} · ${safe(frame.label)}</b></div><div class="film-controls"><button class="outline" data-do="film-prev" aria-label="Предыдущий кадр">${icon("left", 17)}</button><button class="outline" data-do="film-play" id="film-play">${icon("play", 16)}Смотреть фильм</button><button class="outline" data-do="film-next" aria-label="Следующий кадр">${icon("right", 17)}</button><input type="range" min="0" max="${r.album.length - 1}" value="${i}" id="film-slider" aria-label="Кадр жизни"></div></section><section class="card panel-pad"><h2>Жизнь в цифрах</h2><div class="record-numbers"><div><small>Возраст</small><b>${ageText(r.age)}</b></div><div><small>Потомков в живых</small><b>${r.heirs}</b></div><div><small>${r.age < 18 ? "Капитал семьи" : "Личный капитал"}</small><b>${cash(r.cash)}</b></div><div><small>Пережили героя</small><b>${r.peers.filter((p) => !p.dead || p.age > r.age).length} из 4 ровесников</b></div></div><p class="muted">${safe(r.career ?? "")}${r.employer ? " · " + safe(r.employer) : ""}</p><p class="muted">Последний годовой заработок — ${cash(r.salary)}. Базовый доход в стране — ${cash(r.baseIncome)}. Заработок достиг базового дохода ${r.worldBelow} из ${r.worldCount} территорий.</p><p class="muted">${r.dream ? "Мечта: " + safe(r.dream) + (r.dreamDone ? " · исполнилась." : ".") : ""}</p>${r.state && r.end !== null ? `<button class="primary" data-do="resume" data-value="${safe(r.id)}">Продолжить за наследника</button>` : ""}<div class="groups"><button class="outline" data-do="card">${icon("down", 16)} Сохранить открытку</button><button class="outline" data-do="memorial-add">${icon("candle", 16)} Оставить в мемориале</button></div></section></div><section class="card full-card album-log"><h2>Летопись жизни</h2><div class="life-history" tabindex="0">${r.log.map((e) => `<div class="archive-line"><b>${e.year}${e.month == null ? "" : " · " + (e.month + 1) + "-й мес."}</b><span>${safe(e.title)}<small>${safe(moneyText(e.text))}</small>${worldNote(e.fact, safe)}</span></div>`).join("") || '<p class="muted">В альбоме остались ежегодные кадры.</p>'}</div></section>`;
}
export function paintFilm(r, i) {
  const c = document.querySelector("#film-image");
  if (!c) return;
  const frame = r.album[i];
  drawStill(c, frame.model);
  document.querySelector("#film-label").textContent =
    frame.year + " · " + frame.label;
  document.querySelector("#film-slider").value = i;
}
