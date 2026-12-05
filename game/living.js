export const LIFESTYLES = {
  thrifty: { name: "Экономно", rate: 0.72 },
  regular: { name: "Умеренно", rate: 1 },
  comfort: { name: "С комфортом", rate: 1.45 },
  luxury: { name: "Роскошно", rate: 2.5 },
};
export const CATEGORIES = {
  care: {
    name: "Медицина",
    rate: 0.07,
    effect: { health: 3 },
    hint: "Осмотры и профилактика поддерживают здоровье.",
  },
  tech: {
    name: "Техника",
    rate: 0.055,
    effect: { edu: 2 },
    hint: "Инструменты и доступ к информации поддерживают знания.",
  },
  rest: {
    name: "Отдых",
    rate: 0.055,
    effect: { joy: 3, health: 1 },
    hint: "Свободное время помогает восстановить силы и настроение.",
  },
  travel: {
    name: "Поездки",
    rate: 0.12,
    effect: { joy: 2, edu: 1 },
    hint: "Новые места дают впечатления и знания.",
  },
};
export const LEVELS = ["Без трат", "Базовый", "Расширенный"];
export const PURCHASES = {
  checkup: { name: "Пройти обследование", rate: 0.045, gains: { health: 7 } },
  course: {
    name: "Пройти курс с преподавателем",
    rate: 0.09,
    gains: { edu: 9 },
  },
  concert: { name: "Сходить на концерт", rate: 0.012, gains: { joy: 4 } },
  tools: {
    name: "Купить учебные инструменты",
    rate: 0.14,
    gains: { edu: 7, joy: 3 },
  },
  holiday: {
    name: "Уехать на отдых",
    rate: 0.22,
    gains: { health: 5, joy: 10 },
  },
  community: {
    name: "Поддержать местный кружок",
    rate: 0.075,
    gains: { rep: 7, joy: 2 },
  },
};
export const STAT_NAMES = {
  health: "Здоровье",
  edu: "Знания",
  joy: "Счастье",
  rep: "Репутация",
};
export const healthLimit = (years) =>
  Math.max(
    22,
    Math.round(
      10 *
        (100 -
          Math.max(0, years - 62) * 0.6 -
          Math.max(0, years - 72) * 1.2 -
          Math.max(0, years - 85) * 0.5),
    ) / 10,
  );
export const ageWear = (years) =>
  years < 40
    ? 1
    : years < 60
      ? 2
      : Math.round(
          (2 + (years - 59) * 0.21 + Math.max(0, years - 75) * 0.2) * 10,
        ) / 10;
