import { personalView, resolvePersonal } from "../game/pastimes.js";
import { random } from "../game/simulation.js";
import { worldNote } from "./world-note.js";
import { standardOfLiving } from "../game/education.js";
import { dialogNavigator } from "./dialogs.js";
import { lifeScreen, elapsedMonths } from "./life-view.js";
import { moving } from "./moving.js";
import { PLACES, placeKind } from "../game/relocation.js";
import {
  expenses,
  adulthoodPanel,
  careerSummary,
  businessDecision,
  payoutPanel,
  purchasePanel,
  shoppingEvent,
  launchFields,
} from "./management.js";
import {
  defaultPlan,
  setSpending,
  canEditSpending,
  applySpendingPlan,
  buyPurchase,
  usePurchase,
  healthLimit,
  ageWear,
} from "../game/living.js";
import { startSearch, pendingSearch, SEARCH_TYPES } from "../game/shopping.js";
import { payOwner, firmInCity } from "../game/business.js";
import {
  gradeSalary,
  relativeJob,
  vacancy,
  jobForAction,
  hireChance,
} from "../game/employment.js";
import { maritalStatus } from "../game/relationships.js";
import {
  resumeDecisions,
  chooseIndependence,
  choosePromotion,
  chooseBusiness,
} from "../game/lifeline.js";
import { birthAddress, relativeOccupation } from "./character.js";
import {
  paintGlobe,
  showCountryReel,
  chanceText,
  ruleText,
} from "./birth-reveal.js";
import { previewChoice } from "../game/preview.js";
import { DIRECTIONS, setDirection } from "../game/directions.js";
import {
  money,
  moneyText,
  salaryMoney,
  currencyField,
  setCurrency,
  rateNote,
} from "./money.js";
import { manageHome } from "../game/real-estate.js";
import { property, sharedProperty, rentalPanel } from "./property.js";
import { exportAlbums, importAlbums, saveCard } from "./keepsakes.js";
import { memorialBook, addMemorial, lightCandle } from "./memorial.js";
import { COUNTRIES, PAST_YEAR, SNAPSHOT_YEAR } from "../data/countries.js";
import { mountScene, drawPortrait } from "../art/scene.js";
import { fetchSnapshot } from "../game/world-data.js";
import { citiesFor } from "../data/cities.js";
import { countrySocial } from "../data/social.js";
import { presentCrossroad, resolveCrossroad } from "../game/crossroads.js";
import { turningPoint } from "../game/turning-points.js";
import {
  chooseTurn,
  finishPurchaseSearch,
  startLife,
  prepareLife,
  sceneModel,
  currentCity,
  elapse,
  SPEEDS,
  DREAMS,
  chooseDream,
  answer,
  acceptOffer,
  automaticChoice,
  chooseYearEvent,
  continueFamily,
  growFamily,
  nameHeir,
  heirsFor,
  recordOf,
} from "../game/lifeline.js";
import { drawStill } from "../art/scene.js";
import { putRecord, listRecords } from "./archive.js";
import {
  archiveView,
  recordView,
  peersView,
  peerDetail,
  peerModel,
  drawRecords,
  paintFilm,
} from "./chronicles.js";
import { titleScreen } from "./title.js";
import { icon, pixel, wordmark } from "./icons.js";
import { ERAS, HOUSING, chapter, ageText } from "../game/people.js";
import {
  FORMAT,
  descendants,
  parenthoodReason,
  addLog,
  player,
  birthPool,
  countryOf,
  statistics,
  demographics,
  age,
  relationship,
  baseIncome,
  annualBudget,
  currentStory,
} from "../game/simulation.js";

const main = document.querySelector("#main"),
  header = document.querySelector("#header"),
  dlg = document.querySelector("#dialog");
const windows = dialogNavigator(
  dlg,
  () => {
    lastTick = performance.now();
    if (page === "life") scene?.update(model());
  },
  () => viewRevision,
);
const KEY = "vetvi.life.v1",
  PREF = "vetvi.preferences.v1";
function read(key) {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
}
const WORLD = "vetvi.world.v1";
let newest = read(WORLD),
  refreshing = false,
  refreshMessage = "";
const dataYear = () =>
  s.era === "past" ? PAST_YEAR : (s.world?.year ?? SNAPSHOT_YEAR);
const previous = read(KEY);
let s =
  previous?.format === FORMAT &&
  previous.people?.[previous.active] &&
  ERAS[previous.era]
    ? prepareLife(previous)
    : null;
let prefs = { sound: false, auto: false, minutes: 10, ...read(PREF) },
  saved = true,
  page = "home",
  viewRevision = 0,
  journalYear = "",
  journalQuery = "",
  scene = null,
  largeScene = null,
  toastTimer,
  eraDraft = "present",
  countryDraft = "",
  query = "",
  journalFilter = "all",
  dynastyFilter = "all";
let gentleDraft = Boolean(prefs.gentle),
  durationDraft = prefs.minutes,
  drawDraft = "births",
  yearDraft = ERAS.present.year,
  archiveRows = [],
  activeRecord = null,
  filmFrame = 0,
  filmTimer = 0,
  archiveBusy = false;
let stopReel = null;
let activeCanvas = null,
  lastTick = performance.now();
const openedAt = Date.now(),
  birthsPerSecond = COUNTRIES.reduce((t, c) => t + c.births, 0) / 31556952;

const validSave = (v) =>
  v?.format === FORMAT && v.people?.[v.active] && ERAS[v.era];

const fmt = new Intl.NumberFormat("ru-RU");
let assetSection = "overview",
  journalOwner = "all",
  walletMode = "personal",
  draftPlan = null,
  expenseTab = "plan",
  catalogGroup = "all",
  formChoice = null,
  moveDraft = null;
const num = (n) => fmt.format(Math.round(n));

const pct = (n) =>
  n.toLocaleString("ru-RU", { maximumFractionDigits: n < 0.01 ? 4 : 2 }) + "%";
const esc = (v) =>
  String(v ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const d = (action, value = "") =>
  `data-do="${action}" data-value="${esc(value)}"`;
const playPages = [
  "life",
  "hero",
  "decision",
  "peers",
  "dynasty",
  "journal",
  "atlas",
  "map",
  "survival",
  "birth",
];

const roman = (n) =>
  n >= 1 && n <= 12
    ? [
        "I",
        "II",
        "III",
        "IV",
        "V",
        "VI",
        "VII",
        "VIII",
        "IX",
        "X",
        "XI",
        "XII",
      ][n - 1]
    : String(n);
function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
    saved = true;
  } catch {
    saved = false;
  }
}
function savePrefs() {
  try {
    localStorage.setItem(PREF, JSON.stringify(prefs));
  } catch {}
}
function toast(msg) {
  const el = document.querySelector("#toast");
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 2200);
}
let audio;
function sound(up = false) {
  if (!prefs.sound) return;
  try {
    audio ??= new (window.AudioContext || window.webkitAudioContext)();
    audio.resume().catch(() => {});
    const t = audio.currentTime;
    [up ? 392 : 330, up ? 587 : 440].forEach((freq, i) => {
      const osc = audio.createOscillator(),
        v = audio.createGain(),
        start = t + i * 0.065;
      osc.type = "sine";
      osc.frequency.value = freq;
      v.gain.setValueAtTime(0.0001, start);
      v.gain.exponentialRampToValueAtTime(0.04, start + 0.012);
      v.gain.exponentialRampToValueAtTime(0.0001, start + 0.12);
      osc.connect(v).connect(audio.destination);
      osc.start(start);
      osc.stop(start + 0.13);
    });
  } catch {}
}

function personModel(p, standard) {
  return {
    seed: p.seed,
    gender: p.gender,
    age: age(s, p),
    country: p.birthplace ?? s.country,
    standard,
    education: p.education?.track,
  };
}
function model() {
  return {
    ...sceneModel(s),
    night: (s.year + (s.city?.name?.length ?? 0)) % 3 === 0,
    covered: dlg.open,
    paused: s.clock.paused || s.dead || Boolean(s.gate) || dlg.open,
    speed: s.clock.speed,
  };
}
const portrait = (p) =>
  `<span class="portrait"><canvas data-portrait="${p.id}" aria-hidden="true"></canvas></span>`;
function portraits(root) {
  if (!s) return;
  const standard = standardOfLiving(s);
  root.querySelectorAll("[data-portrait]").forEach((el) => {
    const p = s.people[el.dataset.portrait];
    if (p)
      drawPortrait(el, {
        ...personModel(p, standard),
        backdrop: el.closest(".life-hud") ? "#2a2d3c" : undefined,
      });
  });
}
const btn = (action, value, ic, title, cls = "outline") =>
  `<button class="${cls}" ${d(action, value)}>${icon(ic, 15)}${title}</button>`;

const row = (k, v) =>
  '<div class="statrow"><span>' + k + "</span><b>" + v + "</b></div>";
const sheetSection = (title, body) =>
  '<section class="sheet-section"><h3>' + title + "</h3>" + body + "</section>";
