import {
  leaderProfile,
  leaderSituation,
  leaderProposal,
  applyStrategy,
} from "./leadership.js";
import { OPERATING_PROJECTS, SECTOR_STORIES } from "./business-events.js";
export const SECTORS = {
  service: {
    name: "Сервисная мастерская",
    capital: 0.5,
    skill: "trade",
    margin: 0.81,
    risk: 0.14,
  },
  store: {
    name: "Торговая компания",
    capital: 1,
    skill: "employee",
    margin: 0.85,
    risk: 0.22,
  },
  studio: {
    name: "Дизайн-студия",
    capital: 0.75,
    skill: "arts",
    margin: 0.84,
    risk: 0.25,
  },
  engineering: {
    name: "Инженерное бюро",
    capital: 1.6,
    skill: "science",
    margin: 0.86,
    risk: 0.3,
  },
};
export const emptyFirm = () => ({ name: "", level: 0, value: 0, share: 1 });
export const ownerDividend = (firm) =>
  Math.round((firm.payout ?? 0) * firm.share);
export const managesFirm = (s) => !!s.company?.level;
export function payoutQuote(s, base, percent = 100) {
  const c = s.company;
  if (!c.level || ![25, 50, 100].includes(percent)) return null;
  const reserve = Math.ceil(
    c.equipment * 2.55 * SECTORS[c.sector].margin * 0.5 +
      (c.localBase ?? base) * 0.095 +
      (c.project?.stipend ?? 0),
  );
  const available = Math.max(0, c.funds - reserve);
  const total = Math.floor((available * percent) / 100);
  const owner = Math.floor(total * c.share);
  const debtPaid = Math.min(s.debt, owner);
  return {
    year: s.year,
    funds: c.funds,
    reserve,
    available,
    total,
    owner,
    debtPaid,
    cash: owner - debtPaid,
  };
}
export function payOwner(s, base, percent, expectedFunds, log) {
  if (
    s.dead ||
    s.awaitingBirthStart ||
    s.adulthood?.pending ||
    s.year - s.people[s.active].born < 18
  )
    return false;
  const q = payoutQuote(s, base, percent);
  if (!q?.owner || q.funds !== expectedFunds) return false;
  const c = s.company;
  c.funds -= q.total;
  c.value = Math.max(0, c.value - q.total);
  s.debt -= q.debtPaid;
  s.cash += q.cash;
  (c.transfers ??= []).push({
    year: s.year,
    recipient: s.active,
    total: q.total,
    owner: q.owner,
    debtPaid: q.debtPaid,
    cash: q.cash,
  });
  log(
    s,
    "Выплата из компании",
    "«" +
      c.name +
      "» выплатила вам " +
      q.owner +
      " $. В погашение долга — " +
      q.debtPaid +
      " $, на личный счёт — " +
      q.cash +
      " $.",
    "money",
  );
  return true;
}
export const openingCost = (base, key) =>
  Math.max(1, Math.round(base * SECTORS[key].capital));