export function purchaseQuote(s, id, base) {
  const item = PURCHASES[id];
  if (!Object.hasOwn(PURCHASES, id)) return null;
  const cost = Math.max(1, Math.round(base * item.rate));
  const gains = Object.fromEntries(
    Object.entries(item.gains).map(([k, v]) => [
      k,
      Math.round(
        Math.max(
          0,
          Math.min(
            (k === "health"
              ? healthLimit(s.year - s.people[s.active].born)
              : 100) - s[k],
            routineGain(s[k], v),
          ),
        ) * 10,
      ) / 10,
    ]),
  );
  const bought = s.purchases?.some(
    (p) => p.id === id && p.owner === s.active && p.year === s.year,
  );
  const reason = !canEditSpending(s)
    ? "Нужен самостоятельный бюджет"
    : bought
      ? "Уже куплено в этом году"
      : !Object.values(gains).some((v) => v > 0)
        ? "Характеристики уже на максимуме"
        : s.cash < cost
          ? "Недостаточно личных средств"
          : "";
  return { name: item.name, cost, gains, reason };
}
export function buyPurchase(s, id, base, log) {
  const q = purchaseQuote(s, id, base);
  if (!q || q.reason) return false;
  s.cash -= q.cost;
  for (const [key, gain] of Object.entries(q.gains))
    s[key] = Math.min(100, Math.round((s[key] + gain) * 10) / 10);
  (s.purchases ??= []).push({
    id,
    owner: s.active,
    year: s.year,
    cost: q.cost,
    gains: q.gains,
  });
  log(
    s,
    q.name,
    "Потрачено " +
      q.cost +
      " $. " +
      Object.entries(q.gains)
        .map(([k, v]) => STAT_NAMES[k] + " +" + v.toLocaleString("ru"))
        .join(", ") +
      ".",
    "budget",
  );
  return true;
}
export const defaultPlan = () => ({
  style: "regular",
  care: 0,
  tech: 0,
  rest: 0,
  travel: 0,
});
export function setSpending(s, key, value) {
  if (s.dead || s.awaitingBirthStart || s.gate === "adulthood") return false;
  if (
    key === "style"
      ? !Object.hasOwn(LIFESTYLES, value)
      : !Object.hasOwn(CATEGORIES, key) || ![0, 1, 2].includes(Number(value))
  )
    return false;
  s.spending ??= defaultPlan();
  s.spending[key] = key === "style" ? value : Number(value);
  return true;
}
export function canEditSpending(s) {
  return (
    !s.dead &&
    !s.awaitingBirthStart &&
    !s.adulthood?.pending &&
    s.gate !== "adulthood" &&
    s.year - s.people[s.active].born >= 18
  );
}
export function applySpendingPlan(s, plan) {
  if (!canEditSpending(s) || !plan) return null;
  const old = { ...defaultPlan(), ...s.spending };
  const copy = { ...s, spending: { ...old } };
  const changes = [];
  for (const key of ["style", ...Object.keys(CATEGORIES)]) {
    if (!setSpending(copy, key, plan[key])) return null;
    if (copy.spending[key] !== old[key])
      changes.push(
        key === "style"
          ? "Уровень жизни — " + LIFESTYLES[plan.style].name
          : CATEGORIES[key].name + " — " + LEVELS[copy.spending[key]],
      );
  }
  s.spending = copy.spending;
  return changes;
}
export function spendingPlan(
  s,
  base,
  fixed,
  variable,
  income,
  dividend = 0,
  debtDue = 0,
) {
  const plan = s.spending ?? defaultPlan(),
    style = LIFESTYLES[plan.style] ?? LIFESTYLES.regular;
  const essential = Math.round(fixed + variable * Math.min(1, style.rate));
  const surplus = Math.max(0, Math.floor(s.cash + income - essential));
  const dividendForBills = Math.max(0, dividend - surplus);
  const dividendPayment = Math.min(dividend - dividendForBills, debtDue);
  const available = surplus - dividendPayment;
  const comfort = Math.min(
    available,
    Math.round(variable * Math.max(0, style.rate - 1)),
  );
  const categories = {},
    wanted = {};
  let total = 0;
  for (const [key, category] of Object.entries(CATEGORIES)) {
    wanted[key] = Math.round(base * category.rate * (plan[key] ?? 0));
    total += wanted[key];
  }
  const share = total ? Math.min(1, (available - comfort) / total) : 0;
  for (const key of Object.keys(CATEGORIES))
    categories[key] = Math.floor(wanted[key] * share);
  return {
    essential,
    dividendForBills,
    dividendPayment,
    comfort,
    categories,
    wanted,
    expenses:
      essential +
      comfort +
      Object.values(categories).reduce((a, b) => a + b, 0),
  };
}
// At high levels the same routine mostly maintains an existing strength.
export function routineGain(current, points) {
  if (points <= 0) return points;
  return (
    Math.round(
      points * Math.min(1, Math.max(0.18, (105 - current) / 50)) * 10,
    ) / 10
  );
}
export function yearlyWellbeing(s, age, base, expenses) {
  const delta = {
    health: -ageWear(age),
    joy: -2,
    edu:
      age < 16
        ? s.policy === "schools"
          ? 2
          : 1
        : (s.used.some(
            (k) => k === "study" || k === "master" || k.startsWith("train:"),
          )
            ? 0
            : -1) - (s.edu > 85 ? 1 : 0),
    rep:
      age >= 16 && !s.used.some((k) => k === "community" || k === "master")
        ? -1
        : 0,
  };
  if (s.housing === "street") {
    delta.health -= 2;
    delta.joy--;
  }
  if (expenses.comfort > 0)
    delta.joy += routineGain(s.joy, Math.min(2, (expenses.comfort / base) * 5));
  for (const [key, category] of Object.entries(CATEGORIES)) {
    const units = Math.min(
      2,
      expenses.categories[key] / Math.max(1, base * category.rate),
    );
    for (const [stat, points] of Object.entries(category.effect))
      delta[stat] += routineGain(s[stat], points * units);
  }
  const actual = {};
  const limit = healthLimit(age),
    afterAge = Math.max(0, s.health - ageWear(age));
  const withoutCare = Math.min(
    limit,
    Math.max(0, afterAge - (s.housing === "street" ? 2 : 0)),
  );
  const beforeHealth = s.health;
  for (const [stat, v] of Object.entries(delta)) {
    const before = s[stat];
    s[stat] = Math.min(
      stat === "health" ? limit : 100,
      Math.max(0, Math.round((before + v) * 10) / 10),
    );
    actual[stat] = Math.round((s[stat] - before) * 10) / 10;
  }
  expenses.healthFactors = {
    age: Math.round((afterAge - beforeHealth) * 10) / 10,
    care: Math.round((s.health - withoutCare) * 10) / 10,
    limit,
  };
  return actual;
}
export function parentsOf(s) {
  return s.people[s.active].parents
    .map((id) => s.people[id])
    .filter((p) => p?.died === null);
}
export function splitHousehold(s, legacy = false) {
  if (s.adulthood) return;
  const inherited = s.generation > 1,
    keep = legacy || inherited || !parentsOf(s).length;
  const personal = keep ? s.cash : Math.min(s.cash, s.youthPay ?? 0);
  s.adulthood = {
    pending: !legacy,
    year: s.year,
    funds: keep ? 0 : Math.max(0, s.cash - personal),
    paid: 0,
    annual: 0,
    until: 0,
  };
  if (!keep) {
    const savings = Math.min(s.savings ?? 0, s.youthAssets?.savings ?? 0),
      investment = Math.min(s.investment ?? 0, s.youthAssets?.investment ?? 0);
    s.adulthood.estate = {
      savings: (s.savings ?? 0) - savings,
      investment: (s.investment ?? 0) - investment,
      debt: s.debt,
    };
    s.savings = savings;
    s.investment = investment;
    s.debt = 0;
    s.cash = personal;
    s.spending = defaultPlan();
    s.insured = false;
  }
}
export function aidTerms(s, base) {
  const a = s.adulthood,
    parents = parentsOf(s),
    bond = parents.length ? Math.max(...parents.map((p) => p.bond)) : 0;
  const funds = Math.max(0, (a?.funds ?? 0) - (a?.estate?.debt ?? 0));
  const annual = Math.min(Math.floor(funds / 3), Math.round(base * 0.7));
  const reason =
    s.career !== "none"
      ? "У героя уже есть работа."
      : !parents.length
        ? "Нет живых родителей."
        : annual < 1
          ? "У родителей нет свободных средств."
          : bond < 35
            ? "Отношения слишком напряжённые."
            : "";
  return {
    annual,
    chance: reason ? 0 : Math.min(0.96, (bond - 25) / 75),
    reason,
  };
}
export function decideIndependence(s, choice, base, rng, log) {
  const a = s.adulthood;
  if (!a?.pending || !["own", "help"].includes(choice)) return false;
  const terms = aidTerms(s, base);
  if (choice === "help" && terms.reason) return false;
  const accepted = choice === "help" && rng(s) < terms.chance;
  a.pending = false;
  a.choice = accepted ? "help" : choice === "help" ? "refused" : "own";
  if (!["owned", "rent"].includes(s.housing)) s.housing = "rent";
  if (accepted) {
    a.annual = terms.annual;
    a.until = s.year + 3;
  }
  const note = accepted
    ? "Родители согласились помогать с арендой до трёх лет, пока нет работы."
    : choice === "help"
      ? "Родители отказали. Расходы отдельного дома теперь на вас."
      : "Вы ведёте свой бюджет и сами оплачиваете жильё.";
  log(s, "Начало самостоятельной жизни", note, "family");
  return true;
}
export function aidPayment(s, year) {
  const a = s.adulthood;
  return a?.annual &&
    year <= a.until &&
    s.career === "none" &&
    parentsOf(s).length
    ? Math.min(a.funds, a.annual)
    : 0;
}
export function stopAid(s, log) {
  const a = s.adulthood;
  if (!a?.annual) return;
  a.annual = 0;
  log(
    s,
    "Родительская помощь завершена",
    "Семья закончила временные выплаты.",
    "family",
  );
}