function birthFacts() {
  const p = player(s),
    draw = p.birthDraw;
  return (
    row("Место рождения", esc(birthAddress(p))) +
    row("Год рождения", p.born) +
    row("Семья при рождении", esc(s.origin)) +
    (draw
      ? row(
          "Как выбрана страна",
          draw.manual ? "Выбрана игроком" : ruleText(draw.rule),
        ) +
        row(
          "Вероятность страны при случайном рождении",
          chanceText(draw.chance),
        )
      : "")
  );
}
function sectionLinks(items) {
  return (
    '<nav class="sheet-links">' +
    items
      .map(
        ([id, label, glyph, detail]) =>
          "<button " +
          d("page", id) +
          ">" +
          icon(glyph, 19) +
          "<span><strong>" +
          label +
          "</strong><small>" +
          detail +
          "</small></span>" +
          icon("right", 14) +
          "</button>",
      )
      .join("") +
    "</nav>"
  );
}
function impactRows(changes) {
  return changes
    .map((c) =>
      row(
        esc(c.label),
        (c.signed && c.value > 0 ? "+" : "") +
          (c.salaryCountry
            ? salaryMoney(c.value, c.salaryCountry)
            : c.money
              ? money(c.value)
              : num(c.value)),
      ),
    )
    .join("");
}
function option(button, kind, value) {
  const preview = previewChoice(s, kind, value);
  if (!preview.lines.length && !preview.changes.length) return button;
  return `<div class="option-card">${button}<details class="choice-preview"><summary>Последствия</summary><div class="impact">${preview.lines
    .filter(Boolean)
    .map(
      (line) =>
        "<p>" +
        esc(
          kind === "dream" && value === "wealth" && line === DREAMS.at(-1).goal
            ? dreamGoal(DREAMS.at(-1))
            : moneyText(line),
        ) +
        "</p>",
    )
    .join("")}${impactRows(preview.changes)}</div></details></div>`;
}
function directions(gate = false) {
  const a = age(s),
    active = s.directions ?? [],
    open = DIRECTIONS.filter((v) => v.age <= a),
    upcoming = DIRECTIONS.filter((v) => v.age > a);
  const last = s.lastTraining;
  return `<div class="direction-panel"><div class="event-label">Развитие · с 5 лет</div><h2>${gate ? "Чем хочется заниматься?" : "Векторы развития"}</h2><p>${a < 5 ? "В пять лет герой сможет выбрать первые занятия." : "Можно выбрать несколько интересов. Герой развивает их по очереди, а новые возможности появляются в летописи."}</p>${open.length ? `<div class="direction-grid">${open.map((v) => `<button class="direction-card ${active.includes(v.id) ? "selected" : ""}" ${d("direction", v.id)} aria-pressed="${active.includes(v.id)}"><span class="direction-icon">${icon(v.icon, 18)}</span><span><b>${v.name}</b><small>${v.effect}</small></span><i aria-hidden="true">${active.includes(v.id) ? "✓" : "+"}</i></button>`).join("")}</div><button class="linkish manual-choice" ${d("direction", "manual")}>${active.length ? "Снять предпочтения" : "Пока без предпочтений"}</button>` : ""}${last?.performed.length ? `<div class="training-note"><strong>Занятия за ${last.year} год</strong>${last.performed.map((x) => `<span>${esc(x.direction)} · ${esc(x.action)}</span>`).join("")}</div>` : ""}${
    upcoming.length
      ? `<details class="upcoming" ${!open.length ? "open" : ""}><summary>Будущие направления</summary>${[
          ...new Set(upcoming.map((v) => v.age)),
        ]
          .map((year) =>
            row(
              "С " + year + " лет",
              upcoming
                .filter((v) => v.age === year)
                .map((v) => v.name)
                .join(", "),
            ),
          )
          .join("")}</details>`
      : ""
  }</div>`;
}
function effectList(delta) {
  const txt = {
    health: "здоровье",
    joy: "счастье",
    edu: "знания",
    rep: "репутация",
    bond: "близость",
    cash: "деньги семьи",
    debt: "долг",
    equity: "стоимость компании",
  };
  return `<div class="chips">${Object.entries(delta)
    .filter(([key, v]) => txt[key] && v)
    .map(
      ([key, v]) =>
        `<span>${v > 0 ? "+" : ""}${["cash", "debt", "equity"].includes(key) ? money(v * baseIncome(s)) : v} · ${txt[key]}</span>`,
    )
    .join("")}</div>`;
}
function eventPanel() {
  if (s.dead) return ending();
  if (s.gate === "personal") {
    const event = personalView(s);
    if (event)
      return (
        '<div class="event"><h2>' +
        esc(event.title) +
        "</h2><p>" +
        esc(event.text) +
        "</p>" +
        factNote(event.fact) +
        '<div class="choices">' +
        event.options
          .map(
            (o) =>
              '<div class="option-card">' +
              (o.locked || o.cost > s.cash
                ? "<strong>" + esc(o.label) + "</strong>"
                : btn(
                    "personalChoice",
                    event.token + "/" + o.id,
                    "branch",
                    esc(o.label),
                    "choice",
                  )) +
              "<p>" +
              esc(o.detail) +
              (o.cost ? " Расход · " + money(o.cost) : "") +
              (o.locked
                ? " Действует добровольное ограничение."
                : o.cost > s.cash
                  ? " Недостаточно личных средств."
                  : "") +
              "</p></div>",
          )
          .join("") +
        "</div></div>"
      );
  }
  if (s.gate === "adulthood") return adulthoodPanel(s, { row, btn });
  if (s.gate === "promotion" && s.promotionOffer) {
    const j = s.contract,
      p = s.promotionOffer;
    return (
      '<div class="event"><div class="event-label">Карьера · ' +
      esc(j.employer) +
      "</div><h2>Предложено повышение</h2>" +
      row("Новая должность", esc(p.title)) +
      row("Текущий оклад в год", money(gradeSalary(baseIncome(s), j))) +
      row(
        "Новый оклад в год",
        money(gradeSalary(baseIncome(s), { ...j, grade: p.grade })),
      ) +
      '<div class="choices">' +
      btn("promoted", "yes", "check", "Принять повышение", "primary") +
      btn("promoted", "no", "right", "Остаться на должности") +
      "</div></div>"
    );
  }
  if (s.gate === "company" && s.company.opportunity)
    return businessDecision(s, { btn, esc, row });
  if (s.gate === "direction")
    return '<div class="event">' + directions(true) + "</div>";
  if (s.gate === "turn" || s.gate === "crossroad") {
    const t = s.gate === "turn" ? turningPoint(s) : presentCrossroad(s);
    return `<div class="event"><div class="event-label">Поворотный момент · ${ageText(age(s))}</div><h2>${esc(t.title)}</h2><p>${esc(t.text)}</p>${factNote(t.fact)}<div class="choices">${t.choices.map(([label], i) => option(btn(s.gate, i, "branch", esc(label), "choice"), s.gate, i)).join("")}</div></div>`;
  }
  if (s.gate === "dream") return dreamPanel();
  if (s.gate === "job") return offerPanel();
  const story = currentStory(s);
  if (
    !s.gate &&
    age(s) > 0 &&
    (!s.outcome ||
      s.log[0].year !== s.year ||
      s.log[0].kind !== "choice" ||
      s.log[0].title !== story.title)
  ) {
    const last = s.log.find((e) => e.owner === s.active && e.kind !== "budget");
    return `<div class="event"><div class="event-label">Сейчас · ${ageText(age(s))}</div><h2>${esc(last?.title ?? "Жизнь продолжается")}</h2><p>${esc(moneyText(last?.text ?? ""))}</p></div>`;
  }
  return `<div class="event"><div class="event-label">${s.gate ? "Время для решения" : age(s) === 0 ? "Первое событие" : "Ваш выбор"}</div><h2>${esc(story.title)}</h2><p>${esc(story.text)}</p>${s.outcome ? `<div class="outcome"><b>${icon("check", 15)}${esc(s.outcome.label)}</b><p>${esc(moneyText(s.outcome.text))}</p>${s.outcome.changes ? '<div class="impact">' + impactRows(s.outcome.changes) + "</div>" : effectList(s.outcome.delta)}</div>` : `<div class="choices">${story.options.map((o, i) => option(`<button class="choice" ${d("choice", i)}>${pixel(o.icon ?? ["heart", "spark", "book"][i % 3], 20)}<span>${esc(o.label)}</span>${icon("right", 13)}</button>`, "choice", i)).join("")}</div>`}</div>`;
}
const dreamGoal = (dream) =>
  dream.id === "wealth"
    ? "Довести личный капитал до " + money(1e6) + "."
    : dream.goal;
function dreamPanel() {
  return `<div class="event"><div class="event-label">Мечта · с 13 лет</div><h2>Кем хочется стать?</h2><p>Выберите мечту. Игра запомнит её, а поступки определят, сбудется ли она.</p><div class="dream-grid">${DREAMS.map((dream) => option(`<button class="action-item" ${d("dream", dream.id)}>${icon(dream.icon, 18)}<span><b>${dream.name}</b><small>${esc(dreamGoal(dream))}</small></span></button>`, "dream", dream.id)).join("")}</div></div>`;
}
function offerPanel() {
  const j = s.offer;
  return `<div class="event"><div class="event-label">Возможность · предложение работы</div><h2>${esc(j.title)}</h2><p>${esc(j.employer)} · ${esc(currentCity(s))}</p>${row("Ставка по контракту в год", salaryMoney(j.salary, s.country))}${row("Контракт", j.stability === "steady" ? "Постоянный" : "Сезонный")}${row("Соцпакет", { health: "Медицинская страховка", training: "Оплата обучения", bonus: "Подъёмные 10%" }[j.benefit])}<div class="choices">${option(btn("job", "yes", "check", "Принять", "primary"), "job", "yes")}${option(btn("job", "no", "right", "Отказаться"), "job", "no")}</div></div>`;
}