export function businessSkills(s, sector) {
  const relevant =
    s.contract?.career === sector.skill || s.career === sector.skill;
  return Math.min(
    1,
    (s.edu * 0.4 +
      s.rep * 0.2 +
      s.health * 0.1 +
      Math.min(20, s.xp ?? 0) * 0.9 +
      (relevant ? 12 : 0)) /
      100,
  );
}
export function startFirm(s, base, plan) {
  const sector = SECTORS[plan?.sector],
    name = typeof plan?.name === "string" ? plan.name.trim().slice(0, 48) : "";
  if (
    !sector ||
    !name ||
    s.company.level ||
    s.year - s.people[s.active].born < 18 ||
    s.adulthood?.pending
  )
    return false;
  const cost = openingCost(base, plan.sector);
  if (s.cash < cost) return false;
  const reserve = Math.round(cost * 0.58);
  s.cash -= cost;
  s.company = {
    name,
    sector: plan.sector,
    founder: s.active,
    opened: s.year,
    capital: cost,
    hq: s.country,
    hqCity: s.city?.name,
    hqCityId: s.city?.id,
    localBase: base,
    funds: reserve,
    equipment: cost - reserve,
    skill: businessSkills(s, sector),
    level: 1,
    value: cost,
    share: 1,
    research: 0,
    history: [],
    status: "Первый год",
    payout: 0,
    losses: 0,
  };
  if (s.career === "none") s.career = "business";
  return true;
}
export function migrateFirm(s) {
  const c = s.company;
  if (!c?.level || c.funds !== undefined) return;
  Object.assign(c, {
    sector: "service",
    funds: Math.round(c.value * 0.35),
    equipment: Math.round(c.value * 0.65),
    opened: null,
    capital: null,
    founder: null,
    skill: 0.35,
    history: [],
    payout: 0,
    losses: 0,
    status: "Действует",
  });
}
export function expansionCost(c) {
  return Math.max(1, Math.round(c.equipment * 0.58));
}
export function expandFirm(c) {
  const cost = expansionCost(c);
  if (c.funds < cost) return false;
  c.funds -= cost;
  c.equipment += cost;
  c.level++;
  return true;
}
export function operatingFactors(s) {
  const c = s.company,
    sector = SECTORS[c.sector];
  const leader = leaderProfile(s);
  const ability = Math.max(
    0,
    Math.min(
      1,
      0.52 * c.skill + 0.48 * businessSkills(s, sector) + leader.delta,
    ),
  );
  let market = s.market;
  if (c.hq && c.hq !== s.country) {
    // Foreign operations follow the market at headquarters.
    const cycle =
      (Math.floor(s.year / 3) +
        [...c.hq].reduce((n, ch) => n + ch.charCodeAt(0), 0)) %
      7;
    market =
      s.year < (c.homeMarketUntil ?? 0)
        ? c.homeMarket
        : cycle === 0
          ? "slump"
          : cycle >= 5
            ? "boom"
            : "steady";
  }
  const demand = market === "slump" ? 0.77 : market === "boom" ? 1.2 : 1;
  const quality = Math.min(
    1.55,
    0.77 + ability * 0.52 + (c.research ?? 0) * 0.075 + s.rep * 0.001,
  );
  return { demand, quality, ability, sector, leader };
}
export const BUSINESS_EVENTS = {
  expand: {
    title: "Заказов больше, чем мощностей",
    yes: "Купить оборудование",
    detail:
      "Два прибыльных года и очередь заказов позволяют открыть новую линию. Годовые постоянные затраты вырастут. Если спрос упадёт, часть линии будет простаивать.",
  },
  product: {
    title: "Клиентов меньше, чем планировали",
    yes: "Обновить продукт",
    detail:
      "Часть мощностей простаивает. Опытная команда может улучшить продукт. Затраты спишутся сейчас, результат станет виден по следующим заказам.",
  },
  turnaround: {
    title: "Второй год убытков",
    yes: "Сократить мощности",
    detail:
      "Можно продать четверть оборудования за половину его стоимости. Снизятся постоянные расходы и предел возможной выручки.",
  },
};
export function firmInCity(c, resident) {
  return (
    !!c?.level &&
    !!resident.city &&
    c.hq === resident.country &&
    (c.hqCityId != null
      ? c.hqCityId === resident.city.id
      : c.hqCity === resident.city.name)
  );
}
export function businessProposal(s) {
  const c = s.company,
    e = c.opportunity;
  if (!e) return null;
  if (e.type === "leader") return leaderProposal(s, e);
  const local = SECTOR_STORIES[c.sector]?.[e.story ?? 0];
  const story = e.type === "sector" ? local : BUSINESS_EVENTS[e.type];
  if (!story) return null;
  const base = c.localBase ?? e.base ?? Math.max(1, c.capital ?? 1000);
  const { ability, leader } = operatingFactors(s);
  const chance = Math.round((0.35 + 0.5 * ability) * 100);
  const primary = {
    expand: {
      id: "yes",
      label: story.yes,
      cost: e.price,
      effect:
        "В первый год команда сможет задействовать около " +
        Math.round(100 * (0.83 + 0.17 * ability)) +
        "% обновлённых мощностей при нынешней подготовке руководителя. Продажи зависят от заказов.",
    },
    product: {
      id: "yes",
      label: story.yes,
      cost: e.price,
      effect:
        "Шанс улучшить качество продукта — " +
        chance +
        "%. При неудаче затраты останутся.",
    },
    turnaround: {
      id: "yes",
      label: story.yes,
      cost: 0,
      effect:
        "Продажа четверти оборудования принесёт половину его стоимости. Мощность и постоянные затраты снизятся.",
    },
  }[e.type];
  const alternatives =
    e.type === "sector"
      ? story.choices
      : {
          expand: [["partners", "Подключить местных подрядчиков"]],
          product: [["contract", "Найти постоянного заказчика"]],
          turnaround: [["efficiency", "Испытать более экономный процесс"]],
        }[e.type];
  const options = primary ? [primary] : [];
  if (e.type === "expand")
    options.push({
      id: "limit",
      label: "Ограничить очередь заказов",
      cost: 0,
      effect:
        "Компания оставит заказы в пределах своей мощности. Сроки станут короче, часть будущего спроса будет потеряна.",
    });
  for (const [id, label] of c.project ? [] : alternatives) {
    const p = OPERATING_PROJECTS[id],
      cost = Math.max(1, Math.round(base * p.rate));
    const odds = id === "efficiency" || id === "contract" ? chance : 100;
    options.push({
      id,
      label,
      cost,
      odds,
      stipend: id === "train" ? Math.round(base * 0.18) : 0,
      effect: p.detail,
    });
  }
  options.push({
    id: "no",
    label: "Сохранить текущий план",
    cost: 0,
    effect: "Компания продолжит работу на прежних условиях.",
  });
  return {
    title: story.title,
    detail: story.detail,
    options,
    leader: leader.summary,
  };
}
export function automaticFirmChoice(s) {
  const c = s.company,
    event = c.opportunity,
    proposal = businessProposal(s);
  if (!proposal) return "no";
  const p = leaderProfile(s),
    dirs = s.directions ?? [],
    reserve = Math.max(1, (c.localBase ?? event.base ?? 1) * 0.12);
  const candidates = proposal.options.filter(
    (o) => o.cost === 0 || c.funds - o.cost >= reserve,
  );
  let preferences;
  if (event.type === "turnaround")
    preferences = c.losses >= 2 ? ["yes", "efficiency"] : ["efficiency", "no"];
  else if (p.struggling || p.load >= 2)
    preferences = ["audit", "delegate", "pause", "limit", "efficiency", "no"];
  else if (event.type === "expand")
    preferences =
      p.delta >= 0.025 || dirs.includes("company")
        ? ["yes", "partners", "limit"]
        : ["partners", "limit"];
  else if (event.type === "product")
    preferences =
      p.fit || p.experience >= 36 ? ["yes", "contract"] : ["contract", "yes"];
  else if (
    dirs.includes("kin") ||
    dirs.includes("people") ||
    s.dream === "family"
  )
    preferences = ["mentor", "train", "delegate", "partners"];
  else if (p.fit || p.talent >= 64)
    preferences = ["prototype", "efficiency", "mentor", "contract"];
  else if (dirs.includes("company") || dirs.includes("independence"))
    preferences = ["sprint", "contract", "partners", "delegate"];
  else
    preferences = [
      "delegate",
      "partners",
      "mentor",
      "contract",
      "train",
      "audit",
    ];
  return preferences.find((id) => candidates.some((o) => o.id === id)) ?? "no";
}
export function resolveBusiness(s, choice, rng, log) {
  const c = s.company,
    event = c.opportunity;
  if (s.dead || !event || event.expires < s.year) return false;
  const proposal = businessProposal(s);
  if (!proposal) return false;
  if (["sector", "leader"].includes(event.type) && choice === "yes")
    choice = proposal.options[0].id;
  const option = proposal.options.find((o) => o.id === choice);
  if (!option || c.funds < option.cost) return false;
  let result = "Вы сохранили текущие мощности и средства.";
  if (event.type === "leader") {
    result = applyStrategy(s, option, rng);
    c.lastLead = event.story;
    c.lastLeadYear = s.year;
  } else if (OPERATING_PROJECTS[choice]) {
    c.funds -= option.cost;
    c.value = Math.max(0, c.value - option.cost);
    if (option.odds === 100 || rng(s) < option.odds / 100) {
      c.project = {
        kind: choice,
        label: option.label,
        until: s.year + OPERATING_PROJECTS[choice].duration,
        stipend: option.stipend,
      };
      result =
        "Проект действует до " +
        c.project.until +
        " года включительно. " +
        option.effect;
    } else
      result =
        "Проект не состоялся. Подготовка обошлась в " + option.cost + " $.";
  }

  if (choice === "limit") {
    c.orders = Math.min(c.orders, c.equipment * 2.55);
    result = "Приём заказов ограничен текущей мощностью.";
  }
  if (choice === "yes") {
    if (c.funds < event.price) return false;
    if (event.type === "expand") {
      if (!expandFirm(c)) return false;
      c.commissioned = s.year;
      result =
        "Оборудование оплачено со счёта предприятия. Новые мощности будут доступны в следующем году.";
    }
    if (event.type === "product") {
      c.funds -= event.price;
      c.value = Math.max(0, c.value - event.price);
      const chance = 0.35 + 0.5 * operatingFactors(s).ability;
      if (rng(s) < chance) {
        c.research = (c.research ?? 0) + 1;
        result =
          "Испытания прошли успешно. Обновлённый продукт выходит на рынок.";
      } else
        result =
          "Испытания выявили проблемы. Разработку оплатили, качество продукта пока осталось прежним.";
    }
    if (event.type === "turnaround") {
      const sold = Math.floor(c.equipment * 0.25);
      c.equipment -= sold;
      c.funds += Math.floor(sold * 0.5);
      c.value -= Math.ceil(sold * 0.5);
      result =
        "Компания продала часть оборудования, чтобы снизить постоянные расходы.";
    }
  }
  c.opportunity = null;
  c.nextReview = s.year + (event.type === "turnaround" ? 2 : 3);
  if (event.type === "expand") c.nextExpansion = s.year + 6;
  if (s.gate === "company") s.gate = null;
  c.lastDecision = event.type;
  if (event.type === "sector") {
    c.lastSectorStory = event.story;
    c.lastSectorYear = s.year;
  }
  log(
    s,
    proposal.title + " · " + c.name,
    option.label + ". " + result,
    "career",
  );
  return true;
}
export function runFirmYear(s, base, rng, log) {
  migrateFirm(s);
  const c = s.company;
  if (!c.level) return;
  base = c.localBase ?? base;
  const { demand, quality, sector, ability, leader } = operatingFactors(s);
  const policy = c.policy && c.policy.until >= s.year ? c.policy.kind : null;
  const rampUp = c.commissioned === s.year - 1 ? 0.83 + 0.17 * ability : 1;
  const project = c.project,
    ownCapacity = c.equipment * 2.55 * rampUp;
  const capacity = ownCapacity * (project?.kind === "partners" ? 1.3 : 1);
  const orders = Math.max(
    project?.kind === "contract" ? ownCapacity * 0.85 : 1,
    (c.orders ?? ownCapacity * 0.86) *
      demand *
      (policy === "sprint" ? 1.08 : 1) *
      (0.53 + 0.55 * quality) *
      (1 + (rng(s) * 2 - 1) * sector.risk),
  );
  const sales = Math.min(capacity, orders);
  const delays = Math.round(
    sales *
      Math.max(0, leader.pressure - 0.04) *
      0.4 *
      (["delegate", "audit"].includes(policy) ? 0.5 : 1),
  );
  const revenue = Math.round(sales),
    costs = Math.round(
      ownCapacity * sector.margin * 0.5 +
        sales *
          sector.margin *
          0.5 *
          (project?.kind === "efficiency" ? 0.85 : 1) *
          (policy === "audit" ? 0.94 : 1) +
        delays +
        (policy === "delegate" ? base * 0.05 : 0) +
        Math.max(0, sales - ownCapacity) * 0.5 +
        (project?.stipend ?? 0) +
        base * 0.095,
    );
  c.orders = Math.min(1e16, orders);
  const profit = revenue - costs;
  c.payout = Math.floor(Math.max(0, profit) * 0.22);
  c.funds += profit - c.payout;
  c.skill = Math.min(1, c.skill + 0.015);
  c.losses = profit < 0 ? c.losses + 1 : 0;
  const insolvent = c.funds < 0;
  c.status = insolvent
    ? "Закрыта"
    : profit < 0
      ? "Убыток"
      : c.history.at(-1)?.profit > 0
        ? "Прибыльный бизнес"
        : "Вышла в прибыль";
  const reason =
    (demand < 1
      ? "Спрос снизился"
      : demand > 1
        ? "Спрос вырос"
        : "Спрос стабилен") +
    (quality >= 1
      ? " · продукт востребован"
      : " · продукт пока слабо привлекает клиентов");
  const priorJobs = c.jobs ?? 0;
  c.jobs = insolvent
    ? 0
    : Math.floor(
        Math.max(0, Math.min(sales, ownCapacity) * sector.margin * 0.5) / base,
      ) + (project?.kind === "train" ? 2 : 0);
  if (priorJobs !== c.jobs)
    log(
      s,
      "Рабочие места · " + c.name,
      (c.hqCity ?? "Город") +
        ". Рабочих мест на предприятии: " +
        c.jobs +
        ". " +
        (c.jobs > priorJobs
          ? "Открыто мест: " + (c.jobs - priorJobs)
          : "Сокращено мест: " + (priorJobs - c.jobs)) +
        ".",
      "career",
    );
  const last = {
    jobs: c.jobs,
    project: project?.label,
    year: s.year,
    revenue,
    costs,
    profit,
    payout: c.payout,
    recipient: s.active,
    ownerDividend: ownerDividend(c),
    status: c.status,
    reason,
    leader: leader.summary,
    delays,
    rampUp,
    policy,
    orders: Math.round(orders),
    capacity: Math.round(capacity),
  };
  c.history.push(last);
  // Established companies can reinvest retained earnings between strategic reviews.
  if (
    c.history.length >= 3 &&
    profit > 0 &&
    c.history.at(-2).profit > 0 &&
    orders > ownCapacity * 1.1
  ) {
    const investment = Math.max(
      0,
      Math.floor(
        Math.min(
          profit * (0.44 + 0.38 * ability),
          c.funds - base * 0.25,
          c.equipment * 0.32,
          (orders - ownCapacity) / 2.55,
        ),
      ),
    );
    c.funds -= investment;
    c.equipment += investment;
    last.reinvested = investment;
  }
  if (project && s.year >= project.until) {
    if (project.kind === "train" && !insolvent)
      c.skill = Math.min(1, c.skill + 0.12);
    c.project = null;
    log(
      s,
      "Проект завершён · " + c.name,
      project.label +
        (project.kind === "train" && !insolvent
          ? ". Ученики закончили практику, подготовка команды выросла."
          : "."),
      "career",
    );
  }
  if (insolvent) {
    const salvage = Math.max(
      0,
      Math.floor((c.equipment * 0.45 + c.funds) * c.share),
    );
    s.cash += salvage;
    c.closed = s.year;
    c.value = 0;
    c.funds = 0;
    c.recovery = salvage;
    (s.closedCompanies ??= []).push(c);
    s.company = emptyFirm();
    if (s.career === "business") {
      s.career = "none";
      s.xp = 0;
    }
    log(
      s,
      "Компания закрылась",
      "«" +
        c.name +
        "» не хватило оборотных средств после убытка. " +
        reason +
        ". Остаток после продажи оборудования — " +
        salvage +
        " $.",
      "career",
    );
    return;
  }
  c.value = Math.round(c.funds + c.equipment + Math.max(0, profit) * 2.2);
  if (c.opportunity && s.year > c.opportunity.expires) c.opportunity = null;
  if (!c.opportunity && s.year >= (c.nextReview ?? 0)) {
    const twoGood =
      c.history.length >= 2 && profit > 0 && c.history.at(-2).profit > 0;
    const cost = expansionCost(c);
    let type, price, story;
    const urgent = leader.struggling || leader.load >= 2;
    if (profit < 0 && c.losses >= 2 && c.lastDecision !== "turnaround") {
      type = "turnaround";
      price = 0;
    } else if (
      c.history.length >= 3 &&
      c.lastDecision !== "leader" &&
      s.year >= (c.lastLeadYear ?? -Infinity) + 4 &&
      (urgent || c.lastDecision || (s.year + s.people[s.active].seed) % 2 === 0)
    ) {
      type = "leader";
      story = leaderSituation(s);
      price = 0;
    } else if (
      twoGood &&
      orders > ownCapacity * 1.04 &&
      c.funds >= cost &&
      s.year >= (c.nextExpansion ?? 0)
    ) {
      type = "expand";
      price = cost;
    } else if (
      !c.project &&
      c.history.length >= 3 &&
      s.year >= (c.lastSectorYear ?? 0) + 3
    ) {
      type = "sector";
      story =
        c.lastSectorStory != null ? 1 - c.lastSectorStory : Number(profit < 0);
      price = 0;
    } else if (
      !c.project &&
      c.history.length >= 2 &&
      orders < capacity &&
      c.funds >= base * 0.22 &&
      c.lastDecision !== "product" &&
      (c.research ?? 0) < 5
    ) {
      type = "product";
      price = Math.round(base * 0.22);
    }
    if (type) {
      c.opportunity = {
        type,
        price,
        story,
        base,
        year: s.year,
        expires: s.year + 1,
      };
      log(
        s,
        "Решение для «" + c.name + "»",
        businessProposal(s).title + ". " + reason + ".",
        "career",
      );
    }
  }
  log(
    s,
    c.status + " · " + c.name,
    reason + ". Финансовый результат — " + profit + " $.",
    "career",
  );
}
