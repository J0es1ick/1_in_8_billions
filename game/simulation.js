import { worth } from "./shared-wallet.js";
export { worth };
import { habitsYear } from "./pastimes.js";
import {
  keepHomeOnMove,
  occupiedValue,
  rentalAccounts,
  rentalYear,
} from "./real-estate.js";
import { buyHome } from "./shopping.js";
import { cue } from "./moments.js";
import {
  projectSharedWallet,
  settleSharedWallet,
  closeSharedWallet,
} from "./shared-wallet.js";
import { moveQuote, rentFactor } from "./relocation.js";
import { drawCity } from "../data/cities.js";
import { residence } from "./birthplace.js";
import {
  managesFirm,
  SECTORS,
  startFirm,
  openingCost,
  runFirmYear,
  ownerDividend,
} from "./business.js";
import {
  spendingPlan,
  yearlyWellbeing,
  healthLimit,
  routineGain,
  splitHousehold,
  aidPayment,
  stopAid,
  decideIndependence,
  defaultPlan,
} from "./living.js";
import {
  SKILLS,
  practice,
  qualifications,
  resolvePromotion,
  tryProfession,
  currentJob,
  gradeSalary,
  relativeJob,
  professionsInYear,
  actionForJob,
  vacancy,
  jobRequirement,
  hireChance,
  workProject,
  employmentYear,
  endJob,
  jobName,
} from "./employment.js";
import {
  partnerOf,
  sharesHome,
  married,
  couple,
  partnerRole,
  proposalChance,
  separate,
} from "./relationships.js";
import { COUNTRIES } from "../data/countries.js";
import { STORIES } from "../data/stories.js";
import { BIO_STORIES } from "../data/biography.js";
const allStories = [...STORIES, ...BIO_STORIES];
import {
  familyNames,
  chooseWord,
  ageText,
  ERAS,
  FIRMS,
  RANKS,
} from "./people.js";

export const FORMAT = 1;
const clamp = (v, min = 0, max = 100) => Math.max(min, Math.min(max, v));
const byCode = new Map(COUNTRIES.map((c) => [c.code, c]));
export const countryOf = (s) => byCode.get(s.country);
export const demographics = (c, era, world) =>
  era === "past" ? c.past : (world?.countries[c.code] ?? c);
export function birthPool(era, world, rule = "births") {
  const pool = [];
  let total = 0;
  for (const country of COUNTRIES) {
    const stats = demographics(country, era, world),
      weight = rule === "population" ? stats.population : stats.births;
    if (!(stats.births > 0 && weight > 0)) continue;
    pool.push({ country, weight });
    total += weight;
  }
  return pool.map((entry) => ({ ...entry, chance: entry.weight / total }));
}
export const statistics = (s) => demographics(countryOf(s), s.era, s.world);
export const player = (s) => s.people[s.active];
export const age = (s, p = player(s)) => (p.died ?? s.year) - p.born;
export const baseIncome = (s) =>
  Math.max(
    1,
    Math.round(statistics(s).income * (s.era === "future" ? 1.65 : 1)),
  );
export const worldLead = (s) =>
  Math.round(
    (s.era === "past" ? 7e9 : s.era === "future" ? 7.5e11 : 3.5e11) *
      (1 + 0.18 * Math.sin(s.year / 6)),
  );
