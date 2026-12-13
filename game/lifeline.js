import { routine, routineCast, PLACE_LABELS } from "./life-settings.js";
import { personalEvent, resolvePersonal } from "./pastimes.js";
import { resolveFamilyChoice } from "./close-circle.js";
import { resolveSearch } from "./shopping.js";
import { passMonths } from "./calendar.js";
import { enroll, educationYear, standardOfLiving } from "./education.js";
import { placeKind } from "./relocation.js";
import { offerYear } from "./year-events.js";
import {
  managesFirm,
  migrateFirm,
  resolveBusiness,
  automaticFirmChoice,
  firmInCity,
} from "./business.js";
import {
  aidTerms,
  splitHousehold,
  decideIndependence,
  stopAid,
  applySpendingPlan,
  healthLimit,
} from "./living.js";
import {
  resolvePromotion,
  tryProfession,
  definition,
  startJob,
  currentJob,
  jobName,
  migrateEmployment,
  normalizeOffer,
} from "./employment.js";
import { transferShared } from "./shared-wallet.js";
import { couple, partnerOf, sharesHome } from "./relationships.js";
import { COUNTRIES } from "../data/countries.js";
import { residence, restoreBirthplace } from "./birthplace.js";
import { drawCity } from "../data/cities.js";
import { historicalAt } from "../data/biography.js";
import { conflictAt } from "../data/conflict.js";
import { countrySocial } from "../data/social.js";
import {
  DIRECTIONS,
  directionState,
  setDirection,
  trainYear,
} from "./directions.js";
import {
  makeCrossroad,
  presentCrossroad,
  resolveCrossroad,
} from "./crossroads.js";
import { milestoneFor, turningPoint } from "./turning-points.js";
import {
  newGame,
  advance,
  act,
  decide,
  succeed,
  random,
  player,
  age,
  relationship,
  statistics,
  baseIncome,
  salary,
  annualBudget,
  worth,
  descendants,
  welcomeChild,
  addLog,
  currentStory,
  person,
} from "./simulation.js";

const cap = (n) => Math.max(0, Math.min(100, n));
const pick = (s, a) => a[Math.floor(random(s) * a.length)];
export const SPEEDS = [1, 2, 4, 8, 16];
export const DREAMS = [
  {
    id: "discovery",
    icon: "flask",
    name: "Сделать открытие",
    goal: "Стать учёным и набрать 75 знаний.",
    met: (s) => s.career === "science" && s.edu >= 75,
  },
  {
    id: "family",
    icon: "heart",
    name: "Собрать большую семью",
    goal: "Воспитать двоих детей и сохранить близость с ними.",
    met: (s) =>
      descendants(s).filter((p) => p.parents.includes(s.active) && p.bond >= 60)
        .length >= 2,
  },
  {
    id: "company",
    icon: "shop",
    name: "Построить корпорацию",
    goal: "Расширить семейное предприятие до восьмого уровня.",
    met: (s) => s.company.level >= 8,
  },
  {
    id: "country",
    icon: "flag",
    name: "Возглавить страну",
    goal: "Победить на президентских выборах.",
    met: (s) => s.rank === 3,
  },
  {
    id: "artist",
    icon: "music",
    name: "Выйти на большую сцену",
    goal: "Стать артистом и поднять репутацию до 65.",
    met: (s) => s.career === "arts" && s.rep >= 65,
  },
  {
    id: "home",
    icon: "home",
    name: "Найти свой дом",
    goal: "Купить дом и накопить годовой доход страны.",
    met: (s) =>
      s.housing === "owned" && s.cash + (s.savings ?? 0) >= baseIncome(s),
  },
  {
    id: "world",
    icon: "globe",
    name: "Увидеть мир",
    goal: "Пожить в трёх странах.",
    met: (s) => new Set(s.visited).size >= 3,
  },
  {
    id: "wealth",
    icon: "coin",
    name: "Стать миллионером",
    goal: "Довести чистый капитал до миллиона долларов.",
    met: (s) => worth(s) >= 1e6,
  },
];

const placeName = (code) =>
  COUNTRIES.find((c) => c.code === code)?.name ?? code;