function ending() {
  const p = player(s),
    heirs = heirsFor(s);
  return `<div class="ending"><div class="event-label"><i></i>Глава завершена</div><h2>${esc(p.name + " " + p.surname)}</h2><p>${p.born} — ${p.died} · ${ageText(age(s))}. ${heirs.length ? "Выберите, кому перейдут семейные дела и память о ваших решениях." : "Живых потомков не осталось. Эта история завершена."}</p>${btn("recap", "", "book", "Итоги жизни и альбом", "primary")}${heirs.length ? `<div class="flex-grid" style="margin-top:12px">${heirs.map((h) => option(`<button class="person-tile" ${d("inherit", h.id)}>${portrait(h)}<span><strong>${esc(h.name)}</strong><small>${relationship(s, h)} · ${ageText(age(s, h))}</small></span>${icon("arrow", 15)}</button>`, "inherit", h.id)).join("")}</div>` : `<p>${btn("new", "", "sprout", "Начать новую жизнь", "primary")}</p>`}</div>`;
}
function dreamCard() {
  const dream = DREAMS.find((d) => d.id === s.dream);
  return `<section class="card panel-pad"><h2 class="panel-title">${icon("star", 17)}Мечта</h2><p class="section-intro">${dream ? esc(dream.name) + (s.dreamDone ? " · исполнилась" : "") : "В 13 лет можно выбрать свою мечту."}</p>${dream ? `<small class="muted">${esc(dreamGoal(dream))}</small>` : ""}</section>`;
}
function pendingMoment() {
  if (s.awaitingBirthStart) return "Открыть анкету и начать жизнь";
  if (s.dead) return "Итоги жизни и наследники";
  if (s.gate === "personal") return personalView(s)?.title;
  if (s.gate === "choice" || (!s.gate && age(s) === 0 && !s.outcome))
    return currentStory(s).title;
  if (!s.gate && s.yearEvent && !s.yearEvent.resolved) return s.yearEvent.title;
  if (s.gate === "turn") return turningPoint(s)?.title;
  if (s.gate === "crossroad") return presentCrossroad(s)?.title;
  return {
    adulthood: "Как начать самостоятельную жизнь?",
    promotion: "Предложено повышение",
    job: "Предложение работы",
    direction: "Выбрать вектор развития",
    dream: "Выбрать мечту",
    company: s.company.name + " · решение для бизнеса",
  }[s.gate];
}
function life() {
  return lifeScreen(s, {
    esc,
    portrait,
    pending: pendingMoment(),
    auto: prefs.auto,
    log: () =>
      historyFeed(
        s.log.filter((e) => e.owner === s.active),
        false,
      ),
  });
}
function heroPage() {
  return (
    '<div class="sheet-stack">' +
    sheetSection(
      "Происхождение",
      birthFacts() + row("Поколение династии", roman(s.generation)),
    ) +
    dreamCard() +
    (player(s).habits
      ? sheetSection(
          "Привычки и нагрузка",
          row("Рабочая нагрузка", (player(s).habits.load ?? 0) + " / 5") +
            row(
              "Азартные игры",
              player(s).habits.struggling
                ? "Мешают повседневной жизни"
                : player(s).habits.exposure
                  ? "Эпизоды игры"
                  : "Без текущих трудностей",
            ) +
            (player(s).habits.blockedUntil >= s.year
              ? row(
                  "Добровольное ограничение",
                  "До " + player(s).habits.blockedUntil + " г.",
                )
              : ""),
        )
      : "") +
    '<section class="sheet-section">' +
    careerSummary(s, { row, btn, esc }) +
    "</section></div>"
  );
}
function decisionPage() {
  const yearly = !s.gate && !s.dead && s.yearEvent && !s.yearEvent.resolved;
  return (
    '<section class="card decision-sheet" id="decisions">' +
    (yearly ? yearPanel() : eventPanel()) +
    "</section>"
  );
}
function factNote(id) {
  return worldNote(id, esc);
}
function yearPanel() {
  const event = s.yearEvent;
  const notes = {
    pass: "Год продолжится с прежним вектором развития.",
    backToSchool:
      "Герой вернётся в класс, познакомится с одноклассником и продолжит помогать дома. Знания начнут расти, свободного времени станет меньше.",
    plan: "Вы сможете сравнить расходы и их влияние на характеристики перед подтверждением.",
    found:
      "До вложения денег можно выбрать отрасль и увидеть требуемый капитал.",
    move: "До переезда можно выбрать город и увидеть расходы.",
    save: "Часть доступных денег перейдёт на вклад под 1,8% годовых.",
    invest:
      "Часть доступных денег перейдёт в паи, стоимость которых меняется каждый год.",
    withdraw: "Деньги со вклада вернутся на личный счёт.",
    redeem: "Паи будут проданы по текущей стоимости.",
    sharedDeposit: "Часть ваших денег перейдёт в вашу долю семейного резерва.",
    sharedWithdraw:
      "Часть вашей доли семейного резерва вернётся на личный счёт.",
    insurance: s.insured
      ? "Прекратятся ежегодные взносы и покрытие лечения."
      : "Ежегодный взнос составит 2,5% базового дохода, полис покроет 85% стоимости лечения.",
    will: "Выбранный потомок станет наследником по завещанию.",
  };
  return (
    '<div class="event"><div class="event-label">' +
    s.year +
    " · " +
    ageText(age(s)) +
    "</div><h2>" +
    esc(event.title) +
    "</h2><p>" +
    esc(event.text) +
    "</p>" +
    factNote(event.fact) +
    '<div class="choices">' +
    event.choices
      .map((o, i) => {
        const role = jobForAction(o.effect),
          job = role && vacancy(s, role);
        const label = job
          ? job.title + " · " + Math.round(100 * hireChance(s, role, job)) + "%"
          : o.label;
        const button = btn("yearChoice", i, "branch", esc(label), "choice");
        const preview = o.preview ?? notes[o.effect];
        return preview
          ? '<div class="option-card">' +
              button +
              '<details class="choice-preview"><summary>Последствия</summary><p>' +
              esc(preview) +
              "</p></details></div>"
          : option(button, "act", o.effect);
      })
      .join("") +
    "</div></div>"
  );
}

const filterButtons = (items, active, action) =>
  `<div class="groups">${Object.entries(items)
    .map(
      ([k, v]) =>
        `<button class="chip-button ${active === k ? "active" : ""}" ${d(action, k)}>${v}</button>`,
    )
    .join("")}</div>`;
const memoryKey = (e) =>
  e.id != null ? "event:" + e.id : e.year + "|" + e.title + "|" + e.text;
