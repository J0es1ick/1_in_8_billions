import { relativeJob, jobName } from "../game/employment.js";
import { COUNTRIES } from "../data/countries.js";
import { areaName, cityLabel } from "../game/birthplace.js";
import { householdProfile } from "../game/household.js";
import { age, player } from "../game/simulation.js";
import { ageText } from "../game/people.js";
import { icon } from "./icons.js";
import { money } from "./money.js";

const countries = new Map(COUNTRIES.map((c) => [c.code, c.name]));
export function birthAddress(p) {
  const country = countries.get(p.birthplace) ?? p.birthplace ?? "";
  return [
    p.birthCity,
    p.birthArea === "rural" ? "сельские окрестности" : "",
    country,
  ]
    .filter(Boolean)
    .join(" · ");
}
export function relativeOccupation(s, p) {
  if (p.id === s.active) return jobName(s);
  return (
    p.lastOccupation ??
    relativeJob(s, p)?.title ??
    (age(s, p) < 6
      ? "Растёт в семье"
      : age(s, p) < 18
        ? "Учится"
        : age(s, p) >= 65
          ? "На пенсии"
          : "Без работы")
  );
}
export function rootsPanel(s, { esc, d, portrait }) {
  const me = player(s),
    parents = me.parents.map((id) => s.people[id]).filter(Boolean);
  const relative = (p, role) =>
    `<button class="relative" ${d("person", p.id)}>${portrait(p)}<span><small>${role}</small><strong>${esc(p.name + " " + p.surname)}</strong><em>${p.died === null ? (p.gender === "f" ? "Жива" : "Жив") + " · " + ageText(age(s, p)) : (p.gender === "f" ? "Умерла" : "Умер") + " в " + p.died + " г."}</em>${me.parents.includes(p.id) && p.died === null ? "<em>" + relativeOccupation(s, p) + "</em>" : ""}</span></button>`;
  const siblings = Object.values(s.people).filter(
    (p) => p.id !== me.id && p.parents.some((id) => me.parents.includes(id)),
  );
  const family = parents
    .map((p) => {
      const grandparents = p.parents.map((id) => s.people[id]).filter(Boolean);
      return `<div class="kin-branch">${relative(p, p.gender === "f" ? "Мама" : "Папа")}<div class="grandparents">${grandparents.map((g) => relative(g, g.gender === "f" ? "Бабушка" : "Дедушка")).join("") || "<small>Сведений о старшем поколении нет.</small>"}</div></div>`;
    })
    .join("");
  return `<section class="card origins-card" id="origins" tabindex="-1"><div class="subhead"><h2 class="panel-title">${icon("tree", 17)}Происхождение и семья</h2><span class="year-tag">${me.born}</span></div><div class="origin-facts"><div>${icon("pin", 18)}<span><small>${cityLabel(me.birthArea)}</small><b>${esc(me.birthCity ?? "Неизвестен")}</b><em>${esc(countries.get(me.birthplace) ?? "")}</em></span></div><div>${icon(me.birthArea === "rural" ? "leaf" : "home", 18)}<span><small>При рождении</small><b>${areaName(me.birthArea)}</b><em>${s.generation > 1 ? "Истоки династии" : "Семья при рождении"} · ${esc(s.origin.toLocaleLowerCase("ru"))}</em></span></div></div><div class="kin-columns">${family || "<p>Сведения о родителях отсутствуют.</p>"}</div>${siblings.length ? `<h3 class="siblings-title">Братья и сёстры</h3><div class="kin-columns">${siblings.map((p) => relative(p, p.gender === "f" ? "Сестра" : "Брат")).join("")}</div>` : ""}</section>`;
}
function percentage(n) {
  if (n < 1) return "&lt;1%";
  if (n >= 99) return "&gt;99%";
  return Math.round(n) + "%";
}
export function standardOfLiving(s, { row, esc }) {
  const h = householdProfile(s),
    pos = h.position,
    ref = h.ref;
  if (age(s) >= 18) {
    return (
      '<div class="local-standing"><div class="standing-heading">' +
      icon("globe", 14) +
      "<strong>Положение в стране</strong><span>" +
      esc(h.country.name) +
      "</span></div>" +
      row("Личный доход в год", money(h.personal)) +
      row("Ориентир на человека", money(h.base)) +
      row(
        "По личному капиталу",
        pos.rank === null
          ? "Нижняя группа"
          : "Выше, чем у " + percentage(pos.rank) + " взрослых",
      ) +
      '<p class="field-note">Игровая оценка по доходу на человека и распределению капитала среди взрослых.</p></div>'
    );
  }
  const gap = Math.round(Math.abs(1 - h.ratio) * 100);
  const ratio = gap
    ? "На " +
      gap.toLocaleString("ru") +
      "% " +
      (h.ratio > 1 ? "выше" : "ниже") +
      " ориентира"
    : "На уровне ориентира";
  const rank =
    pos.rank === null
      ? pos.upper === null
        ? "Нет взрослых для сравнения"
        : "В нижней группе · до " + Math.ceil(pos.upper) + "%"
      : "Выше, чем у " + percentage(pos.rank) + " семей";
  const source =
    ref.source === "country"
      ? "Данные страны"
      : ref.source === "region"
        ? "Региональная оценка"
        : "Оценка по мировому справочнику";
  const historical =
    s.era !== "present"
      ? " Ориентиры капитала пересчитаны в масштаб доходов игровой эпохи."
      : "";
  return `<div class="local-standing"><div class="standing-heading">${icon("globe", 14)}<strong>Уровень жизни</strong><span>${esc(h.country.name)}</span></div>${row("Доход на человека в семье", money(h.personal) + " / год")}${row("Ориентир по стране на человека", money(h.base) + " / год")}<p class="standing-ratio">${ratio}</p><div class="wealth-rank"><small>По чистому капиталу</small><strong>${rank}</strong>${pos.rank === null ? "" : `<div class="rank-track" aria-hidden="true"><i style="left:${Math.min(99, Math.max(1, pos.rank))}%"></i></div>`}<small>Семьи с таким же числом взрослых · оценка${ref.source === "country" ? "" : " по " + (ref.source === "region" ? "региону" : "мировым данным")}</small></div><details id="standing-method"><summary>Как считается сравнение</summary><p>Семейный доход разделён на число членов домохозяйства (${h.size.people}). Ориентир — ${h.baseYear ? "ВНД на человека, " + h.baseYear + " год" : "оценка ВНД на человека"}${s.era === "future" ? ", с поправкой игровой эпохи" : ""}.</p>${h.gini ? `<p>По оценке на основе ВНД и индекса Джини за ${h.gini.year} год, доход на человека ниже вашего примерно у ${percentage(h.incomeRank)} семей.</p>` : ""}<p>Капитал — деньги, вложения, собственное жильё и доля в бизнесе за вычетом долгов. Взрослых в семье — ${h.size.adults}.${h.size.adults ? " На взрослого приходится " + money(h.perAdult) + "." : ""}</p><p>${source} · Global Wealth Databook, ${ref.year} г. ${ref.source === "country" ? "Данные о взрослых служат приближением для семей с тем же числом взрослых. Место между опубликованными границами рассчитано игрой." : "В справочнике нет местного распределения. Игра использует типичное для стран-аналогов отношение капитала к доходу."}${historical}</p></details></div>`;
}