export const currentCity = (s) => s.city?.name ?? placeName(s.country);
export function yearsDuration(s) {
  return (
    (s.clock.minutes * 60000) /
    Math.max(40, statistics(s).lifeExpectancy + (s.era === "future" ? 9 : 0))
  );
}
export function sceneModel(s) {
  const me = player(s);
  const place = routine(s);
  return {
    seed: me.seed,
    gender: me.gender,
    age: age(s),
    era: s.era,
    country: s.country,
    terrain: s.city?.terrain ?? "plains",
    settlement: placeKind(s.city),
    standard: standardOfLiving(s),
    education: me.education?.track ?? null,
    setting: currentJob(s) ? "office" : (me.education?.track ?? null),
    dead: s.dead,
    cues: s.sceneCues ?? [],
    lifeId: s.lifeId,
    localFirm: firmInCity(s.company, s)
      ? {
          sector: s.company.sector,
          jobs: s.company.jobs ?? 0,
          level: s.company.level,
        }
      : null,
    city: s.city?.name,
    housing: s.housing,
    pet: s.flags.includes("pet_dog")
      ? "dog"
      : s.flags.includes("pet_cat")
        ? "cat"
        : null,
    moment: s.visualMoment ?? "",
    place,
    placeLabel: PLACE_LABELS[place],
    companions: routineCast(s, place),
  };
}
function shot(s, label = "") {
  const { cues, ...model } = sceneModel(s);
  return {
    year: s.year,
    age: age(s),
    label:
      label ||
      s.log.find((e) => e.year === s.year && e.owner === s.active)?.title ||
      "Ещё один год",
    model,
  };
}
function locate(s) {
  s.city = residence(
    s.country,
    s.era,
    drawCity(s.country, () => random(s)),
    player(s).seed + "|" + s.year,
  );
  return s.city;
}
function kinAtBirth(s) {
  const me = player(s);
  for (const id of me.parents) {
    const parent = s.people[id];
    if (!parent || parent.parents.length) continue;
    const grandparents = ["f", "m"].map((g) => {
      const grand = person(
        s,
        g,
        parent.born - 22 - Math.floor(random(s) * 14),
        parent.surname,
      );
      if (s.year - grand.born > 58 && random(s) < 0.32)
        grand.died =
          grand.born + Math.max(44, Math.floor((s.year - grand.born) * 0.88));
      return grand;
    });
    parent.parents = grandparents.map((p) => p.id);
    couple(grandparents[0], grandparents[1], "married", null);
  }
}
function newPeer(s, born, stamp) {
  const p = newGame({
    era: s.era,
    year: born,
    world: s.world,
    seed: Math.floor(random(s) * 0xffffffff),
    draw: s.drawRule,
  });
  locate(p);
  player(p).birthCity = currentCity(p);
  player(p).birthArea = p.city?.area;
  p.style = pick(p, [
    "family",
    "artist",
    "science",
    "company",
    "home",
    "country",
  ]);
  p.instant = stamp;
  p.livingStandard = standardOfLiving(p);
  delete p.world;
  p.log[0].text =
    currentCity(p) + ", " + placeName(p.country) + ". " + p.origin + ".";
  return p;
}
function stepPeer(p, s) {
  if (p.dead) return;
  p.world = s.world;
  p.nearbyJobs = [s, ...s.peers.filter((peer) => peer !== p)].reduce(
    (n, life) =>
      n + (firmInCity(life.company, p) ? (life.company.jobs ?? 0) : 0),
    0,
  );
  const a = age(p);
  const turn = milestoneFor(p, a);
  if (["school", "education", "university"].includes(turn)) {
    p.turn = turn;
    const options = turningPoint(p).choices;
    const index = (player(p).seed + a) % options.length;
    const detail = enroll(p, options[index][1]);
    addLog(p, options[index][0], detail, "choice");
    p.turn = null;
  }
  if (
    a >= 6 &&
    a < 18 &&
    !["home", "trade"].includes(player(p).education?.track)
  )
    act(p, "study");
  if (a === 6) act(p, "friend");
  if (a >= 16 && p.career === "none") {
    const target = {
      science: "science",
      company: "employee",
      artist: "arts",
      country: "politics",
      home: "employee",
      family: "trade",
    }[p.style];
    act(p, target);
  }
  if (a >= 20 && a < 45 && !partnerOf(p) && random(p) < 0.15) act(p, "partner");
  else if (partnerOf(p) && player(p).union === "dating" && random(p) < 0.22)
    act(p, "marry");
  if (a >= 20 && a < 43 && random(p) < (p.style === "family" ? 0.23 : 0.06))
    act(p, "child");
  if (
    p.style === "company" &&
    a >= 21 &&
    !p.company.level &&
    p.cash >= baseIncome(p) * 1.2
  )
    act(p, "found", { name: "Дом " + player(p).surname, sector: "service" });
  if (p.company.opportunity)
    resolveBusiness(p, automaticFirmChoice(p), random, addLog);
  if (p.career === "politics") {
    act(p, "community");
    act(p, "election");
  }
  if (p.housing !== "owned" && a > 24 && random(p) < 0.2) act(p, "buy");
  if (a > 18 && p.career !== "none" && random(p) < 0.18) act(p, "master");
  if (!p.outcome && a % 5 === 0)
    decide(p, Math.floor(random(p) * currentStory(p).options.length));
  advance(p, 1, (a + 1) % 5 === 0);
  if (!p.dead) educationYear(p, addLog);
  p.livingStandard = standardOfLiving(p);
  delete p.world;
}
function generationData(s, stamp) {
  s.yearEvent = null;
  s.eventYears = {};
  const p = player(s);
  s.instant = stamp;
  s.lifeId = [stamp, p.seed, p.born].join("-");
  s.drawRule ??= "births";
  s.visited = [s.country];
  s.queuedGates = [];
  s.directions = [];
  s.directionCursor = 0;
  s.lastTraining = null;
  s.album = [];
  s.stars = [];
  s.quietSeen = [];
  s.monthlySeen = {};
  s.sceneCues = [];
  s.sceneSerial = 0;
  s.turn = null;
  s.crossroad = null;
  s.recentCrossroads = [];
  s.dream = null;
  s.dreamDone = false;
  s.offer = null;
  s.will = null;
  s.contract ??= null;
  s.visualMoment = "";
  s.gate = null;
  s.peers = Array.from({ length: 4 }, () => newPeer(s, p.born, stamp));
  for (let i = 0; i < age(s); i++)
    for (const peer of s.peers) stepPeer(peer, s);
  s.nextDecision = Math.max(4, age(s) + 3);
  s.album.push(shot(s, age(s) ? "Начало новой главы" : "Рождение"));
}
function restoreApplication(s) {
  const a = s.application;
  if (!a) return;
  delete s.application;
  const role = definition(a.profession);
  if (role && !s.dead) {
    const result = tryProfession(s, role, a, baseIncome(s), random);
    addLog(
      s,
      "Результат выбора профессии",
      result || "Набор на должность завершён.",
      "career",
    );
  }
}
export function prepareLife(
  s,
  { minutes = 10, stamp = Math.floor(Date.now() / 1000) } = {},
) {
  restoreApplication(s);
  if (!s.dead) s.health = Math.min(s.health, healthLimit(age(s)));
  migrateFirm(s);
  if (age(s) >= 18 && !s.adulthood) splitHousehold(s, true);
  migrateEmployment(s, salary(s), baseIncome(s));
  normalizeOffer(s, baseIncome(s));
  if (
    managesFirm(s) &&
    !s.directions?.includes("employment") &&
    !currentJob(s) &&
    s.offer
  ) {
    s.offer = null;
    if (s.gate === "job") s.gate = null;
    resumeDecisions(s);
  }
  if (s.realtimeVersion === 1) {
    for (const peer of s.peers ?? []) {
      const model = { ...peer, world: s.world };
      if (peer.application) {
        peer.world = s.world;
        restoreApplication(peer);
        delete peer.world;
      }
      migrateFirm(peer);
      if (!peer.dead)
        peer.health = Math.min(peer.health, healthLimit(age(peer)));
      if (age(peer) >= 18 && !peer.adulthood) splitHousehold(peer, true);
      migrateEmployment(peer, salary(model), baseIncome(model));
    }
    directionState(s);
    if (s.city && !s.city.area)
      s.city = residence(
        s.country,
        s.era,
        s.city,
        player(s).seed + "|" + player(s).born,
      );
    restoreBirthplace(s, player(s));
    if (age(s) > 0 && !s.yearEvent && !s.eventYears && !s.dead && !s.gate)
      offerYear(s);
    s.eventYears ??= {};
    return s;
  }
  const me = player(s);
  locate(s);
  me.birthCity ??=
    me.birthplace === s.country
      ? currentCity(s)
      : drawCity(me.birthplace ?? s.country, () => random(s))?.name;
  restoreBirthplace(s, me);
  kinAtBirth(s);
  s.savings ??= 0;
  s.investment ??= 0;
  s.insured ??= false;
  s.clock = { minutes, speed: 1, paused: false, fraction: 0 };
  generationData(s, stamp);
  s.realtimeVersion = 1;
  const pop = countrySocial(s.country, s.era);
  if (age(s) === 0) {
    const min = pop.fertility ?? 2;
    if (random(s) < Math.min(0.8, min / 5)) {
      const sib = person(
        s,
        random(s) < 0.5 ? "f" : "m",
        me.born - 1 - Math.floor(random(s) * 8),
        me.surname,
        [...me.parents],
      );
      sib.birthCity = me.birthCity;
      sib.birthArea = me.birthArea;
    }
    s.log.find((e) => e.title === "Рождение").text =
      me.name +
      " " +
      me.surname +
      ". " +
      me.birthCity +
      ", " +
      placeName(s.country) +
      ". " +
      s.origin +
      ".";
    localHistory(s);
  } else if (age(s) >= 13 && !s.dead) s.gate = "dream";
  return s;
}
export function startLife(options = {}) {
  const s = newGame(options);
  s.gentle = Boolean(options.gentle);
  s.drawRule = options.draw ?? "births";
  return prepareLife(s, options);
}
export function dreamCheck(s) {
  const d = DREAMS.find((x) => x.id === s.dream);
  if (!s.dreamDone && d?.met(s)) {
    s.dreamDone = true;
    s.joy = cap(s.joy + 10);
    addLog(s, "Мечта сбылась", d.name + ".", "dream");
  }
}
export function chooseDream(s, id) {
  const dream = DREAMS.find((d) => d.id === id);
  if (s.dead || age(s) < 13 || s.dream || !dream) return false;
  s.dream = id;
  if (s.gate === "dream") s.gate = null;
  addLog(s, "Появилась мечта", dream.name + ". " + dream.goal, "dream");
  dreamCheck(s);
  return true;
}