function logScene(entry) {
  if (entry.scene) return entry.scene;
  const legacy = {
    "Пройти обследование": "checkup",
    "Дни восстановления": "illness",
    "Куплено жильё": "moving",
    "Пополнение в семье": "child",
    Прощание: "farewell",
    "Конец главы": "death",
  };
  const type =
    legacy[entry.title] ??
    (entry.title === "Сделать предложение" &&
    entry.text.includes("заключили брак")
      ? "wedding"
      : null);
  if (!type) return null;
  const p = s.people[entry.owner];
  return {
    id: "log-" + entry.id,
    type,
    major: true,
    actor: { seed: p?.seed, gender: p?.gender, age: entry.age },
  };
}
function historyFeed(entries, star = true) {
  const years = new Map();
  for (const e of entries) {
    const key = e.owner + "|" + e.year;
    if (!years.has(key)) years.set(key, []);
    years.get(key).push(e);
  }
  if (!star) {
    return (
      '<div class="life-timeline" data-scroll-history role="region" tabindex="0" aria-label="События жизни по годам">' +
      [...years.values()]
        .map((events) => {
          const e = events[0];
          return (
            '<section class="timeline-year"><div class="age-rail"><span aria-hidden="true"></span><strong>' +
            e.age +
            "</strong><small>" +
            ageText(e.age).split(" ")[1] +
            "</small><time>" +
            e.year +
            '</time></div><div class="year-entries">' +
            events
              .map(
                (item) =>
                  '<article class="timeline-entry" data-entry="' +
                  (item.id ?? "") +
                  '" data-kind="' +
                  esc(item.kind) +
                  '"><i aria-hidden="true"></i><div><strong>' +
                  (item.month == null
                    ? ""
                    : '<small class="entry-month">' +
                      (item.month + 1) +
                      "-й мес.</small> ") +
                  esc(item.title) +
                  "</strong><p>" +
                  esc(moneyText(item.text)) +
                  "</p>" +
                  factNote(item.fact) +
                  (item.id != null && logScene(item)
                    ? btn("sceneReplay", item.id, "play", "Посмотреть сцену")
                    : "") +
                  (item.rentalHome &&
                  !s.dead &&
                  s.awayHomes?.some((h) => h.id === item.rentalHome)
                    ? btn(
                        "rentalHome",
                        item.rentalHome,
                        "home",
                        "Условия аренды",
                      )
                    : "") +
                  (item.shopping &&
                  pendingSearch(s, item.shopping.kind)?.id === item.shopping.id
                    ? btn(
                        "shoppingResume",
                        item.shopping.kind + "/" + item.shopping.id,
                        "right",
                        "Посмотреть предложения",
                      )
                    : "") +
                  (item.source
                    ? '<a href="' +
                      esc(item.source) +
                      '" target="_blank" rel="noopener">Источник</a>'
                    : "") +
                  "</div></article>",
              )
              .join("") +
            "</div></section>"
          );
        })
        .join("") +
      "</div>"
    );
  }
  return (
    '<div class="life-history" data-scroll-history tabindex="0" role="region" aria-label="События жизни по годам">' +
    [...years.values()]
      .map((events) => {
        const first = events[0],
          who = s.people[first.owner];
        return (
          '<div class="history-year"><b>' +
          first.year +
          " · " +
          ageText(first.age) +
          "</b><small>" +
          esc(who?.name) +
          " · событий " +
          events.length +
          "</small></div>" +
          events
            .map(
              (e) =>
                '<article class="archive-line"><span><strong>' +
                esc(e.title) +
                "</strong><small>" +
                esc(moneyText(e.text)) +
                "</small>" +
                factNote(e.fact) +
                "</span>" +
                (e.source
                  ? '<a href="' +
                    esc(e.source) +
                    '" target="_blank" rel="noopener">Источник</a>'
                  : "") +
                (star
                  ? '<button class="small-star" ' +
                    d("star", s.log.indexOf(e)) +
                    ' aria-label="Сохранить воспоминание" aria-pressed="' +
                    s.stars.includes(memoryKey(e)) +
                    '">' +
                    (s.stars.includes(memoryKey(e)) ? "★" : "☆") +
                    "</button>"
                  : "") +
                "</article>",
            )
            .join("")
        );
      })
      .join("") +
    (entries.length ? "" : '<p class="empty">Здесь пока нет записей.</p>') +
    "</div>"
  );
}
function matchingEvents() {
  const term = journalQuery.toLocaleLowerCase("ru").trim();
  if (
    !term &&
    !journalYear &&
    journalFilter === "all" &&
    journalOwner === "all"
  )
    return null;
  return s.log.filter(
    (e) =>
      (!journalYear || e.year === Number(journalYear)) &&
      (journalOwner === "all" || e.owner === journalOwner) &&
      (journalFilter === "all" ||
        (journalFilter === "star"
          ? s.stars.includes(memoryKey(e))
          : e.kind === journalFilter)) &&
      (!term ||
        (e.year + " " + e.title + " " + moneyText(e.text))
          .toLocaleLowerCase("ru")
          .includes(term)),
  );
}
function journalResults() {
  const logs = matchingEvents();
  if (logs === null)
    return '<p class="sheet-empty">Выберите год, поколение или тему. Можно также искать по слову из записи.</p>';
  if (!logs.length)
    return '<p class="sheet-empty">Записей по этим условиям пока нет.</p>';
  return (
    '<p class="sheet-count">Найдено записей · ' +
    logs.length +
    "</p>" +
    historyFeed(logs)
  );
}
function journal() {
  const actors = [...new Set(s.log.map((e) => e.owner))];
  const years = [...new Set(s.log.map((e) => e.year))].sort((a, b) => b - a);
  return (
    '<section class="journal-search"><label class="select-field">Слово в записи<input id="journal-search" type="search" placeholder="Например, переезд" value="' +
    esc(journalQuery) +
    '"></label><div class="sheet-fields"><label class="select-field">Год<select data-change="journalYear"><option value="">Любой год</option>' +
    years
      .map(
        (y) =>
          "<option " +
          (String(y) === journalYear ? "selected" : "") +
          ">" +
          y +
          "</option>",
      )
      .join("") +
    '</select></label><label class="select-field">Чья жизнь<select data-change="journalOwner"><option value="all">Вся династия</option>' +
    actors
      .map(
        (id) =>
          '<option value="' +
          esc(id) +
          '" ' +
          (journalOwner === id ? "selected" : "") +
          ">" +
          esc(s.people[id]?.name + " " + s.people[id]?.surname) +
          "</option>",
      )
      .join("") +
    "</select></label></div>" +
    filterButtons(
      {
        all: "Все события",
        star: "Избранное",
        choice: "Решения",
        career: "Работа и бизнес",
        budget: "Бюджет",
        family: "Семья",
        world: "Мир",
        history: "История",
      },
      journalFilter,
      "journalFilter",
    ) +
    '<div id="journal-results">' +
    journalResults() +
    "</div>" +
    "</section>"
  );
}
function familyTree() {
  const me = player(s);
  const node = (p) =>
    p
      ? `<button class="tree-person ${p.id === s.active ? "tree-me" : ""}" ${d("person", p.id)}>${portrait(p)}<span>${esc(p.name)}<small>${relationship(s, p)}</small></span></button>`
      : "";
  const parents = me.parents.map((id) => s.people[id]).filter(Boolean),
    kids = Object.values(s.people).filter((p) => p.parents.includes(me.id));
  const groups = parents
    .map(
      (parent) =>
        `<div class="tree-family"><div class="tree-pair">${parent.parents.map((id) => node(s.people[id])).join("")}</div><div class="tree-stem"></div>${node(parent)}</div>`,
    )
    .join("");
  return `<div class="family-tree">${groups ? `<div class="tree-row">${groups}</div><div class="tree-stem"></div>` : ""}<div class="tree-row">${node(me)}${node(s.people[me.partner])}</div>${
    kids.length
      ? `<div class="tree-stem"></div><div class="tree-row">${kids
          .map(
            (p) =>
              `<div class="tree-family">${node(p)}${
                Object.values(s.people).some((c) => c.parents.includes(p.id))
                  ? `<div class="tree-stem"></div><div class="tree-pair">${Object.values(
                      s.people,
                    )
                      .filter((c) => c.parents.includes(p.id))
                      .map(node)
                      .join("")}</div>`
                  : ""
              }</div>`,
          )
          .join("")}</div>`
      : ""
  }</div>`;
}
function dynasty() {
  const persons = Object.values(s.people),
    byBirth = (a, b) => a.born - b.born;
  const friendIds = new Set(persons.flatMap((p) => p.friends ?? []));
  const displayPersons = persons.filter(
    (p) =>
      p.id !== s.active &&
      (dynastyFilter === "all" ||
        (dynastyFilter === "alive"
          ? p.died === null
          : friendIds.has(p.id) && relationship(s, p).match(/Друг|Подруга/))),
  );
  const generations = new Map();
  function generation(p, visiting = new Set()) {
    if (!p || visiting.has(p.id)) return 0;
    if (generations.has(p.id)) return generations.get(p.id);
    visiting.add(p.id);
    const parents = p.parents.length
      ? p.parents
      : (s.people[p.partner]?.parents ?? []);
    const n = parents.length
      ? 1 + Math.max(...parents.map((id) => generation(s.people[id], visiting)))
      : 0;
    visiting.delete(p.id);
    generations.set(p.id, n);
    return n;
  }
  const groups = new Map();
  for (const p of displayPersons.sort(byBirth)) {
    const level = s.generation + generation(p) - generation(player(s));
    const name =
      friendIds.has(p.id) && p.id !== s.active
        ? "Друзья"
        : level < 1
          ? "Старшие в семье"
          : "Поколение " + roman(level);
    if (!groups.has(name)) groups.set(name, []);
    groups.get(name).push(p);
  }
  return (
    '<div class="sheet-stack">' +
    filterButtons(
      {
        all: "Родственники и друзья",
        alive: "Живые",
        friends: "Друзья",
        tree: "Дерево",
        heirs: "Дети и наследник",
      },
      dynastyFilter,
      "dynastyFilter",
    ) +
    (dynastyFilter === "heirs"
      ? heirsPanel()
      : dynastyFilter === "tree"
        ? familyTree()
        : [...groups]
            .map(
              ([label, ps]) =>
                '<section class="sheet-section"><h3>' +
                label +
                '</h3><div class="kin-list">' +
                ps
                  .map(
                    (p) =>
                      '<button class="person-tile" ' +
                      d("person", p.id) +
                      ">" +
                      portrait(p) +
                      "<span><strong>" +
                      esc(p.name + " " + p.surname) +
                      "</strong><small>" +
                      esc(relationship(s, p)) +
                      " · " +
                      (p.died === null
                        ? ageText(age(s, p))
                        : p.born + "–" + p.died) +
                      "</small></span>" +
                      icon("right", 15) +
                      "</button>",
                  )
                  .join("") +
                "</div></section>",
            )
            .join("") ||
          '<p class="sheet-empty">Здесь появятся новые знакомства.</p>') +
    "</div>"
  );
}
function heirsPanel() {
  const list = descendants(s),
    named = list.find((p) => p.id === s.will);
  const reason = parenthoodReason(s);
  return (
    sheetSection(
      "Пополнение в семье",
      reason
        ? "<p>" + reason + "</p>"
        : "<p>На обустройство ребёнка уйдёт " +
            money(Math.round(baseIncome(s) * 0.12)) +
            ". С нового года в бюджете появятся расходы на его содержание.</p>" +
            btn("growFamily", "", "sprout", "Стать родителем"),
    ) +
    sheetSection(
      "Кто продолжит династию",
      "<p>" +
        (named
          ? esc(named.name) + " — выбранный наследник."
          : "Наследник пока не назначен.") +
        " Управление и имущество перейдут потомку после смерти героя.</p>" +
        list
          .map(
            (h) =>
              '<div class="heir-option">' +
              row(
                esc(h.name + " " + h.surname),
                esc(relationship(s, h)) + " · " + ageText(age(s, h)),
              ) +
              (h === named
                ? "<b>Выбран</b>"
                : s.dead
                  ? ""
                  : btn("nameHeir", h.id, "tree", "Назначить наследником")) +
              "</div>",
          )
          .join("") +
        (named && !s.dead
          ? btn("clearHeir", "", "tree", "Отложить выбор")
          : !list.length
            ? "<p>Здесь появятся живые дети и внуки героя.</p>"
            : ""),
    )
  );
}
function atlasData() {
  const chances = new Map(
    birthPool(s.era, s.world, s.drawRule).map((e) => [
      e.country.code,
      e.chance,
    ]),
  );
  return COUNTRIES.map((c) => ({
    c,
    stats: demographics(c, s.era, s.world),
    chance: chances.get(c.code) ?? 0,
  })).sort((a, b) => b.chance - a.chance);
}
function atlasList() {
  const records = atlasData();
  const rows = records.filter(({ c }) =>
    (c.name + " " + c.code + " " + c.iso2)
      .toLocaleLowerCase("ru")
      .includes(query.trim().toLocaleLowerCase("ru")),
  );
  return (
    `<div class="atlas-row atlas-header"><span></span><span>Страна</span><span>Шанс рождения</span><span>Жизнь, лет</span></div>` +
    rows
      .map(
        ({ c, stats, chance }) =>
          `<button class="atlas-row" ${d("country", c.code)}><span class="flag-code">${esc(c.iso2)}</span><strong>${esc(c.name)}</strong><b>${chanceText(chance)}</b><span>${stats.lifeExpectancy.toFixed(1).replace(".", ",")}</span></button>`,
      )
      .join("") +
    (rows.length ? "" : '<p class="empty">Страна не найдена.</p>')
  );
}
function atlas() {
  return `<section class="card full-card secondary-page"><p class="section-intro">${COUNTRIES.length} стран и территорий · Всемирный банк · срез ${dataYear()} года. Вероятности для этой партии · ${ruleText(s.drawRule).toLowerCase()}.</p><label class="search">${icon("search", 17)}<input id="search" placeholder="Найти страну" aria-label="Найти страну" value="${esc(query)}"></label><div class="atlas-list" id="atlas-list">${atlasList()}</div>${btn("sources", "", "info", "Источники показателей")}</section>`;
}
function render() {
  const home = page === "home",
    history = main.querySelector("[data-scroll-history]"),
    isSame = main.dataset.lifeId === s?.lifeId;
  const scroll = isSame ? (history?.scrollTop ?? 0) : 0;
  const previousCanvas = activeCanvas;
  const lastEntry = Number(main.dataset.lastEntry ?? 0);
  const before = new Map(
    [...main.querySelectorAll("[data-stat]")].map((n) => [
      n.dataset.stat,
      n.getAttribute("aria-valuenow"),
    ]),
  );
  const oldPending =
    main.querySelector(".moment-open")?.parentElement?.textContent;
  const oldAge = main.querySelector(".hud-age strong")?.textContent;
  const previousPlace = previousCanvas?.dataset.place;
  header.hidden = true;
  document.body.classList.toggle("on-title", home);
  document.body.dataset.screen = page;
  main.dataset.lifeId = s?.lifeId ?? "";
  main.innerHTML = home
    ? titleScreen(wordmark(), icon)
    : '<div class="shell">' + life() + "</div>";
  const next = main.querySelector(home ? "#title-art" : "#landscape");
  if (next && next.id === previousCanvas?.id) {
    next.replaceWith(previousCanvas);
    scene.update(home ? { mode: "title" } : model());
  } else {
    scene?.destroy();
    activeCanvas = next;
    scene = next ? mountScene(next, home ? { mode: "title" } : model()) : null;
  }
  if (!home) {
    portraits(main);
    if (isSame && previousCanvas?.id === "landscape") {
      for (const n of main.querySelectorAll("[data-stat]")) {
        const old = before.get(n.dataset.stat),
          now = n.getAttribute("aria-valuenow");
        if (old != null && now != null && old !== now) {
          n.style.setProperty("--old-stat", old + "%");
          n.dataset.trend = Number(now) > Number(old) ? "up" : "down";
        }
      }
      if (oldAge !== main.querySelector(".hud-age strong")?.textContent)
        main.querySelector(".hud-age")?.classList.add("life-changed");
      const pending = main.querySelector(".pending-moment");
      if (pending && pending.textContent !== oldPending)
        pending.classList.add("life-arrival");
      if (lastEntry && s.logSerial > lastEntry)
        main.querySelectorAll("[data-entry]").forEach((n) => {
          if (+n.dataset.entry > lastEntry) n.classList.add("life-arrival");
        });
      if (previousPlace && previousPlace !== activeCanvas?.dataset.place)
        main.querySelector(".live-scene")?.classList.add("life-place-change");
    }
    main.dataset.lastEntry = s.logSerial ?? 0;
    const feed = main.querySelector("[data-scroll-history]");
    if (feed) feed.scrollTop = scroll;
  }
}
function modal(title, body, wide = false, key = title) {
  largeScene?.destroy();
  largeScene = null;
  if (windows.key() === "record" && key !== "record") {
    stopFilm();
    const control = dlg.querySelector("#film-play");
    if (control) control.textContent = "▶ Смотреть фильм";
  }
  windows.open(key, title, body, wide);
  portraits(dlg);
}
function sectionWindow(id) {
  if (id === "decision" && s?.awaitingBirthStart) id = "birth";
  const views = {
    hero: () => [esc(player(s).name + " " + player(s).surname), heroPage()],
    decision: () => [s.dead ? "Наследование" : "Решение", decisionPage()],
    dynasty: () => ["Семья " + esc(player(s).surname), dynasty()],
    peers: () => ["Ровесники", peersView(s)],
    atlas: () => ["Атлас мира", atlas()],
    map: () => ["Карта жизни", mapView()],
    survival: () => ["Выживание", survivalView()],
    journal: () => ["Поиск по летописи", journal()],
    birth: () => ["Рождение · " + esc(player(s).name), birthCard()],
    archive: () => ["Прожитые жизни", archiveView(archiveRows)],
    record: () => ["Альбом жизни", recordView(activeRecord, filmFrame)],
  };
  if (!views[id]) return;
  const [title, body] = views[id]();
  modal(title, body, true, id);
  if (id === "peers")
    dlg
      .querySelectorAll("[data-peer-scene]")
      .forEach((c) => drawStill(c, peerModel(s.peers[+c.dataset.peerScene])));
  if (id === "map" && dlg.querySelector("#residence-globe"))
    paintGlobe(
      dlg.querySelector("#residence-globe"),
      s.city.lon,
      s.city.lat,
      true,
    );
  if (id === "archive") drawRecords(dlg, archiveRows);
  if (id === "record") paintFilm(activeRecord, filmFrame);
}
function closeWindows() {
  stopFilm();
  largeScene?.destroy();
  largeScene = null;
  windows.dismiss();
  formChoice = null;
  moveDraft = null;
  draftPlan = null;
}
function stepBack() {
  if (stopReel) {
    finishBirthReveal();
    return;
  }
  if (windows.key() === "record") stopFilm();
  if (
    windows.key() === "Открыть компанию" ||
    windows.key() === "Куда переехать?" ||
    windows.key() === "Траты и образ жизни"
  ) {
    formChoice = null;
    moveDraft = null;
    draftPlan = null;
  }
  const stale = windows.back();
  if (stale) {
    const key = windows.key();
    if (key === "wallet") balance();
    else if (key === "Траты и образ жизни") spendWindow();
    else if (key === "Настройки") settings();
    else if (
      ["birth", "decision", "hero", "survival", "record", "journal"].includes(
        key,
      )
    )
      sectionWindow(key);
  }
}