export function random(s) {
  s.rng = (Math.imul(1664525, s.rng) + 1013904223) >>> 0;
  return s.rng / 4294967296;
}
function weighted(s, arr, weight) {
  let point = random(s) * arr.reduce((a, x) => a + weight(x), 0);
  return arr.find((x) => (point -= weight(x)) < 0) ?? arr.at(-1);
}
export function addLog(
  s,
  title,
  text,
  kind = "life",
  moment,
  major = true,
  guest,
) {
  s.logSerial = (s.logSerial ?? s.log.length) + 1;
  s.log.unshift({
    id: s.logSerial,
    ...(moment ? { scene: cue(s, moment, major, guest) } : {}),
    ...(s.clock
      ? { month: Math.max(0, Math.min(11, Math.floor(s.clock.fraction * 12))) }
      : {}),
    year: s.year,
    age: age(s),
    owner: s.active,
    title,
    text,
    kind,
  });
}
export function person(s, gender, born, surname = "", parents = []) {
  const pool = familyNames(s.country);
  const p = {
    id: "p" + ++s.serial,
    gender,
    born,
    parents,
    seed: Math.floor(random(s) * 2147483647),
    name: chooseWord(pool[gender === "m" ? 1 : 2], () => random(s)),
    surname: surname || chooseWord(pool[3], () => random(s)),
    bond: 55,
    died: null,
  };
  p.birthplace = s.country;
  s.people[p.id] = p;
  return p;
}
export function relationship(s, p) {
  const me = player(s);
  if (p.id === me.id) return "Вы";
  if (me.parents.includes(p.id)) return p.gender === "f" ? "Мама" : "Папа";
  if (p.parents.includes(me.id)) return p.gender === "f" ? "Дочь" : "Сын";
  if (p.parents.some((id) => s.people[id]?.parents.includes(me.id)))
    return p.gender === "f" ? "Внучка" : "Внук";
  if (me.parents.some((id) => s.people[id]?.parents.includes(p.id)))
    return p.gender === "f" ? "Бабушка" : "Дедушка";
  if (p.id === me.partner) return partnerRole(me, p);
  if (me.formerPartners?.includes(p.id))
    return p.gender === "f" ? "Бывшая партнёрша" : "Бывший партнёр";
  if (me.studyContacts?.mentor === p.id) return "Наставник";
  if (me.studyContacts?.class === p.id)
    return p.gender === "f" ? "Одноклассница" : "Одноклассник";
  if ([me.studyContacts?.campus, me.studyContacts?.evening].includes(p.id))
    return p.gender === "f" ? "Подруга по учёбе" : "Друг по учёбе";
  if (me.friends?.includes(p.id)) return p.gender === "f" ? "Подруга" : "Друг";
  if (p.parents.some((id) => me.parents.includes(id)))
    return p.gender === "f" ? "Сестра" : "Брат";
  return "Родня";
}
export function circle(s, living = true) {
  const me = player(s),
    near = new Set([...(me.friends ?? []), me.partner, ...me.parents]);
  return Object.values(s.people).filter(
    (p) =>
      p.id !== me.id &&
      (!living || p.died === null) &&
      (near.has(p.id) ||
        p.parents.includes(me.id) ||
        p.parents.some((id) => s.people[id]?.parents.includes(me.id)) ||
        p.parents.some((id) => me.parents.includes(id))),
  );
}
export function descendants(s) {
  const people = Object.values(s.people),
    children = new Map();
  for (const p of people)
    for (const parent of p.parents) {
      if (!children.has(parent)) children.set(parent, []);
      children.get(parent).push(p.id);
    }
  const ids = new Set([s.active]);
  for (const id of ids)
    for (const child of children.get(id) ?? []) ids.add(child);
  return people.filter(
    (p) => p.id !== s.active && ids.has(p.id) && p.died === null,
  );
}
export function firmName(s) {
  return s.company.name || "Дом " + player(s).surname;
}
export function firmRank(s) {
  return FIRMS[
    Math.min(FIRMS.length - 1, Math.floor((s.company.level + 1) / 2))
  ];
}
export function salary(s) {
  if (s.career === "business") return 0;
  const job = currentJob(s);
  if (job) return gradeSalary(baseIncome(s), job);
  let factors = {
    none: 0,
    trade: 1,
    employee: 0.87,
    arts: 0.68,
    science: 1.1,
    politics: 0.8,
    business: 0.6,
  };
  const political = s.career === "politics" ? s.rank * 0.43 : 0;
  const contract = s.contract?.career === s.career ? s.contract.pay : 1;
  return Math.round(
    baseIncome(s) *
      contract *
      ((factors[s.career] ?? 0) * (1 + s.edu / 95 + s.xp * 0.095) + political),
  );
}
export function annualBudget(s, closingChildhood = false, settling = false) {
  const me = player(s),
    a = closingChildhood ? 17 : age(s),
    b = baseIncome(s),
    market = s.market === "slump" ? 0.82 : s.market === "boom" ? 1.14 : 1;
  const pay = a >= 14 ? Math.round(salary(s) * market) : 0;
  const household = [];
  if (a < 18 && s.housing === "family")
    for (const id of me.parents) {
      const p = s.people[id];
      if (p?.died === null) household.push(p);
    }
  const partner = s.people[me.partner];
  if (partner?.died === null && sharesHome(me)) household.push(partner);
  const origin =
    s.origin === "Скромный достаток"
      ? 0.58
      : s.origin === "Состоятельная семья"
        ? 1.85
        : 1;
  const adults = household.map((p) => {
    const pension = age(s, p) >= 65;
    const factor =
      (0.68 + (p.seed % 60) / 100) * (me.parents.includes(p.id) ? origin : 1);
    const job = relativeJob(s, p);
    const income = Math.round(
      (pension ? b * 0.44 : job ? gradeSalary(b, job) * market : 0) * factor,
    );
    return {
      id: p.id,
      name: p.name,
      relation: relationship(s, p),
      occupation: job?.title ?? (pension ? "На пенсии" : "Без работы"),
      pension,
      income,
    };
  });
  const familyPay = a < 18 ? adults.reduce((n, p) => n + p.income, 0) : 0;
  const familyExpenses = a < 18 ? Math.round(familyPay * 0.96) : 0;
  const paysLivingCosts = a >= 18 || s.housing !== "family";
  const housing = paysLivingCosts
    ? Math.round(
        b *
          {
            family: 0.11,
            rent: (s.policy === "housing" ? 0.32 : 0.5) * rentFactor(s.city),
            owned: s.homeDetails?.upkeep ?? 0.22,
            street: 0.12,
          }[s.housing],
      )
    : 0;
  const dependants = circle(s).filter(
    (p) => p.parents.includes(me.id) && age(s, p) < 18,
  ).length;
  const dependantsCost = Math.round(b * dependants * 0.065);
  const daily = paysLivingCosts ? Math.round(b * 0.16) + dependantsCost : 0;
  const partnerIncome =
    a >= 18 ? (adults.find((p) => p.id === me.partner)?.income ?? 0) : 0;

  const support = aidPayment(s, s.year + (settling ? 0 : 1)),
    dividend = ownerDividend(s.company);
  const { rentalIncome, propertyCosts } = rentalAccounts(
    s,
    s.year + (settling ? 0 : 1),
  );
  const income = pay + familyPay + support + dividend + rentalIncome;
  const mate = a >= 18 && sharesHome(me) ? partnerOf(s) : null;
  const shared = projectSharedWallet(
    s,
    mate,
    income,
    partnerIncome,
    housing + dependantsCost,
  );
  const fixed =
    propertyCosts + (shared ? 0 : housing) + Math.round(familyExpenses * 0.7);
  const variable =
    daily -
    (shared ? dependantsCost : 0) +
    familyExpenses -
    Math.round(familyExpenses * 0.7);
  const debtDue = age(s) >= 18 ? s.debt + Math.round(s.debt * 0.025) : 0;
  const allocation = spendingPlan(
    s,
    b,
    fixed,
    variable,
    income - (shared?.ownDeposit ?? 0),
    dividend,
    a >= 18 ? debtDue : 0,
  );
  allocation.essential += shared?.ownSpent ?? 0;
  allocation.expenses += shared?.ownSpent ?? 0;
  const sharedChange = shared ? shared.own - shared.openingOwn : 0;
  const net = income - allocation.expenses - sharedChange;
  const otherCash = Math.max(0, s.cash + net - allocation.dividendPayment);
  const payment = Math.min(
    debtDue,
    allocation.dividendPayment + Math.round(otherCash * 0.32),
  );
  return {
    year: s.year,
    personal: a >= 18,
    pay,
    adults,
    familyPay,
    partnerShare: shared?.partnerSpent ?? 0,
    shared,
    sharedChange,
    support,
    rentalIncome,
    propertyCosts,
    dividend,
    income,
    ...allocation,
    net,
    interest: Math.max(0, debtDue - s.debt),
    payment,
  };
}
const BIRTH = {
  id: "first-breath",
  title: "Здравствуй, мир",
  text: "Чьи-то тёплые руки бережно держат вас. За окном шумит жизнь. Что первым привлечёт ваше внимание?",
  options: [
    {
      label: "Потянуться к близким",
      result:
        "Крошечные пальцы сжимают ладонь. Так начинается ваша первая привязанность.",
      delta: { bond: 8, joy: 4 },
      icon: "heart",
    },
    {
      label: "Прислушаться к миру",
      result: "Вы затихаете, различая знакомый голос среди новых звуков.",
      delta: { edu: 4, joy: 2 },
      icon: "spark",
    },
  ],
};
const recurring = [
  {
    id: "day-learn",
    title: "Свободное утро",
    text: "Сегодня никто не торопит. Можно вернуться к давнему вопросу или оставить время для себя.",
    options: [
      {
        label: "Найти ответ",
        result: "Вопрос приводит к новому открытию.",
        delta: { edu: 3 },
      },
      {
        label: "Погулять",
        result: "После прогулки становится легче на душе.",
        delta: { health: 2, joy: 2 },
      },
    ],
  },
  {
    id: "day-visit",
    title: "Встреча по пути",
    text: "По знакомой дороге кто-то машет рукой. Остаться поболтать или пойти дальше?",
    options: [
      {
        label: "Остановиться",
        result: "Короткий разговор неожиданно согревает весь день.",
        delta: { bond: 3, joy: 2 },
      },
      {
        label: "Продолжить путь",
        result: "Остаётся время спокойно закончить свои дела.",
        delta: { edu: 2, health: 1 },
      },
    ],
  },
];
const storyMap = new Map(
  [BIRTH, ...allStories, ...recurring].map((e) => [e.id, e]),
);
export const currentStory = (s) => storyMap.get(s.story) ?? recurring[0];
function qualifies(s, e) {
  const a = age(s),
    r = e.require ?? {},
    me = player(s);
  if (
    ["bio-wrong-bell", "bio-fieldtrip", "bio-tooth"].includes(e.id) &&
    (a < 6 || ["home", "trade", "independent"].includes(me.education?.track))
  )
    return false;
  if (managesFirm(s) && ["platform-job", "child-invite"].includes(e.id))
    return false;
  if (a < e.min || a > e.max || (e.eras && !e.eras.includes(s.era)))
    return false;
  if (
    (r.career === "business"
      ? !s.company.level
      : r.career && s.career !== r.career) ||
    (r.housing && r.housing !== s.housing) ||
    (r.minRep && s.rep < r.minRep) ||
    (r.minEdu && s.edu < r.minEdu) ||
    (r.flag && !s.flags.includes(r.flag))
  )
    return false;
  if (r.kin === "child")
    return Object.values(s.people).some(
      (p) => p.parents.includes(me.id) && p.died === null,
    );
  if (r.kin === "friend")
    return me.friends?.some((id) => s.people[id]?.died === null);
  if (r.kin === "partner")
    return !!me.partner && s.people[me.partner]?.died === null;
  return true;
}
function nextStory(s) {
  const candidates = allStories.filter(
    (e) => qualifies(s, e) && !s.seen.includes(e.id),
  );
  const choice = candidates.length
    ? weighted(
        s,
        candidates,
        (e) => (e.weight ?? 1) * (e.require ? 2.5 : 1) * (e.eras ? 1.6 : 1),
      )
    : recurring[Math.floor(random(s) * recurring.length)];
  s.story = choice.id;
  s.seen.push(choice.id);
  s.outcome = null;
}
function refreshStoryConditions(s) {
  const e = currentStory(s);
  if (!s.outcome && e.require && !qualifies(s, e)) {
    s.seen = s.seen.filter((id) => id !== e.id);
    nextStory(s);
  }
}
export function newGame({
  era = "present",
  country,
  world = null,
  draw = "births",
  year = ERAS[era].year,
  seed = Math.floor(Math.random() * 0xffffffff),
} = {}) {
  const s = {
    format: FORMAT,
    rng: seed >>> 0,
    era,
    year,
    people: {},
    serial: 0,
    active: "",
    country: "",
    generation: 1,
    history: [],
    log: [],
    seen: [],
    flags: [],
    outcome: null,
    story: BIRTH.id,
    used: [],
    actionsLeft: 2,
    dead: false,
    market: "steady",
    marketUntil: year + 5,
    career: "none",
    xp: 0,
    rank: 0,
    electionYear: 0,
    company: { value: 0, level: 0, share: 1, name: "" },
    debt: 0,
    homeValue: 0,
    lastAction: "",
    champion: false,
  };
  s.world = era === "past" ? null : world;
  s.drawRule = draw === "population" ? "population" : "births";
  const pool = birthPool(era, s.world, s.drawRule),
    requested = pool.find((e) => e.country.code === country);
  const drawn = requested ?? weighted(s, pool, (e) => e.weight),
    birthCountry = drawn.country;
  s.country = birthCountry.code;
  const surname = chooseWord(familyNames(s.country)[3], () => random(s));
  const mom = person(s, "f", s.year - 22 - Math.floor(random(s) * 13), surname);
  const dad = person(s, "m", s.year - 22 - Math.floor(random(s) * 16), surname);
  couple(mom, dad, "married", null);
  const me = person(s, random(s) < 0.5 ? "f" : "m", s.year, surname, [
    mom.id,
    dad.id,
  ]);
  s.active = me.id;
  me.birthDraw = {
    rule: s.drawRule,
    manual: Boolean(requested),
    chance: drawn.chance,
  };
  const start = random(s);
  s.origin =
    start < 0.23
      ? "Скромный достаток"
      : start > 0.87
        ? "Состоятельная семья"
        : "Средний достаток";
  s.cash = Math.round(
    baseIncome(s) * (start < 0.23 ? 0.04 : start > 0.87 ? 2 : 0.32),
  );
  Object.assign(s, {
    health: Math.round(64 + random(s) * 29),
    joy: Math.round(57 + random(s) * 27),
    edu: Math.round(5 + random(s) * 14),
    rep: Math.round(5 + random(s) * 8),
    housing: "family",
  });
  addLog(
    s,
    "Рождение",
    `${me.name} ${me.surname}. Место рождения — ${birthCountry.name}. ${s.origin}.`,
  );
  return s;
}
function adjust(s, values, routine = false) {
  for (const k of ["health", "joy", "edu", "rep"])
    if (values[k]) {
      const change = routine ? routineGain(s[k], values[k]) : values[k];
      // Regular rest continues to aid recovery throughout adulthood.
      const gain =
        routine && k === "health" && values[k] > 0
          ? Math.max(change, values[k] * 0.65)
          : change;
      s[k] = Math.min(
        k === "health" ? healthLimit(age(s)) : 100,
        clamp(Math.round((s[k] + gain) * 10) / 10),
      );
    }
  if (values.bond)
    for (const p of circle(s)) p.bond = clamp(p.bond + values.bond);
  if (values.cash) s.cash += Math.round(values.cash * baseIncome(s));
  if (values.debt)
    s.debt = Math.max(0, s.debt + Math.round(values.debt * baseIncome(s)));
  if (values.equity && s.company.value > 0)
    s.company.value = Math.max(
      1,
      Math.round(s.company.value + values.equity * baseIncome(s)),
    );
  if (values.flag && !s.flags.includes(values.flag)) s.flags.push(values.flag);
  settle(s);
}
function settle(s) {
  if (s.cash < 0) {
    s.debt -= s.cash;
    s.cash = 0;
  }
  if (worth(s) >= worldLead(s) && !s.champion) {
    s.champion = true;
    addLog(
      s,
      "Первое состояние мира",
      "Семейные активы превысили капитал крупнейшего соперника в этой симуляции.",
      "money",
    );
  }
}
export function decide(s, i) {
  if (s.dead || s.outcome) return false;
  const e = currentStory(s),
    option = e.options[i];
  if (!option) return false;
  const pet = option.delta?.flag;
  const moment =
    ["pet_dog", "pet_cat"].includes(pet) && !s.flags.includes(pet)
      ? pet.slice(4)
      : undefined;
  adjust(s, option.delta ?? {});
  s.outcome = {
    label: option.label,
    text: option.result,
    delta: option.delta ?? {},
  };
  addLog(s, e.title, option.label + ". " + option.result, "choice", moment);
  return true;
}
function worldTick(s) {
  if (s.year < s.marketUntil) return;
  const c = statistics(s);
  const abroad = weighted(
    s,
    COUNTRIES.filter((x) => x.code !== s.country),
    (x) => demographics(x, s.era, s.world).population,
  );
  const external = demographics(abroad, s.era, s.world);
  const growth = c.growth * 0.72 + external.growth * 0.28;
  const headwind = clamp(
      0.21 - growth * 0.016 + (16000 / (c.income + 16000)) * 0.09,
      0.09,
      0.45,
    ),
    r = random(s);
  s.market =
    r < headwind
      ? "slump"
      : r > Math.max(headwind + 0.1, 0.78 - growth * 0.019)
        ? "boom"
        : "steady";
  s.tradePartner = abroad.code;
  s.marketUntil = s.year + 3 + Math.floor(random(s) * 5);
  if (s.market !== "steady") {
    const label =
      s.market === "boom" ? "Экономический подъём" : "Экономический спад";
    const where = countryOf(s).name;
    addLog(
      s,
      label,
      `${where} · торговый партнёр — ${abroad.name}. ${s.market === "boom" ? "Заказы растут. Компании дорожают, работникам платят больше." : "Доходы снижаются. Бизнес теряет заказы, искать жильё становится труднее."}`,
      "world",
    );
  }
  const policyRoll = random(s);
  s.policy =
    policyRoll < clamp(c.birthRate / 85, 0.08, 0.48)
      ? "schools"
      : s.market === "slump"
        ? "housing"
        : s.market === "boom"
          ? "contracts"
          : "none";
  if (s.policy === "schools")
    addLog(
      s,
      "Новые школы",
      "Из-за спроса на образование город открывает учебные классы. Дети быстрее накапливают знания.",
      "world",
    );
  if (s.policy === "housing")
    addLog(
      s,
      "Жилищная программа",
      "Во время спада действует субсидия на аренду. Расходы квартиросъёмщиков временно снижаются.",
      "world",
    );
  if (s.policy === "contracts")
    addLog(
      s,
      "Программа заказов",
      "Открылись экспортные заказы. Семейные компании получают дополнительную выручку.",
      "world",
    );
}
export function parenthoodReason(s) {
  if (s.dead || s.awaitingBirthStart || s.adulthood?.pending)
    return "Сейчас семейное планирование недоступно";
  const a = age(s);
  if (a < 18 || a > 70) return "Доступно с 18 до 70 лет";
  const children = Object.values(s.people).filter((p) =>
    p.parents.includes(s.active),
  );
  if (children.length >= 6) return "В семье уже шестеро детей";
  if (children.some((p) => p.born === s.year))
    return "В этом году в семье уже появился ребёнок";
  return "";
}
export function welcomeChild(s) {
  if (parenthoodReason(s)) return false;
  const me = player(s);
  const child = newChild(s, me, partnerOf(s)?.id ?? null);
  adjust(s, { joy: 8, cash: -0.12 });
  return "В семье появляется ребёнок — " + child.name + ".";
}
function newChild(s, parent, partner) {
  const child = person(
    s,
    random(s) < 0.5 ? "f" : "m",
    s.year,
    parent.surname,
    partner ? [parent.id, partner] : [parent.id],
  );
  if (s.city) {
    child.birthCity = s.city.name;
    child.birthArea = s.city.area;
  }
  child.bond = 60;
  return child;
}
function familyYear(s) {
  const me = player(s);
  for (const p of Object.values(s.people)) {
    if (p.id === me.id || p.died !== null) continue;
    const years = age(s, p),
      mobility = statistics(s).lifeExpectancy + (s.era === "future" ? 9 : 0);
    if (
      years > Math.max(52, mobility - 13) &&
      random(s) < clamp(0.018 + (years - mobility + 12) * 0.004, 0.015, 0.55)
    ) {
      p.died = s.year;
      addLog(
        s,
        "Прощание",
        `${p.name} (${relationship(s, p).toLowerCase()}) уходит из жизни. ${ageText(years)}.`,
        "family",
        "farewell",
      );
      s.joy = clamp(s.joy - 5);
      continue;
    }
    if (
      p.parents.includes(me.id) &&
      years >= 24 &&
      years <= 39 &&
      !Object.values(s.people).some((k) => k.parents.includes(p.id)) &&
      random(s) < 0.14
    ) {
      const child = newChild(s, p, p.partner);
      addLog(
        s,
        "Семья растёт",
        `У ${p.name} появляется ребёнок. Имя нового члена семьи — ${child.name}.`,
        "family",
      );
    }
  }
}
function yearTick(s) {
  s.year++;
  const a = age(s);
  worldTick(s);
  const b = baseIncome(s);
  if (
    s.adulthood?.annual &&
    (s.career !== "none" ||
      s.year > s.adulthood.until ||
      !aidPayment(s, s.year))
  )
    stopAid(s, addLog);
  if (a >= 18 && s.career !== "none" && s.year % 3 === 0)
    s.xp = Math.min(45, s.xp + 1);
  const openingCash = s.cash,
    openingDebt = s.debt,
    oldCompany = s.company;
  habitsYear(s, addLog);
  runFirmYear(s, b, random, addLog);
  const recovered = oldCompany.closed === s.year ? oldCompany.recovery : 0;
  const accounts = annualBudget(s, a === 18 && !s.adulthood, true);
  s.cash += accounts.net - accounts.payment;
  s.debt += accounts.interest - accounts.payment;
  settleSharedWallet(s, accounts.shared);
  if (accounts.rentalIncome)
    addLog(
      s,
      "Доход от сдачи жилья",
      "Получено " +
        accounts.rentalIncome +
        " $. Содержание недвижимости — " +
        accounts.propertyCosts +
        " $.",
      "money",
    );
  rentalYear(s, addLog);
  if (accounts.support) {
    s.adulthood.funds -= accounts.support;
    s.adulthood.paid += accounts.support;
  }
  if (a <= 18 && !s.adulthood) s.youthPay = (s.youthPay ?? 0) + accounts.pay;
  const borrowed = Math.max(0, -s.cash);
  settle(s);
  if (a >= 18 && s.housing === "rent" && s.debt > 3 * b && s.cash < 0.2 * b) {
    s.housing = "street";
    addLog(
      s,
      "Потеря жилья",
      "Долг за аренду оказался слишком велик. Теперь нужно искать безопасный ночлег.",
      "money",
    );
  }
  const effects = yearlyWellbeing(s, a, b, accounts);
  s.lastBudget = {
    ...accounts,
    openingCash,
    openingDebt,
    borrowed,
    recovered,
    closingCash: s.cash,
    closingDebt: s.debt,
    effects,
  };
  if (a === 18 && !s.adulthood) {
    splitHousehold(s);
    s.lastBudget.parentTransfer = s.lastBudget.closingCash - s.cash;
    s.lastBudget.closingCash = s.cash;
    s.lastBudget.parentDebt = s.lastBudget.closingDebt - s.debt;
    s.lastBudget.closingDebt = s.debt;
    if (!s.realtimeVersion) decideIndependence(s, "own", b, random, addLog);
  }
  employmentYear(s, random, addLog);
  if (!s.realtimeVersion && s.promotionOffer) resolvePromotion(s, true, addLog);
  familyYear(s);
  if (s.sharedWallet && !partnerOf(s)) {
    s.lastBudget.sharedReturn = closeSharedWallet(s, true);
    s.lastBudget.closingCash = s.cash;
    addLog(
      s,
      "Закрыт семейный счёт",
      "Остаток общего счёта перешёл пережившему партнёру.",
      "money",
    );
  }
  if (s.rank === 3 && s.year >= s.electionYear) {
    s.rank = 2;
    addLog(
      s,
      "Конец срока",
      "Президентский срок завершён. Теперь можно снова участвовать в выборах.",
      "career",
    );
  }
  const end =
    statistics(s).lifeExpectancy +
    (s.era === "future" ? 9 : 0) +
    (s.health - 50) * 0.16;
  if (
    a >= 110 ||
    (a > Math.max(47, end - 13) &&
      random(s) < clamp(0.017 + (a - end + 13) * 0.0045, 0.013, 0.65)) ||
    (a > 18 && s.health <= 0 && random(s) < 0.15)
  ) {
    s.dead = true;
    player(s).died = s.year;
    addLog(
      s,
      "Конец главы",
      `${player(s).name} проживает свою последнюю весну. Возраст — ${ageText(a)}.`,
      "life",
      "death",
    );
  }
}
export function advance(s, years = 3, offerStory = true) {
  if (s.dead) return false;
  const n = clamp(Math.floor(years) || 1, 1, 5);
  for (let i = 0; i < n && !s.dead; i++) yearTick(s);
  s.actionsLeft = 2;
  s.used = [];
  s.lastAction = "";
  if (!s.dead && offerStory) nextStory(s);
  return true;
}
export function succeed(s, id) {
  if (!s.dead || !descendants(s).some((p) => p.id === id)) return false;
  const old = player(s),
    heir = s.people[id],
    oldRep = s.rep,
    heirJob = relativeJob(s, heir);
  old.lastOccupation = jobName(s);
  old.workRecord = s.contract ? { ...s.contract } : null;
  s.history.push({
    id: old.id,
    worth: worth(s),
    career: s.career,
    rank: s.rank,
    champion: s.champion,
  });
  closeSharedWallet(s);
  s.cash += heir.privateSavings ?? 0;
  heir.privateSavings = 0;
  s.active = id;
  s.generation++;
  s.dead = false;
  s.champion = false;
  s.seen = [];
  s.flags = s.flags.filter((key) =>
    [
      "family_brand",
      "family_song",
      "guild_network",
      "open_house",
      "family_scandal",
      "station_plot",
      "family_archive",
      "taught_trade",
      "master_school",
    ].includes(key),
  );
  s.career = s.company.value > 0 && age(s) >= 18 ? "business" : "none";
  s.xp = 0;
  s.rank = 0;
  s.electionYear = 0;
  s.contract = null;
  s.promotionOffer = null;
  s.application = null;
  s.experience = {};
  s.lastWorkNews = null;
  s.adulthood = null;
  s.youthPay = 0;
  s.youthAssets = {};
  s.lastBudget = null;
  s.spending = defaultPlan();
  if (age(s) >= 18) splitHousehold(s, true);
  if (heirJob) {
    s.contract = { ...heirJob };
    s.career = heirJob.career;
  }
  s.health = clamp(92 - age(s) * 0.38, 24, 95);
  s.edu = clamp(
    10 +
      age(s) * 0.68 +
      heir.bond * 0.18 +
      (s.flags.includes("taught_trade") ? 8 : 0),
  );
  s.rep = clamp(
    oldRep * 0.38 +
      (heir.bond - 50) * 0.12 -
      (s.flags.includes("family_scandal") ? 6 : 0),
  );
  s.joy = clamp(38 + heir.bond * 0.34);
  s.used = [];
  s.actionsLeft = 2;
  s.lastAction = "";
  nextStory(s);
  addLog(
    s,
    "Наследство принято",
    `${heir.name} продолжает историю семьи. К новому поколению переходят капитал, жильё, долги и репутация семьи.`,
    "family",
  );
  settle(s);
  return true;
}