export function acceptOffer(s, yes) {
  if (s.dead || s.adulthood?.pending || !s.offer) return false;
  const job = s.offer;
  if (yes) {
    startJob(s, job);
    stopAid(s, addLog);
  }
  addLog(
    s,
    yes ? "Новая работа" : "Вакансия отклонена",
    job.title + " · " + job.employer + ".",
    "career",
    yes ? "work" : undefined,
  );
  s.offer = null;
  if (s.gate === "job") s.gate = null;
  return true;
}
export function answer(s, index) {
  if (!decide(s, index)) return false;
  if (s.gate === "choice") s.gate = null;
  dreamCheck(s);
  return true;
}
export function chooseTurn(s, index) {
  const turn = turningPoint(s),
    option = turn?.choices[index];
  if (s.dead || s.gate !== "turn" || !option) return false;
  const [label, effect] = option;
  const actionId = { mentor: "community", retire: "quit" }[effect] ?? effect;
  let detail = label + ".",
    moment;
  if (effect.startsWith("learn:")) {
    detail = label + ". " + enroll(s, effect);
    const track = player(s).education.track;
    moment = ["work", "home", "trade"].includes(track)
      ? "work"
      : track === "evening" || track === "mixed"
        ? "study"
        : "school";
  } else if (!["solo", "later", "archive"].includes(effect)) {
    // Story opportunities are independent of the two discretionary activities.
    const budget = s.actionsLeft,
      used = [...s.used];
    s.actionsLeft = 2;
    s.used = s.used.filter((k) => k !== actionId);
    const done = takeAction(s, actionId);
    s.actionsLeft = budget;
    s.used = used;
    if (!done) {
      s.joy = cap(s.joy + 2);
    }
  }
  if (effect === "solo") s.joy = cap(s.joy + 4);
  if (effect === "later" && !s.flags.includes("family_later"))
    s.flags.push("family_later");
  if (effect === "archive" && !s.flags.includes("family_archive"))
    s.flags.push("family_archive");
  if (effect === "mentor") s.flags.push("master_school");
  s.gate = null;
  s.turn = null;
  addLog(s, turn.title, detail, "choice", moment);
  if (turn.fact) s.log[0].fact = turn.fact;
  dreamCheck(s);
  return true;
}
export function takeAction(s, id, target) {
  const country = s.country;
  if (!act(s, id, target)) return false;
  if (id === "move" && country !== s.country) s.visited.push(s.country);
  if (
    [
      "child",
      "partner",
      "move",
      "found",
      "election",
      "buy",
      "cohabit",
      "rent",
      "returnHome",
    ].includes(id) ||
    (id === "marry" && player(s).union === "married")
  )
    s.album.push(shot(s, s.log[0].title));
  for (const p of Object.values(s.people))
    if (p.born === s.year && !p.birthCity) restoreBirthplace(s, p);
  dreamCheck(s);
  return true;
}
export function finishPurchaseSearch(s, kind, id, key, name) {
  if (!resolveSearch(s, kind, id, key, name, addLog)) return false;
  if (key !== "cancel") {
    s.album.push(shot(s, s.log[0].title));
    dreamCheck(s);
  }
  return true;
}
export function moneyAction(s, id, target) {
  if (s.dead || s.adulthood?.pending || age(s) < 16) return false;
  const b = baseIncome(s),
    amount = Math.round(Math.max(1, Math.min(b * 0.5, s.cash * 0.35)));
  let label, text;
  if (id === "sharedDeposit" || id === "sharedWithdraw") {
    const mate = sharesHome(player(s)) ? partnerOf(s) : null;
    const deposit = id === "sharedDeposit",
      sum = deposit ? amount : (s.sharedWallet?.own ?? 0);
    if (
      age(s) < 18 ||
      !transferShared(s, mate, deposit ? "deposit" : "withdraw", sum)
    )
      return false;
    label = deposit ? "Пополнен семейный счёт" : "Возврат с семейного счёта";
    text =
      (deposit ? "С личного счёта переведено " : "На личный счёт возвращено ") +
      sum.toLocaleString("ru") +
      " $.";
  } else if (id === "save" || id === "invest") {
    if (s.cash < amount) return false;
    s.cash -= amount;
    if (age(s) < 18) {
      const k = id === "save" ? "savings" : "investment",
        mine = Math.min(amount, s.youthPay ?? 0);
      s.youthPay = (s.youthPay ?? 0) - mine;
      s.youthAssets ??= {};
      s.youthAssets[k] = (s.youthAssets[k] ?? 0) + mine;
    }
    if (id === "save") s.savings += amount;
    else s.investment += amount;
    label = id === "save" ? "Сберегательный вклад" : "Покупка паёв";
    text = "Переведено " + amount.toLocaleString("ru") + " $.";
  } else if (id === "withdraw" || id === "redeem") {
    const key = id === "withdraw" ? "savings" : "investment";
    if (s[key] <= 0) return false;
    if (age(s) < 18 && s.youthAssets?.[key]) {
      s.youthPay = (s.youthPay ?? 0) + Math.min(s[key], s.youthAssets[key]);
      s.youthAssets[key] = 0;
    }
    s.cash += s[key];
    s[key] = 0;
    label = id === "withdraw" ? "Вклад закрыт" : "Паи проданы";
    text = "Средства доступны на счёте.";
  } else if (id === "insurance") {
    if (!s.insured && s.cash < Math.round(b * 0.025)) return false;
    s.insured = !s.insured;
    if (s.insured) {
      s.cash -= Math.round(b * 0.025);
      s.policyPaidUntil = s.year + 1;
    }
    label = s.insured ? "Оформлена страховка" : "Полис закрыт";
    text =
      "Покрытие расходов на болезнь " +
      (s.insured ? "действует." : "завершено.");
  } else if (id === "will") {
    const p = descendants(s).find((p) => p.id === target);
    if (!p) return false;
    s.will = p.id;
    label = "Составлено завещание";
    text = p.name + " получит семейное имущество.";
  } else return false;
  addLog(s, label, text, "money");
  dreamCheck(s);
  return true;
}
function localHistory(s) {
  for (const e of historicalAt(s.year, s.country)) {
    addLog(s, e.title, e.text, "history");
    s.log[0].source = e.source;
  }
  const active = conflictAt(s.country, s.year);
  if (
    active === true &&
    !s.gentle &&
    (s.conflictCountry !== s.country || s.conflictYear !== s.year - 1)
  ) {
    addLog(
      s,
      "Страна в международной хронике",
      "В этом году UCDP отмечает конфликт вокруг власти или территории страны. Местные новости становятся темой разговоров в семье.",
      "history",
    );
    s.log[0].source = "https://ucdp.uu.se/downloads/";
  }
  s.conflictCountry = s.country;
  s.conflictYear = active === true ? s.year : null;
}
function annualDetails(s) {
  const b = baseIncome(s),
    a = age(s),
    social = countrySocial(s.country, s.era);
  localHistory(s);
  const investmentRate =
    s.market === "slump" ? 0.87 : s.market === "boom" ? 1.16 : 1.045;
  if (age(s) < 18 && s.youthAssets) {
    s.youthAssets.savings = Math.min(
      Math.round((s.savings ?? 0) * 1.018),
      Math.round((s.youthAssets.savings ?? 0) * 1.018),
    );
    s.youthAssets.investment = Math.min(
      Math.round((s.investment ?? 0) * investmentRate),
      Math.round((s.youthAssets.investment ?? 0) * investmentRate),
    );
  }
  if (s.savings) s.savings = Math.round(s.savings * 1.018);
  if (s.investment) s.investment = Math.round(s.investment * investmentRate);
  if (s.insured && a >= 16 && s.year > (s.policyPaidUntil ?? 0)) {
    const premium = Math.max(1, Math.round(b * 0.025));
    if (s.cash < premium) {
      s.insured = false;
      addLog(
        s,
        "Страховка закончилась",
        "На следующий взнос не хватило денег.",
        "money",
      );
    } else {
      s.cash -= premium;
      s.lastBudget.premium = premium;
    }
  }

  educationYear(s, addLog);
  if (
    a >= 8 &&
    a <= 17 &&
    !["home", "trade", "independent"].includes(player(s).education?.track) &&
    Number.isFinite(social.school) &&
    random(s) < Math.min(1, social.school / 100)
  )
    s.edu = cap(s.edu + 1);
  if (a === 18) {
    const graduated = ["upper", "evening"].includes(player(s).education?.track);
    addLog(
      s,
      "Совершеннолетие",
      "Теперь доступны работа, семья и своё дело.",
      "life",
      graduated ? "graduation" : undefined,
    );
  }
  if (a === 65) {
    addLog(
      s,
      "Время пенсии",
      "Можно продолжить работу или оставить профессию.",
      "life",
      "retirement",
    );
  }
  const risk =
    a < 5 && Number.isFinite(social.under5)
      ? Math.min(
          0.1,
          1 - Math.pow(1 - Math.min(0.99, social.under5 / 1000), 1 / 5),
        )
      : a > 64
        ? 0.075
        : 0.028;
  if (!s.gentle && random(s) < risk) {
    s.health = cap(s.health - 5);
    let cost = a >= 18 ? Math.round(b * 0.14) : 0;
    if (s.insured || s.contract?.benefit === "health")
      cost = Math.round(cost * 0.15);
    s.lastBudget.treatment = cost;
    if (cost > s.cash) {
      s.lastBudget.borrowed += cost - s.cash;
      s.debt += cost - s.cash;
      s.cash = 0;
    } else s.cash -= cost;
    addLog(
      s,
      "Дни восстановления",
      cost
        ? "Лечение обошлось семье в " + cost.toLocaleString("ru") + " $."
        : "Близкие помогают пережить болезнь.",
      "health",
      "illness",
    );
  }
}
export function chooseIndependence(s, choice) {
  if (
    s.dead ||
    s.gate !== "adulthood" ||
    !decideIndependence(s, choice, baseIncome(s), random, addLog)
  )
    return false;
  s.gate = null;
  resumeDecisions(s);
  return true;
}
export const choosePromotion = (s, yes) => resolvePromotion(s, yes, addLog);
export const chooseBusiness = (s, choice) =>
  resolveBusiness(s, choice, random, addLog);