function setup() {
  const countries = COUNTRIES.filter(
    (c) => demographics(c, eraDraft, newest).births > 0,
  ).sort((a, b) => a.name.localeCompare(b.name, "ru"));
  if (!countries.some((c) => c.code === countryDraft)) countryDraft = "";
  modal(
    "Новая жизнь",
    `<div class="setup-sub">Когда начнётся ваша история?</div><div class="era-list">${Object.entries(
      ERAS,
    )
      .map(
        ([key, e]) =>
          `<button class="era-opt ${key === eraDraft ? "active" : ""}" ${d("era", key)}><b>${e.year}</b><span><strong>${e.label}</strong><small>${e.caption}</small></span>${icon(key === eraDraft ? "check" : "clock", 16)}</button>`,
      )
      .join(
        "",
      )}</div><div class="setup-fields"><label class="select-field">Длительность жизни<select data-change="minutes">${[10, 30, 60, 90].map((n) => `<option value="${n}" ${durationDraft === n ? "selected" : ""}>${n} минут</option>`).join("")}</select></label><label class="select-field">Год рождения<input type="number" id="birthyear" min="${eraDraft === "past" ? 1960 : eraDraft === "future" ? 2027 : 2026}" max="${eraDraft === "past" ? 2025 : eraDraft === "future" ? 2100 : 2026}" value="${yearDraft}"></label></div><details class="setup-more"><summary>Место рождения</summary><label class="select-field">Выбор страны<select data-change="draw"><option value="births" ${drawDraft === "births" ? "selected" : ""}>По числу рождений</option><option value="population" ${drawDraft === "population" ? "selected" : ""}>По населению</option></select></label><label class="select-field">Страна<select data-change="country"><option value="">Случайная страна</option>${countries.map((c) => `<option value="${esc(c.code)}" ${c.code === countryDraft ? "selected" : ""}>${esc(c.name)}</option>`).join("")}</select></label></details><label class="quiet-option"><input type="checkbox" data-change="gentle" ${gentleDraft ? "checked" : ""}> Спокойный режим · без эпизодов болезни и конфликтов</label>${btn("start", "", "sprout", "Родиться", "primary")}`,
  );
}
function settings() {
  const pace =
    '<label class="select-field">Длительность жизни<select data-change="pace">' +
    [10, 30, 60, 90]
      .map(
        (n) =>
          '<option value="' +
          n +
          '" ' +
          (s.clock.minutes === n ? "selected" : "") +
          ">" +
          n +
          " мин</option>",
      )
      .join("") +
    "</select></label>";
  const toggle = (name, action, ic, on, help) =>
    '<div class="setting-row"><span><strong>' +
    name +
    "</strong><small>" +
    help +
    '</small></span><button class="outline" ' +
    d(action) +
    ' aria-label="' +
    name +
    '" aria-pressed="' +
    on +
    '">' +
    icon(ic, 14) +
    (on ? "Включён" : "Выключен") +
    "</button></div>";
  modal(
    "Настройки",
    '<div class="sheet-stack">' +
      sheetSection(
        "Ход игры",
        pace +
          toggle(
            "Автовыбор",
            "auto",
            "fast",
            prefs.auto,
            "Игра отвечает на развилки за героя.",
          ) +
          toggle(
            "Звук",
            "sound",
            prefs.sound ? "sound" : "mute",
            prefs.sound,
            "Короткие сигналы при событиях и решениях.",
          ),
      ) +
      sheetSection("Валюта", currencyField() + "<p>" + rateNote + "</p>") +
      sheetSection(
        "Данные мира",
        '<div class="management-links">' +
          btn("page", "atlas", "globe", "Атлас мира") +
          btn("sources", "", "info", "Источники данных") +
          "</div>",
      ) +
      '<div class="setting-row"><small>' +
      (saved
        ? "Жизнь сохранена в браузере"
        : "Сохранение в браузере недоступно") +
      "</small>" +
      btn("home", "", "door", "В главное меню") +
      "</div></div>",
  );
}

function detailCountry(code) {
  const c = COUNTRIES.find((x) => x.code === code);
  if (!c) return;
  const st = demographics(c, s.era, s.world),
    chance = atlasData().find((r) => r.c.code === code)?.chance ?? 0;
  const label = (name, key) => name + " · " + (st.years[key] ?? "оценка");
  modal(
    esc(c.name),
    `<p>Показатели, на которых строится симуляция${s.era === "future" ? " будущего" : ""}.</p>${row(label("Население", "population"), num(st.population))}${row(label("Рождений на 1 000", "birthRate"), st.birthRate.toLocaleString("ru-RU"))}${row("Шанс здесь родиться", chanceText(chance))}${row(label("ВНД на человека", "income"), money(st.income))}${row(label("Ожидаемая жизнь", "lifeExpectancy"), st.lifeExpectancy.toFixed(1).replace(".", ",") + " лет")}${row(label("Рост ВВП", "growth"), pct(st.growth))}<p class="field-note">Если наблюдение отсутствует, значение для модели отмечено как оценка.</p>${
      citiesFor(c.code).length
        ? `<div class="data-list"><h3>Места рождения</h3>${[
            ...citiesFor(c.code),
          ]
            .sort((a, b) => b.population - a.population)
            .slice(0, 5)
            .map((city) =>
              row(
                esc(city.name),
                pct(
                  (city.population /
                    citiesFor(c.code).reduce((a, v) => a + v.population, 0)) *
                    100,
                ),
              ),
            )
            .join("")}</div>`
        : ""
    }${row("Городское население", Number.isFinite(countrySocial(c.code, s.era).urban) ? pct(countrySocial(c.code, s.era).urban) : "нет данных")}${btn("sources", "", "info", "Источники и расчёт")}`,
  );
}
function balance() {
  const adult = age(s) >= 18;
  const switcher = adult
    ? '<nav class="wallet-modes" aria-label="Выбор кошелька">' +
      ["personal", "family"]
        .map(
          (mode) =>
            '<button class="chip-button ' +
            (mode === walletMode ? "active" : "") +
            '" ' +
            d("walletMode", mode) +
            ' aria-pressed="' +
            (mode === walletMode) +
            '">' +
            (mode === "personal" ? "Личный" : "Семейный") +
            "</button>",
        )
        .join("") +
      "</nav>"
    : "";
  const body =
    adult && walletMode === "family"
      ? sharedProperty(s, { row, esc })
      : property(s, assetSection, { row, btn, esc, icon });
  modal(
    adult ? "Кошельки" : "Кошелёк родителей",
    switcher + body,
    true,
    "wallet",
  );
  dlg.classList.add("finance-dialog");
}
function openMove() {
  moveDraft = { country: s.country, type: "town", cityId: "" };
  moveWindow();
}
function moveWindow() {
  modal("Куда переехать?", moving(s, moveDraft, { row, esc, btn }));
}
const spendingTitle = "Траты и образ жизни";
function spendWindow() {
  const tabs =
    '<nav class="expense-tabs" aria-label="Разделы трат">' +
    [
      ["plan", "План на год"],
      ["once", "Разовые траты"],
    ]
      .map(
        ([id, label]) =>
          '<button data-do="expenseTab" data-value="' +
          id +
          '" aria-pressed="' +
          (expenseTab === id) +
          '">' +
          label +
          "</button>",
      )
      .join("") +
    "</nav>";
  modal(
    spendingTitle,
    tabs +
      (expenseTab === "once"
        ? purchasePanel(s, { row, btn, esc }, catalogGroup)
        : expenses(
            draftPlan ? { ...s, spending: draftPlan } : s,
            { row, btn },
            !!draftPlan,
          )),
    true,
  );
}
function showShoppingSearch(kind, search, offer) {
  modal(
    SEARCH_TYPES[kind].title,
    shoppingEvent(s, kind, search, offer, { row, btn, esc }),
    true,
    "shopping-" + kind,
  );
}
function finishForm(target) {
  if (
    !windows.contains("decision") ||
    formChoice?.year !== s.year ||
    formChoice.owner !== s.active ||
    s.yearEvent?.choices[formChoice.index]?.effect !== formChoice.effect
  )
    return;
  if (!chooseYearEvent(s, formChoice.index, target)) {
    toast("Сейчас этот выбор недоступен");
    return;
  }
  formChoice = null;
  draftPlan = null;
  moveDraft = null;
  windows.back();
  commit();
  sound(true);
}
function companyForm(key = "service", name) {
  modal("Открыть компанию", launchFields(s, key, { row, btn, esc }, name));
}
function personDetails(id) {
  const p = s.people[id];
  if (!p) return;
  const parents = p.parents.map((k) => s.people[k]).filter(Boolean),
    kids = Object.values(s.people).filter((k) => k.parents.includes(id));
  const roster = (people) =>
    people
      .map(
        (q) =>
          "<button " +
          d("person", q.id) +
          ">" +
          esc(q.name + " " + q.surname) +
          "</button>",
      )
      .join("");
  const employer = relativeJob(s, p);
  const relatives = [
    ["Родители", parents],
    ["Дети", kids],
    ["Партнёр", [s.people[p.partner]].filter(Boolean)],
  ].filter(([, people]) => people.length);
  modal(
    esc(p.name + " " + p.surname),
    '<div class="sheet-stack"><div class="relative-identity">' +
      portrait(p) +
      "<span><strong>" +
      esc(relationship(s, p)) +
      "</strong><small>" +
      ageText(age(s, p)) +
      " · " +
      p.born +
      (p.died === null ? " г. р." : "–" + p.died) +
      "</small></span></div>" +
      sheetSection(
        "Биография",
        (p.birthplace ? row("Место рождения", esc(birthAddress(p))) : "") +
          row("Род занятий", esc(relativeOccupation(s, p))) +
          (employer ? row("Работодатель", esc(employer.employer)) : "") +
          row("Семейное положение", esc(maritalStatus(s, p))),
      ) +
      sheetSection(
        "Связи",
        row("Близость с героем", Math.round(p.bond) + " / 100") +
          relatives
            .map(
              ([label, people]) =>
                '<div class="relative-links"><small>' +
                label +
                "</small><div>" +
                roster(people) +
                "</div></div>",
            )
            .join(""),
      ) +
      "</div>",
    false,
    "person-" + id,
  );
}