export const ACTION_GROUPS = {
  self: "Личное",
  kin: "Близкие",
  work: "Карьера",
  assets: "Имущество",
};
function actionsCatalog(s, careerSwitch = false) {
  const a = age(s),
    b = baseIncome(s),
    me = player(s);
  const can = (ok, reason) => (ok ? "" : reason);
  const minAge = (n) => can(a >= n, "С " + n + " лет");
  const mate = partnerOf(s),
    activePartner = Boolean(mate);
  const friend = (me.friends ?? []).some((id) => s.people[id]?.died === null);
  const action = (id, group, icon, title, desc, reason, run) => ({
    id,
    group,
    icon,
    title,
    desc,
    reason,
    run,
  });
  const gain = (v, msg) => () => {
    adjust(s, v, true);
    return msg;
  };
  const list = [
    action(
      "study",
      "self",
      "book",
      "Учиться",
      "Знания открывают профессии и исследовательские проекты.",
      minAge(3),
      gain({ edu: 9, joy: -1 }, "Учёба приносит новые знания."),
    ),
    action(
      "rest",
      "self",
      "leaf",
      "Позаботиться о себе",
      "Отдых и движение восстанавливают силы.",
      "",
      gain({ health: 8, joy: 5 }, "Появилось больше сил."),
    ),
    action(
      "community",
      "self",
      "star",
      "Помочь соседям",
      "Время для общего дела укрепляет репутацию.",
      minAge(8),
      gain({ rep: 9, bond: 2 }, "Соседи запомнят вашу помощь."),
    ),
    action(
      "friend",
      "kin",
      "people",
      "Подружиться",
      "Новый друг появится в вашем окружении.",
      minAge(4) ||
        can(
          (me.friends ?? []).filter((id) => s.people[id].died === null).length <
            4,
          "Рядом уже четыре друга",
        ),
      () => {
        const p = person(
          s,
          random(s) < 0.5 ? "f" : "m",
          s.year - Math.max(3, a + Math.floor(random(s) * 5) - 2),
        );
        (me.friends ??= []).push(p.id);
        s.joy = clamp(s.joy + 6);
        return "Теперь рядом новый друг — " + p.name + ".";
      },
    ),
    action(
      "social",
      "kin",
      "heart",
      "Провести время вместе",
      "Близкие становятся опорой в трудные годы.",
      can(circle(s).length, "Пока рядом никого"),
      gain({ bond: 13, joy: 6 }, "Общий день укрепил отношения с близкими."),
    ),
    action(
      "partner",
      "kin",
      "heart",
      "Познакомиться для отношений",
      "Выберите, с кем познакомиться. Совместная жизнь позволит разделить часть расходов на жильё.",
      minAge(18) || can(!activePartner, "Вы уже в отношениях"),
      (gender) => {
        const p = person(
          s,
          ["m", "f"].includes(gender) ? gender : random(s) < 0.5 ? "f" : "m",
          s.year - Math.max(18, a + Math.floor(random(s) * 9) - 4),
        );
        p.bond = 63;
        couple(me, p, "dating", s.year);
        s.joy = clamp(s.joy + 8);
        return "Вы и " + p.name + " начинаете встречаться.";
      },
    ),
    action(
      "date",
      "kin",
      "heart",
      "Пойти на свидание",
      "Время вдвоём укрепляет отношения и помогает решиться на брак.",
      can(activePartner, "Сначала познакомьтесь"),
      () => {
        mate.bond = clamp(mate.bond + 12);
        s.joy = clamp(s.joy + 5);
        return "Встреча с " + mate.name + " сблизила вас.";
      },
    ),
    action(
      "cohabit",
      "kin",
      "home",
      "Съехаться с партнёром",
      "В отдельном жилье можно поселиться вместе. При переезде от родителей потребуется первый платёж за аренду.",
      can(activePartner, "Нужен партнёр") ||
        can(me.union === "dating", "Вы уже живёте вместе") ||
        can(
          !["family", "street"].includes(s.housing) || s.cash >= b * 0.25,
          "Не хватает на первый платёж",
        ),
      () => {
        if (["family", "street"].includes(s.housing)) {
          s.housing = "rent";
          adjust(s, { cash: -0.25 });
        }
        couple(me, mate, "together", s.year);
        mate.bond = clamp(mate.bond + 5);
        return (
          "Вы и " +
          mate.name +
          " теперь живёте вместе и делите расходы на жильё."
        );
      },
    ),
    action(
      "marry",
      "kin",
      "heart",
      "Сделать предложение",
      "При согласии вы заключите брак и сможете делить бытовые расходы.",
      minAge(18) ||
        can(activePartner, "Нужен партнёр") ||
        can(!married(me), "Вы уже в браке"),
      () => {
        if (random(s) >= proposalChance(mate)) {
          s.joy = clamp(s.joy - 3);
          return mate.name + " хочет подождать. Вы продолжаете встречаться.";
        }
        couple(me, mate, "married", s.year);
        mate.bond = clamp(mate.bond + 9);
        s.joy = clamp(s.joy + 10);
        return "Вы и " + mate.name + " заключили брак. Теперь это одна семья.";
      },
    ),
    action(
      "separate",
      "kin",
      "branch",
      married(me) ? "Развестись" : "Завершить отношения",
      "Партнёр перестанет оплачивать часть общих расходов. У общих детей сохранятся оба родителя.",
      can(activePartner, "Вы сейчас без пары"),
      () => {
        const wasMarried = married(me);
        closeSharedWallet(s);
        separate(me, mate);
        mate.bond = clamp(mate.bond - 15);
        s.joy = clamp(s.joy - 4);
        return (
          me.name +
          " и " +
          mate.name +
          (wasMarried ? " развелись." : " расстались.")
        );
      },
    ),
    action(
      "child",
      "kin",
      "sprout",
      "Стать родителем",
      "Рождение или усыновление. Ребёнок сможет продолжить игру.",
      parenthoodReason(s),
      () => welcomeChild(s),
    ),
    action(
      "support",
      "kin",
      "hands",
      "Попросить ночлег",
      "Близкий человек может приютить героя, который остался без жилья.",
      minAge(16) ||
        can(s.housing === "street", "Доступно при потере жилья") ||
        can(
          circle(s).some((p) => p.bond >= 65),
          "Нужна близость от 65",
        ),
      () => {
        const p = circle(s).sort((x, y) => y.bond - x.bond)[0];
        p.bond = clamp(p.bond - 5);
        s.housing = "family";
        return p.name + " предлагает пожить вместе.";
      },
    ),
  ];
  for (const [field, label] of Object.entries(SKILLS)) {
    list.push(
      action(
        "train:" + field,
        "work",
        "book",
        "Практика · " + label,
        "Профильный навык +10, знания +2.",
        minAge(12) || can((me.skills?.[field] ?? 0) < 100, "Навык освоен"),
        () => {
          practice(s, field, 10);
          adjust(s, { edu: 2, joy: -1 }, true);
          return (
            "Профильная практика · " +
            label +
            ". Навык " +
            me.skills[field] +
            " / 100."
          );
        },
      ),
    );
  }
  for (const job of managesFirm(s) &&
  !careerSwitch &&
  !s.directions?.includes("employment")
    ? []
    : professionsInYear(s.year)) {
    const offer = vacancy(s, job),
      id = actionForJob(job);
    const odds = Math.round(100 * hireChance(s, job, offer));
    const item = action(
      id,
      "work",
      "brief",
      offer.title,
      offer.employer + " · шанс найма " + odds + "%",
      jobRequirement(s, job, offer),
      () => {
        return tryProfession(s, job, offer, b, random);
      },
    );
    item.vacancy = offer;
    item.qualification = qualifications(s, job, offer);
    list.push(item);
  }
  list.push(
    action(
      "politics",
      "work",
      "flag",
      "Пойти в политику",
      "Начните с местных инициатив.",
      minAge(18) || can(s.career !== "politics", "Вы уже в политике"),
      () => {
        endJob(s);
        s.career = "politics";
        return "Вы участвуете в общественной жизни города.";
      },
    ),
    action(
      "master",
      "work",
      "trend",
      currentJob(s) ? "Взять ответственный проект" : "Развивать карьеру",
      "Проект даёт опыт и репутацию, а наёмному сотруднику — до 12 баллов к оценке работы.",
      can(s.career !== "none", "Сначала выберите профессию"),
      () => {
        workProject(s);
        s.xp += 3;
        adjust(s, { rep: 4, edu: 3 }, true);
        return currentJob(s)
          ? "Проект завершён. Оценка работы — " +
              s.contract.performance +
              " из 100."
          : "Ответственности и опыта стало больше.";
      },
    ),

    action(
      "election",
      "work",
      "flag",
      s.rank === 2 ? "Идти в президенты" : "Участвовать в выборах",
      "Кампания требует известности. Поддержка близких повышает шансы.",
      can(s.career === "politics", "Нужна политическая карьера") ||
        can(s.rank < 3, "Вы занимаете высший пост") ||
        minAge([18, 24, 35, 35][s.rank]) ||
        can(
          s.rep >= [15, 33, 55, 100][s.rank],
          "Нужна репутация от " + [15, 33, 55, 100][s.rank],
        ),
      () => {
        const chance = clamp(
          0.61 + (s.rep - s.rank * 16) / 170 + (friend ? 0.06 : 0),
          0.45,
          0.96,
        );
        if (random(s) < chance) {
          s.rank++;
          if (s.rank === 3) s.electionYear = s.year + 6;
          adjust(s, { rep: 8 });
          return (
            "Победа на выборах! Ваша новая должность — " + RANKS[s.rank] + "."
          );
        }
        adjust(s, { rep: 4 });
        return "Голосов не хватило. Кампания помогла стать известнее.";
      },
    ),
    action(
      "found",
      "work",
      "shop",
      "Основать компанию",
      "Выберите отрасль, назовите компанию и внесите стартовый капитал со своего счёта.",
      minAge(18) ||
        can(!s.company.level, "У вас уже есть компания") ||
        can(
          s.cash >= openingCost(b, "service"),
          "Нужны личные накопления на открытие",
        ),
      (plan) => {
        if (!startFirm(s, b, plan)) return false;
        return (
          "В " +
          s.year +
          " году вы открыли «" +
          s.company.name +
          "». " +
          SECTORS[s.company.sector].name +
          ". Стартовый капитал — " +
          s.company.capital +
          " $."
        );
      },
    ),

    action(
      "reserve",
      "assets",
      "brief",
      "Пополнить счёт компании",
      "Перевести один базовый годовой доход на счёт предприятия за счёт личных средств.",
      minAge(18) ||
        can(s.company.level > 0, "Нужна компания") ||
        can(s.cash >= b, "Недостаточно средств"),
      () => {
        s.cash -= b;
        s.company.funds += b;
        s.company.value += b;
        return "Средства внесены на счёт компании.";
      },
    ),
    action(
      "move",
      "self",
      "globe",
      "Выбрать место жительства",
      "Город, мегаполис или сельские окрестности в своей стране или за рубежом. Перед переездом можно посмотреть стоимость.",
      minAge(18),
      null,
    ),
    action(
      "rent",
      "assets",
      "home",
      s.housing === "family" ? "Съехать от родителей" : "Снять жильё",
      "Отдельный дом и свой бюджет. Первый платёж — четверть базового годового дохода.",
      minAge(16) ||
        can(
          s.housing !== "rent" && s.housing !== "owned",
          "Жильё уже устроено",
        ) ||
        can(s.cash >= b * 0.25, "Не хватает на первый платёж"),
      () => {
        s.housing = "rent";
        adjust(s, { cash: -0.25, joy: 5 });
        return "Ключи от съёмного дома у вас в руках.";
      },
    ),
    action(
      "returnHome",
      "assets",
      "people",
      "Вернуться к родителям",
      "Родители предоставят жильё. После 18 лет доходы остаются раздельными.",
      minAge(16) ||
        can(
          !["family", "owned"].includes(s.housing),
          "Доступно при аренде или потере жилья",
        ) ||
        can(
          me.parents.some((id) => s.people[id]?.died === null),
          "Нет живых родителей",
        ),
      () => {
        s.housing = "family";
        return "Вы вернулись в дом родных. Расходы на жильё уменьшились.";
      },
    ),
    action(
      "buy",
      "assets",
      "home",
      "Купить дом",
      "Собственность стоимостью три базовых годовых дохода перейдёт наследнику.",
      minAge(18) ||
        can(s.housing !== "owned", "Дом уже ваш") ||
        can(s.cash >= b * 3, "Накопите три базовых годовых дохода"),
      () => {
        if (!buyHome(s, b * 3)) return false;
        return "Теперь у семьи есть собственный дом.";
      },
    ),
    action(
      "sell",
      "assets",
      "key",
      "Продать дом",
      "Высвободить стоимость жилья и перейти на аренду.",
      minAge(18) || can(s.housing === "owned", "Нужен собственный дом"),
      () => {
        const value = occupiedValue(s);
        s.cash += value;
        s.homeValue -= value;
        s.homeDetails = null;
        s.housing = "rent";
        return "Дом продан. Вы переезжаете в съёмное жильё.";
      },
    ),
    action(
      "street",
      "assets",
      "compass",
      "Уйти из дома",
      "Жизнь без постоянного адреса открывает другие события и усложняет восстановление сил.",
      minAge(16) ||
        can(
          !["street", "owned"].includes(s.housing),
          s.housing === "owned"
            ? "Сначала продайте дом"
            : "Вы уже живёте без адреса",
        ),
      () => {
        s.housing = "street";
        adjust(s, { health: -3 });
        return "Постоянного адреса больше нет. Сегодня предстоит найти ночлег.";
      },
    ),
    action(
      "shelter",
      "assets",
      "home",
      "Найти приют",
      "Временное жильё и помощь с возвращением к работе.",
      can(s.housing === "street", "Доступно при потере жилья"),
      () => {
        s.housing = "rent";
        adjust(s, { cash: 0.32, health: 6 });
        return "В приюте нашлось место. Социальная программа помогла с арендой.";
      },
    ),
    action(
      "quit",
      "work",
      "door",
      "Оставить профессию",
      "Освободить время, потеряв регулярную зарплату.",
      can(s.career !== "none", "У вас пока нет профессии"),
      () => {
        endJob(s);
        return "Профессиональная глава завершена.";
      },
    ),
  );
  return list;
}
export const actions = (s, careerSwitch = false) =>
  actionsCatalog(s, careerSwitch).map(({ run, ...a }) => ({
    ...a,
    reason: s.adulthood?.pending
      ? "Сначала выберите, как начать самостоятельную жизнь"
      : a.reason ||
        (s.used.includes(a.id)
          ? "Уже сделано в этом ходу"
          : s.actionsLeft <= 0
            ? "Доступно в следующем ходу"
            : ""),
  }));
