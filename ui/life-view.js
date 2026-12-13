import { age, circle, countryOf, player } from "../game/simulation.js";
import { ageText, stage } from "../game/people.js";
import { SPEEDS, currentCity } from "../game/lifeline.js";
import { DIRECTIONS } from "../game/directions.js";
import { PLACES, placeKind } from "../game/relocation.js";
import { jobName } from "../game/employment.js";
import { icon } from "./icons.js";

const metricTypes = [
  ["health", "heart", "Здоровье", "#e88c83"],
  ["joy", "smile", "Счастье", "#efbd69"],
  ["edu", "book", "Знания", "#82a8e4"],
  ["bonds", "people", "Отношения", "#89c5a2"],
  ["rep", "star", "Репутация", "#bd9bd6"],
];
export function heroMetrics(s) {
  const near = circle(s);
  const bonds = near.length
    ? near.reduce((sum, p) => sum + p.bond, 0) / near.length
    : null;
  return metricTypes.map(([key, icon, label, color]) => ({
    icon,
    label,
    color,
    value: key === "bonds" ? bonds : s[key],
  }));
}
export function elapsedMonths(s) {
  return Math.min(11, Math.max(0, Math.floor(s.clock.fraction * 12)));
}
function hud(s, { esc, portrait }) {
  const me = player(s),
    c = countryOf(s),
    years = age(s);
  const nation = /^[A-Z]{2}$/.test(c.iso2)
    ? String.fromCodePoint(
        ...[...c.iso2].map((ch) => 127397 + ch.charCodeAt(0)),
      )
    : "";
  const stats = heroMetrics(s)
    .map(({ label, value, color }) => {
      const n = value == null ? null : Math.round(value);
      return `<div class="hud-stat" data-stat="${label}" style="--stat:${color};--value:${n ?? 0}%" ${n == null ? 'aria-label="Отношения: пока нет близких"' : `role="meter" aria-label="${label}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${n}"`}><div><span>${label}</span><b>${n ?? "—"}</b></div><i class="segment-track" aria-hidden="true"><i></i></i></div>`;
    })
    .join("");
  return `<header class="life-hud"><div class="life-identity"><button class="identity-link" data-do="page" data-value="hero" aria-label="Карточка персонажа · ${esc(me.name)}">${portrait(me)}<span><strong>${esc(me.name + " " + me.surname)}</strong><small><span class="nation-flag" aria-hidden="true">${nation}</span>${esc(c.name)}<i>·</i>${s.year}</small></span></button><div class="hud-age"><div><strong>${years}</strong> ${ageText(years).split(" ")[1]}</div><small><span id="age-months">${elapsedMonths(s)}</span> мес.</small></div></div>
  <div class="year-track segment-track" title="До следующего дня рождения" aria-hidden="true"><i id="year-fill" style="width:${s.clock.fraction * 100}%"></i></div><div class="hud-stats" aria-label="Характеристики персонажа">${stats}</div></header>`;
}
function landscape(s, esc) {
  const p = player(s),
    city = esc(currentCity(s)),
    area = PLACES[placeKind(s.city)];
  return `<section class="life-stage" aria-label="Сцена жизни"><div class="scene live-scene"><canvas id="landscape" aria-label="Место жительства и близкие героя"></canvas><span class="scene-event-label" role="status" hidden></span><button class="place-tag" data-do="country" data-value="${esc(s.country)}">${icon("pin", 13)}<span>${city} · ${area}</span><i></i><span>${esc(jobName(s))}</span></button><button class="hero-target" data-do="page" data-value="hero" aria-label="Открыть персонажа · ${esc(p.name + " " + p.surname)}"></button></div></section>`;
}
const focusTopics = {
  curiosity: ["Учёба", "Общение"],
  people: ["Друзья", "Отношения"],
  health: ["Здоровье", "Отдых"],
  craft: ["Ремесло", "Практика"],
  art: ["Творчество", "Практика"],
  science: ["Знания", "Исследования"],
  lead: ["Репутация", "Общение"],
  independence: ["Учёба", "Карьера"],
  company: ["Знания", "Деловой опыт"],
  employment: ["Опыт", "Карьера"],
  kin: ["Отношения", "Семья"],
};
function focusCard(s, esc) {
  const chosen = DIRECTIONS.filter((d) => s.directions?.includes(d.id));
  const title = chosen.length
    ? chosen.map((d) => d.name).join(" · ")
    : age(s) < 5
      ? stage(age(s))
      : "Вектор развития";
  const topics = [
    ...new Set(chosen.flatMap((d) => focusTopics[d.id] ?? [])),
  ].slice(0, 3);
  const caption = topics.length
    ? '<span class="focus-topics">' +
      topics
        .map((t) => "<span>" + esc(t) + ' <i aria-hidden="true">↗</i></span>')
        .join("") +
      "</span>"
    : age(s) < 5
      ? "Первые интересы появятся в 5 лет"
      : "Выбрать интересы героя";
  return `<button class="life-focus" data-do="lifeVectors"><span class="focus-symbol">${icon(chosen[0]?.icon ?? (age(s) < 5 ? "sprout" : "compass"), 23)}</span><span class="focus-copy"><strong>${esc(title)}</strong><small>${caption}</small></span>${icon("chev", 19)}</button>`;
}
function momentCard(s, title, esc) {
  if (!title) return "";
  const lead = s.awaitingBirthStart
    ? "История рождения"
    : s.dead
      ? "Глава завершена"
      : s.gate
        ? "Тебя ждёт решение"
        : "Событие года";
  return `<button class="pending-moment" data-do="page" data-value="${s.awaitingBirthStart ? "birth" : "decision"}"><span class="moment-icon" aria-hidden="true">${s.dead ? "✦" : "?"}</span><span><strong>${lead}</strong><small>${esc(title)}</small></span><span class="moment-open">Открыть ${icon("right", 12)}</span></button>`;
}
function dockButton(action, value, name, glyph) {
  return `<button class="dock-item" data-do="${action}" data-value="${value}" title="${name}" aria-label="${name}">${icon(glyph, 20)}<span>${name}</span></button>`;
}
function dock(s, auto) {
  const state = s.dead
    ? "Жизнь завершена"
    : s.gate && !auto
      ? "Ожидает решения"
      : s.clock.paused
        ? "На паузе"
        : "Время идёт";
  const pause = s.clock.paused ? "Продолжить время" : "Пауза";
  const speeds = SPEEDS.map(
    (x) =>
      `<option value="${x}" ${s.clock.speed === x ? "selected" : ""}>${x}×</option>`,
  ).join("");
  return `<footer class="life-dock"><nav class="dock-links" aria-label="Разделы жизни">${dockButton("balance", "", "Кошелёк", "wallet")}${dockButton("page", "dynasty", "Семья", "people")}${dockButton("page", "peers", "Ровесники", "globe")}</nav><div class="dock-playback" aria-label="Время"><label class="speed-select"><select data-change="life-speed" aria-label="Скорость времени"${s.dead ? " disabled" : ""}>${speeds}</select>${icon("chev", 12)}</label><button class="pause-key" data-do="pause" aria-label="${pause}" title="${pause}" ${s.dead ? "disabled" : ""}>${s.clock.paused ? icon("play", 25) : '<i class="pause-bars" aria-hidden="true"></i>'}</button><button class="fast-key" data-do="speed" data-value="${SPEEDS[Math.min(SPEEDS.length - 1, SPEEDS.indexOf(s.clock.speed) + 1)]}" aria-label="Ускорить время" title="Ускорить время" ${s.dead || s.clock.speed === SPEEDS.at(-1) ? "disabled" : ""}>${icon("fast", 22)}</button></div><span class="dock-status" id="clock-status">${state}</span><button class="menu-key" data-do="settings" aria-label="Настройки" title="Настройки"><i aria-hidden="true"></i></button></footer>`;
}
export function lifeScreen(s, { esc, portrait, log, pending, auto }) {
  const links = [
    ["journal", "Поиск", "search"],
    ["map", "Карта", "globe"],
    ["survival", "Выживание", "heart"],
  ];
  const shortcuts = links
    .map(
      ([id, label, glyph]) =>
        '<button data-do="page" data-value="' +
        id +
        '">' +
        icon(glyph, 14) +
        "<span>" +
        label +
        "</span></button>",
    )
    .join("");
  return `<div class="life-screen">${hud(s, { esc, portrait })}${landscape(s, esc)}${focusCard(s, esc)}<section class="live-journal" aria-label="Летопись"><div class="lens-tabs"><h1>Летопись</h1><nav aria-label="Обзор жизни">${shortcuts}</nav></div><div class="journal-sheet"><div class="lens-pane">${log()}</div>${momentCard(s, pending, esc)}</div></section>${dock(s, auto)}</div>`;
}