function sources() {
  modal(
    "Статистика мира",
    `<p>Режим по числу рождений учитывает число новорождённых. В режиме по населению вес каждой доступной страны равен числу жителей. Для каждой территории игра умножает население на число рождений на тысячу жителей и делит на тысячу.</p><p>Для прошлого взят срез 1965 года. В комплекте есть современные данные 2024 года. Атлас показывает год каждого показателя. Недостающие игровые значения отмечены как оценки.</p><p>Внутри страны город выбирается по доле его населения среди населённых пунктов каталога Natural Earth. Современные городские веса применяются ко всем эпохам. Тип местности моделируется по доле городского населения страны. При сельском рождении из справочника показывается ближайший игровой город.</p><p>ВНД на человека задаёт масштаб доходов. Профессия, опыт, семья и состояние экономики определяют личный заработок. Рост ВВП влияет на вероятность подъёмов и спадов.</p><p>Будущее — игровой сценарий на базе современных наблюдений. Доходы умножены на 1,65, ориентир продолжительности жизни увеличен на 9 лет. Политические институты и состояние мирового лидера условны для каждой эпохи.</p><a href="https://databank.worldbank.org/source/world-development-indicators" target="_blank" rel="noopener">World Development Indicators ↗</a> · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0 ↗</a><div class="dialog-line"><span>Данные для новых жизней · ${newest?.year ?? SNAPSHOT_YEAR}</span><button class="outline" ${d("refresh")} ${refreshing ? "disabled" : ""}>${refreshing ? "Загрузка…" : "Обновить"}</button></div><p id="refresh-status" class="field-note" role="status">${esc(refreshMessage || "Получить свежие наблюдения из API Всемирного банка. Текущая династия сохраняет свой срез.")}</p>`,
  );
}
async function refreshData() {
  if (refreshing) return;
  refreshing = true;
  refreshMessage = "Запрашиваем пять показателей…";
  sources();
  try {
    const next = await fetchSnapshot();
    newest = next;
    localStorage.setItem(WORLD, JSON.stringify(next));
    refreshMessage =
      "Получен срез " +
      next.year +
      " года. Он будет использован для новых жизней.";
  } catch {
    refreshMessage =
      "Не удалось обновить данные. Сохранённый срез доступен для игры.";
  } finally {
    refreshing = false;
    if (dlg.open && dlg.querySelector("#refresh-status")) sources();
  }
}
function stopFilm() {
  clearInterval(filmTimer);
  filmTimer = 0;
}
function changePage(next) {
  if (next !== "home" && next !== "life") {
    sectionWindow(next);
    return;
  }
  closeWindows();
  page = next;
  lastTick = performance.now();
  render();
  window.scrollTo(0, 0);
}
function commit() {
  if (s) resumeDecisions(s);
  save();
  render();
  if (windows.key() === "decision") {
    if (pendingMoment()) sectionWindow("decision");
    else stepBack();
  }
}

function currentEntry() {
  return {
    ...recordOf(s),
    savedAt: Date.now(),
    state: s.dead && !heirsFor(s).length ? null : structuredClone(s),
  };
}
async function preserve() {
  if (!s) return true;
  try {
    await putRecord(currentEntry());
    return true;
  } catch {
    toast("Не хватает места для записи в архив. Текущая жизнь сохранена.");
    return false;
  }
}
async function archive() {
  archiveRows = await listRecords();
  if (s) {
    const row = currentEntry();
    archiveRows = [row, ...archiveRows.filter((r) => r.id !== row.id)];
  }
  changePage("archive");
}
function finishBirthReveal() {
  if (!stopReel) return;
  stopReel();
  stopReel = null;
  changePage("life");
  sectionWindow("birth");
  sound(true);
}
function birthCard() {
  const me = player(s),
    family = s.people,
    kin = me.parents.map((id) => family[id]).filter(Boolean);
  const elders = [...new Set(kin.flatMap((p) => p.parents))]
    .map((id) => family[id])
    .filter(Boolean);
  const relatives = (people) =>
    people
      .map(
        (p) =>
          '<button class="person-tile" ' +
          d("person", p.id) +
          ">" +
          portrait(p) +
          "<span><strong>" +
          esc(p.name + " " + p.surname) +
          "</strong><small>" +
          esc(relationship(s, p)) +
          " · " +
          esc(relativeOccupation(s, p)) +
          "</small></span>" +
          icon("right", 14) +
          "</button>",
      )
      .join("");
  return (
    '<div class="sheet-stack">' +
    sheetSection("Условия рождения", birthFacts()) +
    sheetSection(
      "Родители и старшее поколение",
      '<div class="kin-list">' +
        (relatives([...kin, ...elders]) ||
          "<p>Сведения о родственниках отсутствуют.</p>") +
        "</div>",
    ) +
    sheetSection(
      "Старт семьи",
      row("Доход родителей за год", money(annualBudget(s).familyPay)) +
        btn("birthIncome", "", "wallet", "Посмотреть доходы семьи"),
    ) +
    sectionLinks([
      ["hero", "Таланты и мечта", "star", "Личные склонности героя"],
      ["peers", "Родились вместе", "people", "Истории четырёх ровесников"],
    ]) +
    btn("born", "", "play", "Начать жизнь", "primary sheet-start") +
    "</div>"
  );
}
function mapView() {
  const city = s.city,
    countries = new Map(COUNTRIES.map((c) => [c.code, c.name])),
    places = [...new Set(s.visited ?? [s.country])];
  const valid = Number.isFinite(city?.lat) && Number.isFinite(city?.lon);
  return (
    '<div class="sheet-stack"><div class="lens-info map-info">' +
    (valid
      ? '<canvas id="residence-globe" width="68" height="68" aria-label="Место на глобусе"></canvas>'
      : "") +
    "<div><h3>" +
    esc(currentCity(s)) +
    "</h3><p>" +
    esc(countryOf(s).name) +
    " · " +
    PLACES[placeKind(city)] +
    "</p>" +
    (valid
      ? "<small>" +
        city.lat.toFixed(2) +
        "°, " +
        city.lon.toFixed(2) +
        "°</small>"
      : "") +
    "</div></div>" +
    (firmInCity(s.company, s)
      ? sheetSection(
          "Работа в городе",
          row("Предприятие", esc(s.company.name)) +
            row("Местные рабочие места", s.company.jobs ?? 0) +
            "<p>При двух рабочих местах другие работодатели города чаще открывают вакансии. С десяти мест влияние усиливается.</p>",
        )
      : "") +
    sheetSection(
      "География жизни",
      row("Место рождения", esc(birthAddress(player(s)))) +
        row(
          "Страны проживания",
          places.map((code) => esc(countries.get(code) ?? code)).join(" → "),
        ),
    ) +
    sectionLinks([
      ["atlas", "Атлас стран", "globe", "Условия жизни и вероятности рождения"],
    ]) +
    "</div>"
  );
}
function survivalView() {
  const report = s.lastBudget,
    base = statistics(s).lifeExpectancy;
  const cover = s.insured
    ? "Личный полис"
    : s.contract?.benefit === "health"
      ? "По трудовому договору"
      : "Нет полиса";
  return (
    '<div class="sheet-stack">' +
    sheetSection(
      "Условия жизни",
      row("Жильё", HOUSING[s.housing]) +
        row("Медицинское покрытие", cover) +
        (age(s) >= 60
          ? row(
              "Возрастной предел здоровья",
              healthLimit(age(s)).toLocaleString("ru") + " из 100",
            ) +
            row(
              "Возрастная убыль за следующий год",
              "−" + ageWear(age(s) + 1).toLocaleString("ru"),
            )
          : ""),
    ) +
    sheetSection(
      "Здоровье за последний год",
      report?.effects
        ? row(
            "Влияние образа жизни",
            signed(report.effects.health ?? 0) + " к здоровью",
          ) +
            (report.healthFactors
              ? row("Возрастная убыль", signed(report.healthFactors.age)) +
                row(
                  "Восстановлено благодаря уходу и отдыху",
                  signed(report.healthFactors.care),
                )
              : "") +
            row("Расходы на медицину", money(report.categories?.care ?? 0)) +
            row("Внеплановое лечение", money(report.treatment ?? 0))
        : "<p>Первый отчёт появится в следующий день рождения.</p>",
    ) +
    sheetSection(
      "Ориентир по стране",
      row(
        esc(countryOf(s).name) + " · ожидаемая продолжительность жизни",
        Number.isFinite(base)
          ? base.toLocaleString("ru", { maximumFractionDigits: 1 }) + " лет"
          : "Нет данных",
      ) +
        "<p>Это средний показатель страны. На судьбу героя также влияют возраст, условия жизни и здоровье.</p>",
    ) +
    "</div>"
  );
}
function signed(n) {
  return (n > 0 ? "+" : "") + Number(n).toLocaleString("ru");
}