export function act(s, id, target) {
  if (
    s.dead ||
    s.adulthood?.pending ||
    s.actionsLeft <= 0 ||
    s.used.includes(id)
  )
    return false;
  const action = actionsCatalog(s, target?.careerSwitch === true).find(
    (a) => a.id === id,
  );
  if (!action || action.reason) return false;
  const formerHome = s.housing,
    formerUnion = player(s).union,
    formerJob = s.contract;
  let description;
  if (id === "move") {
    const code = typeof target === "string" ? target : target?.country,
      destination = byCode.get(code);
    if (!destination || !demographics(destination, s.era, s.world).births)
      return false;
    let quote;
    if (typeof target === "string") {
      if (code === s.country || s.cash < Math.round(baseIncome(s) * 0.5))
        return false;
      const city = drawCity(code, () => random(s));
      quote = {
        abroad: true,
        canPay: true,
        cost: Math.round(baseIncome(s) * 0.5),
        city: residence(code, s.era, city, player(s).seed + "|" + s.year),
      };
    } else quote = moveQuote(s, baseIncome(s), target);
    if (!quote || !quote.canPay || quote.same) return false;
    const origin = [s.city?.name, countryOf(s).name].filter(Boolean).join(", ");
    keepHomeOnMove(s, addLog);
    if (s.company.level && quote.abroad) {
      const c = s.company;
      c.hq ??= s.country;
      if (c.hq === s.country) {
        c.hqCity ??= s.city?.name;
        c.hqCityId ??= s.city?.id;
        c.localBase ??= baseIncome(s);
        c.homeMarket = s.market;
        c.homeMarketUntil = s.marketUntil;
      }
      addLog(
        s,
        "Компания после переезда",
        "«" +
          c.name +
          "» продолжает работу. Главный офис — " +
          (c.hqCity ?? c.hq) +
          ". Отчёты и выплаты доступны в кошельке.",
        "career",
      );
    }
    s.cash -= quote.cost;
    s.housing = "rent";
    s.country = code;
    s.city = quote.city;
    if (quote.abroad) {
      s.market = "steady";
      s.policy = "none";
      s.marketUntil = s.year + 3;
      s.rep = clamp(s.rep * 0.65);
      if (s.contract || s.career === "politics") {
        addLog(
          s,
          "Работа и переезд",
          jobName(s) + " · прежняя должность оставлена при переезде.",
          "career",
        );
        endJob(s);
      }
    }
    description =
      origin +
      " → " +
      s.city.name +
      ", " +
      destination.name +
      (s.city.area === "rural" ? " (сельские окрестности)" : "") +
      ". Переезд — " +
      quote.cost +
      " $.";
  } else {
    description = action.run(target);
    if (description === false) return false;
  }
  if (s.career !== "none") stopAid(s, addLog);
  let moment;
  if ((formerHome !== s.housing && s.housing !== "street") || id === "move")
    moment = "moving";
  if (formerUnion !== "married" && player(s).union === "married")
    moment = "wedding";
  if (id === "child") moment = "child";
  if (action.vacancy && s.contract !== formerJob) moment = "work";
  s.actionsLeft--;
  s.used.push(id);
  s.lastAction = description;
  settle(s);
  refreshStoryConditions(s);
  addLog(
    s,
    action.vacancy
      ? description.split(" · ").slice(0, 2).join(" · ")
      : action.title,
    description,
    ["assets", "work"].includes(action.group) ? "career" : "life",
    moment,
  );
  return true;
}