export function resumeDecisions(s) {
  if (
    (s.gate === "promotion" && !s.promotionOffer) ||
    (s.gate === "company" && !s.company.opportunity) ||
    (s.gate === "job" && !s.offer)
  )
    s.gate = null;
  if (s.gate === "personal" && !personalEvent(s)) s.gate = null;
  if (s.dead || s.gate) return;
  if (personalEvent(s)) {
    s.gate = "personal";
    return;
  }
  while (s.queuedGates?.length) {
    const g = s.queuedGates.shift();
    if (
      (g === "job" && !s.offer) ||
      (g === "promotion" && !s.promotionOffer) ||
      (g === "company" && !s.company.opportunity)
    )
      continue;
    s.gate = g;
    break;
  }
}
function finishYearChoice(s, text, moment) {
  s.yearEvent.resolved = true;
  addLog(s, s.yearEvent.title, text, "choice", moment);
}
export function chooseYearEvent(s, index, target) {
  const event = s.yearEvent,
    option = event?.choices[index];
  if (
    s.dead ||
    s.gate ||
    !option ||
    event.resolved ||
    s.year !== event.year ||
    event.owner !== s.active
  )
    return false;
  const id = option.effect;
  if (id.startsWith("kin:"))
    return resolveFamilyChoice(s, event, Number(id.slice(4)));
  if (id === "backToSchool") {
    if (player(s).education?.track !== "home" || age(s) >= 16) return false;
    const result = enroll(s, "learn:mixed");
    finishYearChoice(s, result, "school");
    return true;
  }
  if (id === "plan") {
    const changes = applySpendingPlan(s, target);
    if (!changes) return false;
    finishYearChoice(
      s,
      changes.length
        ? changes.join(". ") + "."
        : "Годовой план расходов сохранён.",
    );
    return true;
  } else if (
    [
      "save",
      "withdraw",
      "invest",
      "redeem",
      "insurance",
      "will",
      "sharedDeposit",
      "sharedWithdraw",
    ].includes(id)
  ) {
    if (!moneyAction(s, id, option.target)) return false;
  } else if (id !== "pass" && !takeAction(s, id, option.target ?? target))
    return false;
  if (id === "pass") finishYearChoice(s, option.label + ".");
  else event.resolved = true;
  return true;
}
export function nextYear(s, realtime = false) {
  resumeDecisions(s);
  if (s.dead || s.gate) return false;
  if (!realtime) passMonths(s, s.clock.fraction, 1);
  s.clock.fraction = 11 / 12;
  if (s.yearEvent && !s.yearEvent.resolved)
    finishYearChoice(s, "Год прошёл своим чередом.");
  s.yearEvent = null;
  trainYear(s, takeAction);
  const next = age(s) + 1,
    ask = next >= s.nextDecision,
    turn = milestoneFor(s, next),
    country = s.country;
  s.visualMoment = "";
  s.clock.fraction = 0;
  advance(s, 1, ask && !turn && next !== 13);
  for (const peer of s.peers) stepPeer(peer, s);
  if (!s.dead) {
    annualDetails(s);
    const queue = [];
    if (s.adulthood?.pending) queue.push("adulthood");
    if (next === 5) queue.push("direction");
    if (next >= 13 && !s.dream) queue.push("dream");
    if (turn) {
      s.turn = turn;
      queue.push("turn");
    }
    if (s.offer) queue.push("job");
    if (s.promotionOffer) queue.push("promotion");
    if (s.company.opportunity) queue.push("company");
    if (ask && !queue.some((g) => g !== "company")) {
      s.crossroad = age(s) >= 18 && random(s) < 0.56 ? makeCrossroad(s) : null;
      queue.unshift(s.crossroad ? "crossroad" : "choice");
    }
    s.queuedGates = queue;
    resumeDecisions(s);
    if (ask) s.nextDecision = next + 4 + Math.floor(random(s) * 4);
    dreamCheck(s);
  }
  if (!realtime) offerYear(s);
  if (s.country !== country) locate(s);
  s.lastBudget.closingCash = s.cash;
  s.lastBudget.closingDebt = s.debt;
  addLog(
    s,
    "Итоги года",
    "Доход — " +
      s.lastBudget.income +
      " $. Повседневные расходы — " +
      s.lastBudget.expenses +
      " $." +
      (s.lastBudget.dividend
        ? " Компания выплатила " +
          s.lastBudget.dividend +
          " $. Из них в погашение долга ушло " +
          s.lastBudget.dividendPayment +
          " $."
        : "") +
      (s.lastBudget.treatment
        ? " Лечение — " + s.lastBudget.treatment + " $."
        : ""),
    "budget",
  );
  s.album.push(shot(s));
  return true;
}
export function automaticChoice(s) {
  resumeDecisions(s);
  let done = false;
  while (s.gate) {
    if (!oneAutomaticChoice(s)) break;
    done = true;
    resumeDecisions(s);
  }
  return done;
}
function oneAutomaticChoice(s) {
  if (s.gate === "personal") {
    const key = personalEvent(s)?.key;
    const ids = {
      members: "network",
      regatta: "rest",
      support: "support",
      collectors: "trust",
      retreat: "rest",
      gala: "trust",
      scholarship: "learn",
    };
    return resolvePersonal(s, ids[key], addLog, random);
  }
  if (s.gate === "adulthood") {
    const ok = chooseIndependence(
      s,
      aidTerms(s, baseIncome(s)).chance > 0.5 && random(s) < 0.5
        ? "help"
        : "own",
    );
    return ok;
  }
  if (s.gate === "promotion") return resolvePromotion(s, true, addLog);
  if (s.gate === "company") return chooseBusiness(s, automaticFirmChoice(s));
  if (s.gate === "direction")
    return setDirection(
      s,
      pick(
        s,
        DIRECTIONS.filter((d) => d.age <= age(s)),
      ).id,
    );
  if (s.gate === "crossroad")
    return resolveCrossroad(
      s,
      Math.floor(random(s) * presentCrossroad(s).choices.length),
    );
  if (s.gate === "turn")
    return chooseTurn(
      s,
      Math.floor(random(s) * turningPoint(s).choices.length),
    );
  if (s.gate === "dream") return chooseDream(s, pick(s, DREAMS).id);
  if (s.gate === "job")
    return acceptOffer(s, s.career === "none" || random(s) > 0.45);
  if (s.gate === "choice")
    return answer(s, Math.floor(random(s) * currentStory(s).options.length));
  return false;
}
// Advance only foreground time. Re-evaluate all blockers after every completed year.
export function elapse(s, ms, auto = false) {
  if (s.dead || s.clock.paused || ms <= 0) return 0;
  resumeDecisions(s);
  if (s.gate && auto) automaticChoice(s);
  if (s.gate) return 0;
  let remaining = (ms * s.clock.speed) / yearsDuration(s);
  let crossed = 0;
  while (remaining > 0 && !s.dead) {
    const from = s.clock.fraction,
      to = Math.min(1, from + remaining);
    passMonths(s, from, to);
    s.clock.fraction = to;
    if (to < 1) break;
    remaining -= 1 - from;
    if (auto && s.yearEvent && !s.yearEvent.resolved && !s.gate) {
      const options = s.yearEvent.choices.filter(
        (o) =>
          ![
            "plan",
            "found",
            "move",
            "invest",
            "withdraw",
            "redeem",
            "will",
            "insurance",
          ].includes(o.effect),
      );
      const option = options[Math.floor(random(s) * options.length)];
      if (option) chooseYearEvent(s, s.yearEvent.choices.indexOf(option));
    }
    nextYear(s, true);
    crossed++;
    if (s.gate && auto) automaticChoice(s);
    if (s.gate || s.dead) {
      s.clock.fraction = 0;
      break;
    }
  }
  return crossed;
}
export function heirsFor(s) {
  const list = descendants(s);
  const named = list.find((p) => p.id === s.will);
  return named ? [named] : list;
}
export function growFamily(s) {
  const result = welcomeChild(s);
  if (!result) return false;
  addLog(s, "Пополнение в семье", result, "family", "child");
  s.album.push(shot(s, "Пополнение в семье"));
  dreamCheck(s);
  return true;
}
export function nameHeir(s, id) {
  if (s.dead || s.awaitingBirthStart || id === s.will) return false;
  const p = descendants(s).find((h) => h.id === id);
  if (id !== null && !p) return false;
  s.will = id;
  addLog(
    s,
    "Выбор наследника",
    p
      ? p.name + " продолжит династию после смерти героя."
      : "Семья выберет наследника после смерти героя.",
    "family",
  );
  return true;
}
export function continueFamily(s, id) {
  if (!heirsFor(s).some((p) => p.id === id) || !succeed(s, id)) return false;
  restoreBirthplace(s, player(s));
  const now =
    s.instant +
    (player(s).born - s.people[s.history.at(-1).id].born) * 31556952;
  generationData(s, now);
  s.clock.fraction = 0;
  s.clock.paused = false;
  s.insured = false;
  if (age(s) >= 13) s.gate = "dream";
  else if (age(s) >= 5) s.gate = "direction";
  return true;
}
export function recordOf(s) {
  const p = player(s),
    logs = s.log.filter((l) => l.owner === s.active),
    peers = s.peers.map((peer) => ({
      name: player(peer).name,
      country: peer.country,
      age: age(peer),
      dead: peer.dead,
      income: annualBudget({ ...peer, world: s.world }).pay,
    }));
  const pay = (s.dead ? s.lastBudget?.pay : undefined) ?? annualBudget(s).pay;
  const incomes = COUNTRIES.map((c) =>
    s.era === "past" ? c.past.income : c.income,
  );
  return {
    id: s.lifeId,
    stamp: s.instant,
    name: p.name + " " + p.surname,
    city: p.birthCity,
    area: p.birthArea,
    country: p.birthplace ?? s.country,
    year: p.born,
    end: s.dead ? p.died : null,
    age: age(s),
    gender: p.gender,
    seed: p.seed,
    era: s.era,
    generation: s.generation,
    career: jobName(s),
    employer: currentJob(s)?.employer,
    grade: currentJob(s)?.grade,
    cash: worth(s),
    salary: pay,
    baseIncome: baseIncome(s),
    worldBelow: incomes.filter((n) => n <= pay).length,
    worldCount: incomes.length,
    dream: DREAMS.find((d) => d.id === s.dream)?.name,
    dreamDone: s.dreamDone,
    heirs: descendants(s).length,
    peers,
    stars: s.stars,
    album: s.album,
    log: logs,
  };
}