async function book() {
  const data = await memorialBook();
  modal(
    "Мемориал",
    `<p>${data.shared ? "Общая книга этого сервера. Здесь появляются истории, которыми игроки решили поделиться." : "Книга памяти в этом браузере."}</p>${data.entries.map((r) => `<div class="mem-entry"><b>${esc(r.name)}</b><small>${r.born}–${r.ended} · ${esc(r.city)}</small><p>${esc(r.note)}</p><button class="outline" ${d("candle", r.id)}>🕯 ${num(r.candles)} · Зажечь свечу</button></div>`).join("") || '<p class="shelf-empty">Пока нет записей.</p>'}`,
  );
}
function showRecord(r) {
  if (!r) return;
  activeRecord = r;
  filmFrame = 0;
  changePage("record");
}
function setFilm(i) {
  filmFrame = Math.max(0, Math.min(activeRecord.album.length - 1, i));
  paintFilm(activeRecord, filmFrame);
}
async function onClick(event) {
  const button = event.target.closest("button[data-do]");
  if (!button || button.disabled || archiveBusy) return;
  const { do: action, value } = button.dataset;
  switch (action) {
    case "home":
      if (s) save();
      changePage("home");
      break;
    case "page":
      if (playPages.includes(value)) {
        changePage(value);
      }
      break;
    case "archive":
      await archive();
      break;
    case "record":
      showRecord(archiveRows.find((r) => r.id === value));
      break;
    case "resume": {
      journalOwner = "all";
      journalQuery = "";
      journalYear = "";
      journalFilter = "all";
      dynastyFilter = "all";
      const entry =
        s?.lifeId === value
          ? currentEntry()
          : archiveRows.find((r) => r.id === value);
      if (!validSave(entry?.state)) break;
      archiveBusy = true;
      try {
        if (s && s.lifeId !== entry.id && !(await preserve())) break;
        s = prepareLife(structuredClone(entry.state));

        save();
        changePage("life");
        if (s.awaitingBirthStart) sectionWindow("birth");
      } finally {
        archiveBusy = false;
      }
      break;
    }
    case "recap":
      showRecord(currentEntry());
      break;
    case "film-prev":
      stopFilm();
      setFilm(filmFrame - 1);
      document.querySelector("#film-play").textContent = "▶ Смотреть фильм";
      break;
    case "film-next":
      stopFilm();
      setFilm(filmFrame + 1);
      document.querySelector("#film-play").textContent = "▶ Смотреть фильм";
      break;
    case "film-play":
      if (filmTimer) {
        stopFilm();
        button.textContent = "▶ Смотреть фильм";
      } else {
        if (filmFrame === activeRecord.album.length - 1) setFilm(0);
        button.textContent = "Ⅱ Пауза";
        filmTimer = setInterval(() => {
          if (document.hidden || windows.key() !== "record") return;
          if (filmFrame === activeRecord.album.length - 1) {
            stopFilm();
            button.textContent = "▶ Смотреть фильм";
          } else setFilm(filmFrame + 1);
        }, 850);
      }
      break;
    case "card":
      saveCard(activeRecord, filmFrame);
      break;
    case "transfer":
      modal(
        "Перенос альбомов",
        `<p>Скачайте завершённые жизни одним файлом или добавьте альбомы с другого устройства.</p>${btn("export", "", "down", "Скачать архив", "primary")}<label class="select-field">Добавить из файла<input type="file" id="import-albums" accept=".json,application/json"></label><p class="field-note" id="transfer-note"></p>`,
      );
      break;
    case "export":
      exportAlbums(archiveRows);
      break;
    case "memorial":
      await book();
      break;
    case "memorial-add": {
      const info = await memorialBook();
      modal(
        "Оставить в мемориале",
        `<p>${info.shared ? "Имя игрового персонажа, город, даты жизни и ваша надпись будут доступны посетителям этого сервера." : "Запись будет доступна в книге этого браузера."}</p><label class="select-field">Памятная надпись<textarea id="epitaph" maxlength="240" rows="2"></textarea></label>${btn("publish-memory", "", "feather", "Сохранить запись", "primary")}`,
      );
      break;
    }
    case "publish-memory":
      await addMemorial(activeRecord, dlg.querySelector("#epitaph").value);
      await book();
      break;
    case "candle":
      if (await lightCandle(value)) await book();
      else toast("Ваша свеча уже горит");
      break;
    case "new":
      eraDraft = "present";
      yearDraft = ERAS.present.year;
      countryDraft = "";
      drawDraft = "births";
      durationDraft = prefs.minutes;
      setup();
      break;
    case "era":
      eraDraft = value;
      yearDraft = ERAS[value].year;
      setup();
      break;
    case "start": {
      const inp = dlg.querySelector("#birthyear");
      if (!inp.reportValidity()) break;
      archiveBusy = true;
      try {
        if (!(await preserve())) break;
        s = startLife({
          era: eraDraft,
          year: +inp.value,
          country: countryDraft,
          draw: drawDraft,
          world: newest,
          minutes: durationDraft,
          gentle: gentleDraft,
        });
        s.awaitingBirthStart = true;
        prefs.minutes = durationDraft;
        prefs.gentle = gentleDraft;
        savePrefs();

        journalYear = "";
        journalQuery = "";
        journalFilter = "all";
        journalOwner = "all";
        dynastyFilter = "all";
        save();
        changePage("life");
        stopReel = showCountryReel(s, modal, finishBirthReveal);
      } finally {
        archiveBusy = false;
      }
      break;
    }
    case "finishReel":
      finishBirthReveal();
      break;

    case "sceneReplay": {
      const entry = s.log.find((item) => item.id === Number(value));
      const event = entry && logScene(entry);
      if (event) {
        closeWindows();
        scene?.replay(event);
        activeCanvas?.scrollIntoView({ block: "nearest" });
      }
      break;
    }
    case "rentalHome": {
      const h = s.awayHomes?.find((home) => home.id === Number(value));
      if (h && !s.dead && age(s) >= 18)
        modal(
          "Недвижимость",
          rentalPanel(s, h, { row, esc, btn }),
          false,
          "rental-" + h.id,
        );
      break;
    }
    case "rentalChoice": {
      const [id, choice] = value.split("/");
      if (
        windows.key() !== "rental-" + id ||
        !manageHome(s, Number(id), choice, addLog)
      )
        break;
      viewRevision++;
      windows.back();
      commit();
      if (windows.key() === "wallet") balance();
      toast("Решение записано в летопись");
      break;
    }
    case "expenseTab":
      if (windows.key() === spendingTitle && ["plan", "once"].includes(value)) {
        expenseTab = value;
        spendWindow();
        dlg.querySelector(".dialog-body").scrollTop = 0;
      }
      break;
    case "buyPurchase":
    case "shoppingUse": {
      if (windows.key() !== spendingTitle || expenseTab !== "once") break;
      const [id, index] = value.split("/");
      const previousPersonal=personalView(s)?.token;
      const done =
        action === "buyPurchase"
          ? buyPurchase(s, id, baseIncome(s), addLog)
          : usePurchase(s, id, Number(index), addLog);
      if (done) {
        viewRevision++;
        commit();
        spendWindow();
        if (s.gate==="personal" && personalView(s)?.token!==previousPersonal) sectionWindow("decision");
        toast(
          action === "buyPurchase"
            ? "Покупка записана в летопись"
            : "Событие записано в летопись",
        );
      }
      break;
    }
    case "shoppingSearch":
    case "shoppingResume":
    case "shoppingCompare":
    case "shoppingPick": {
      const [kind, serial, key] = value.split("/");
      if (!Object.hasOwn(SEARCH_TYPES, kind)) break;
      let search = pendingSearch(s, kind);
      if (action === "shoppingSearch") {
        if (windows.key() !== spendingTitle || expenseTab !== "once") break;
        search = startSearch(s, kind, baseIncome(s), addLog);
        if (search) {
          viewRevision++;
          commit();
        }
      } else if (!search || search.id !== Number(serial)) break;
      if (search) {
        showShoppingSearch(kind, search, key);
        dlg.querySelector(".dialog-body").scrollTop = 0;
      }
      break;
    }
    case "shoppingConfirm": {
      const [kind, serial, key] = value.split("/");
      if (windows.key() !== "shopping-" + kind) break;
      const input = dlg.querySelector("#shopping-firm-name");
      if (input && (!input.reportValidity() || !input.value.trim())) {
        input.focus();
        break;
      }
      if (
        !finishPurchaseSearch(s, kind, Number(serial), key, input?.value.trim())
      ) {
        toast("Предложение больше недоступно");
        break;
      }
      viewRevision++;
      windows.back();
      commit();
      if (windows.key() === spendingTitle) spendWindow();
      toast(key === "cancel" ? "Поиск завершён" : "Сделка записана в летопись");
      break;
    }
    case "payout":
    case "payoutPercent": {
      const percent = action === "payout" ? 100 : Number(value);
      modal("Вывести деньги", payoutPanel(s, percent, { row, btn, esc }));
      break;
    }
    case "confirmPayout": {
      const [percent, funds] = value.split("/").map(Number);
      if (
        windows.key() === "Вывести деньги" &&
        payOwner(s, baseIncome(s), percent, funds, addLog)
      ) {
        commit();
        balance();
        toast("Выплата проведена");
      }
      break;
    }
    case "expenses":
      catalogGroup = "all";
      expenseTab = "plan";
      formChoice = null;
      draftPlan = canEditSpending(s)
        ? { ...defaultPlan(), ...s.spending }
        : null;
      spendWindow();
      break;
    case "promoted":
      if (choosePromotion(s, value === "yes")) {
        commit();
        sound();
      }
      break;
    case "independent":
      if (chooseIndependence(s, value)) {
        commit();
        sound();
      }
      break;
    case "personalChoice": {
      const [token, id] = value.split("/");
      if (
        personalView(s)?.token === token &&
        resolvePersonal(s, id, addLog, random)
      )
        commit();
      break;
    }
    case "firmDecision":
      if (chooseBusiness(s, value)) {
        commit();
      }
      break;
    case "companyBook":
      assetSection = "business";
      walletMode = "personal";
      balance();
      break;
    case "launch": {
      const input = dlg.querySelector("#firm-name");
      if (input?.reportValidity() && input.value.trim())
        finishForm({ name: input.value, sector: value });
      break;
    }
    case "applyPlan": {
      if (!draftPlan || windows.key() !== "Траты и образ жизни") break;
      if (formChoice?.effect === "plan") {
        finishForm(draftPlan);
        break;
      }
      const changes = applySpendingPlan(s, draftPlan);
      if (!changes) break;
      if (changes.length)
        addLog(s, "План расходов изменён", changes.join(". ") + ".", "budget");
      draftPlan = null;
      viewRevision++;
      windows.back();
      commit();
      balance();
      toast("План сохранён до следующего изменения");
      break;
    }
    case "yearChoice": {
      const index = Number(value);
      const effect = s.yearEvent?.choices[index]?.effect;
      if (!windows.contains("decision") || s.yearEvent?.resolved || !effect)
        break;
      formChoice = { index, year: s.year, owner: s.active, effect };
      draftPlan = null;
      if (effect === "plan") {
        expenseTab = "plan";
        draftPlan = { ...defaultPlan(), ...s.spending };
        spendWindow();
      } else if (effect === "move") openMove();
      else if (effect === "found") companyForm();
      else if (chooseYearEvent(s, index)) {
        formChoice = null;
        commit();
        sound();
      }
      break;
    }
    case "birthIncome":
      walletMode = "personal";
      assetSection = "income";
      balance();
      break;
    case "born":
      if (windows.key() === "birth") {
        delete s.awaitingBirthStart;
        save();
        changePage("life");
      }
      break;
    case "back":
      stepBack();
      break;
    case "close":
      if (stopReel) finishBirthReveal();
      else closeWindows();
      break;
    case "lifeVectors":
      modal("Развитие героя", directions());
      break;
    case "pause":
      s.clock.paused = !s.clock.paused;
      lastTick = performance.now();
      commit();
      break;
    case "speed":
      if (SPEEDS.includes(+value)) {
        s.clock.speed = +value;
        lastTick = performance.now();
        commit();
      }
      break;
    case "settings":
      settings();
      break;
    case "auto":
      prefs.auto = !prefs.auto;
      savePrefs();
      if (prefs.auto && s.gate && !s.awaitingBirthStart) automaticChoice(s);
      commit();
      settings();
      break;
    case "sound":
      prefs.sound = !prefs.sound;
      savePrefs();
      sound();

      if (dlg.open) settings();
      toast(prefs.sound ? "Звук включён" : "Звук выключен");
      break;
    case "country":
      detailCountry(value);
      break;
    case "sources":
      sources();
      break;
    case "refresh":
      refreshData();
      break;
    case "scene":
      modal(chapter(age(s))[1], '<canvas id="large-scene"></canvas>', true);
      largeScene = mountScene(document.querySelector("#large-scene"), {
        ...model(),
        covered: false,
        paused: s.clock.paused,
      });
      break;
    case "peer": {
      const p = s.peers[+value];
      if (!p) break;
      modal(esc(player(p).name + " " + player(p).surname), peerDetail(s, p));
      drawStill(dlg.querySelector("[data-one-peer]"), peerModel(p));
      break;
    }
    case "walletMode":
      walletMode = value === "family" ? "family" : "personal";
      balance();
      break;
    case "balance":
      walletMode = "personal";
      assetSection = "overview";
      balance();
      break;
    case "assetTab":
      assetSection = value;
      balance();
      dlg.scrollTop = 0;
      break;
    case "direction":
      if (setDirection(s, value)) {
        commit();
        if (windows.key() === "Развитие героя")
          modal("Развитие героя", directions());
      }
      break;
    case "person":
      if (value === s.active) changePage("hero");
      else personDetails(value);
      break;

    case "crossroad":
      if (resolveCrossroad(s, +value)) {
        commit();
        sound();
      }
      break;
    case "turn":
      if (chooseTurn(s, +value)) {
        commit();
        sound(true);
      }
      break;
    case "dream":
      if (chooseDream(s, value)) {
        commit();
        sound(true);
      }
      break;
    case "job":
      if (acceptOffer(s, value === "yes")) {
        commit();
        sound();
      }
      break;
    case "choice": {
      const preview = previewChoice(s, "choice", +value);
      if (answer(s, +value)) {
        s.outcome.changes = preview.changes;
        commit();
        sound();
      }
      break;
    }
    case "migrate":
      if (moveDraft) finishForm(moveDraft);
      break;
    case "inherit":
      archiveBusy = true;
      try {
        if (!heirsFor(s).some((p) => p.id === value)) break;
        await putRecord({ ...currentEntry(), state: null });
        if (continueFamily(s, value)) {
          changePage("life");

          commit();
          sound(true);
        }
      } finally {
        archiveBusy = false;
      }
      break;
    case "journalFilter":
      journalFilter = value;
      sectionWindow("journal");
      break;
    case "heirPlan":
      dynastyFilter = "heirs";
      sectionWindow("dynasty");
      break;
    case "growFamily":
    case "nameHeir":
    case "clearHeir":
      if (
        action === "growFamily"
          ? growFamily(s)
          : nameHeir(s, action === "clearHeir" ? null : value)
      ) {
        viewRevision++;
        commit();
        sectionWindow("dynasty");
      }
      break;
    case "dynastyFilter":
      dynastyFilter = value;
      sectionWindow("dynasty");
      break;
    case "star": {
      const item = s.log[+value];
      if (item) {
        const k = memoryKey(item);
        s.stars = s.stars.includes(k)
          ? s.stars.filter((x) => x !== k)
          : [...s.stars, k];
        save();
        sectionWindow("journal");
      }
      break;
    }
  }
}
document.addEventListener("click", (e) =>
  onClick(e).catch(() =>
    toast("Не удалось завершить действие. Попробуйте ещё раз."),
  ),
);
document.addEventListener("change", async (e) => {
  if (e.target.id === "import-albums") {
    const note = document.querySelector("#transfer-note");
    try {
      const rows = await importAlbums(e.target.files[0]),
        ids = new Set(archiveRows.map((r) => r.id));
      let count = 0;
      for (const r of rows)
        if (!ids.has(r.id)) {
          await putRecord(r);
          count++;
          ids.add(r.id);
        }
      if (note) note.textContent = "Добавлено альбомов: " + count + ".";
      await archive();
    } catch (err) {
      if (note) note.textContent = err.message;
    }
    return;
  }
  if (
    ["move-country", "move-type", "move-city"].includes(e.target.id) &&
    moveDraft
  ) {
    if (e.target.id === "move-country") moveDraft.country = e.target.value;
    if (e.target.id === "move-type") moveDraft.type = e.target.value;
    moveDraft.cityId = e.target.id === "move-city" ? e.target.value : "";
    moveWindow();
    return;
  }
  if (e.target.id === "firm-sector") {
    companyForm(e.target.value, dlg.querySelector("#firm-name").value);
    return;
  }
  if (e.target.dataset.change === "journalYear") {
    journalYear = e.target.value;
    sectionWindow("journal");
    return;
  }
  if (e.target.dataset.change === "journalOwner") {
    journalOwner = e.target.value;
    sectionWindow("journal");
    return;
  }
  if (e.target.dataset.plan) {
    if (
      draftPlan &&
      setSpending(
        { ...s, spending: draftPlan },
        e.target.dataset.plan,
        e.target.value,
      )
    )
      spendWindow();
    return;
  }
  if (e.target.dataset.change === "currency" && setCurrency(e.target.value)) {
    viewRevision++;
    const expense = !!dlg.querySelector("#expenses-panel"),
      finance = !!dlg.querySelector("#finance-panel");
    render();
    if (expense) spendWindow();
    else if (finance) balance();
    else settings();
    return;
  }
  if (
    e.target.dataset.change === "catalog-group" &&
    windows.key() === spendingTitle
  ) {
    catalogGroup = e.target.value;
    spendWindow();
    dlg.querySelector(".dialog-body").scrollTop = 0;
    dlg
      .querySelector("[data-change=catalog-group]")
      ?.focus({ preventScroll: true });
    return;
  }
  if (
    e.target.dataset.change === "life-speed" &&
    SPEEDS.includes(Number(e.target.value))
  ) {
    s.clock.speed = Number(e.target.value);
    lastTick = performance.now();
    commit();
    return;
  }
  if (e.target.dataset.change === "pace") {
    s.clock.minutes = Number(e.target.value);
    commit();
    settings();
  }
  if (e.target.dataset.change === "country") countryDraft = e.target.value;
  if (e.target.dataset.change === "draw") drawDraft = e.target.value;
  if (e.target.dataset.change === "minutes") durationDraft = +e.target.value;
  if (e.target.dataset.change === "gentle") gentleDraft = e.target.checked;
});
main.addEventListener(
  "toggle",
  (event) => {
    if (!event.target.matches(".choice-preview")) return;
    lastTick = performance.now();
    const label = document.querySelector("#clock-status");
    if (label)
      label.textContent = main.querySelector(".choice-preview[open]")
        ? "Просмотр последствий"
        : s.dead
          ? "Жизнь завершена"
          : s.clock.paused
            ? "На паузе"
            : s.gate
              ? "Ожидает решения"
              : "Время идёт";
  },
  true,
);
document.addEventListener("input", (e) => {
  if (e.target.id === "journal-search") {
    journalQuery = e.target.value;
    dlg.querySelector("#journal-results").innerHTML = journalResults();
    return;
  }
  if (e.target.id === "search") {
    query = e.target.value;
    document.querySelector("#atlas-list").innerHTML = atlasList();
  }
  if (e.target.id === "film-slider") {
    stopFilm();
    setFilm(+e.target.value);
    document.querySelector("#film-play").textContent = "▶ Смотреть фильм";
  }
});
dlg.addEventListener("cancel", (e) => {
  e.preventDefault();
  stepBack();
});
dlg.addEventListener("click", (e) => {
  if (e.target !== dlg) return;
  const r = dlg.getBoundingClientRect();
  if (
    e.clientX < r.left ||
    e.clientX > r.right ||
    e.clientY < r.top ||
    e.clientY > r.bottom
  ) {
    if (stopReel) finishBirthReveal();
    else closeWindows();
  }
});

document.addEventListener("visibilitychange", () => {
  lastTick = performance.now();
  if (document.hidden && s) save();
});
window.addEventListener("pagehide", () => {
  if (s) save();
});
function tick() {
  const now = performance.now(),
    delta = now - lastTick;
  lastTick = now;
  if (page === "home") {
    const el = document.querySelector("#birth-counter");
    if (el)
      el.textContent = num(
        Math.floor(((Date.now() - openedAt) * birthsPerSecond) / 1000),
      );
    return;
  }
  if (
    page !== "life" ||
    s.awaitingBirthStart ||
    document.hidden ||
    dlg.open ||
    archiveBusy ||
    scene?.presenting() ||
    s.dead ||
    main.querySelector(".choice-preview[open]")
  )
    return;
  const quarter = Math.floor(s.clock.fraction * 4),
    serial = s.logSerial;
  const crossed = elapse(s, Math.min(delta, 2000), prefs.auto);
  if (crossed || serial !== s.logSerial) {
    save();
    render();
    if (s.dead) preserve();
  } else if (page === "life") {
    if (quarter !== Math.floor(s.clock.fraction * 4)) scene?.update(model());
    const bar = document.querySelector("#year-fill"),
      months = document.querySelector("#age-months");
    if (bar) bar.style.width = s.clock.fraction * 100 + "%";
    if (months) months.textContent = elapsedMonths(s);
  }
}
if (s) save();
render();
setInterval(tick, 150);
if ("serviceWorker" in navigator)
  window.addEventListener("load", () =>
    navigator.serviceWorker.register("./sw.js").catch(() => {}),
  );
