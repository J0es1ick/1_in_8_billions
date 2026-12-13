import { aptitude, skill } from "./employment.js";
const clamp = (n, l, h) => Math.max(l, Math.min(h, n));
const specialties = {
  service: ["craft", "craft", "ремесло"],
  store: ["organize", "lead", "организация"],
  studio: ["arts", "art", "искусство"],
  engineering: ["science", "science", "наука"],
};
export function leaderProfile(s) {
  const hero = s.people[s.active],
    c = s.company,
    [field, vector, fieldName] = specialties[c.sector] ?? specialties.service;
  const talent = aptitude(s, field),
    experience = skill(s, field),
    organization = skill(s, "organize");
  const interests = s.directions ?? [],
    fit =
      interests.includes(vector) ||
      (c.sector === "engineering" && s.dream === "discovery");
  const h = hero.habits ?? {},
    load = h.load ?? 0,
    deputy = c.policy?.kind === "delegate" && s.year <= c.policy.until;
  const pressure =
    (h.struggling ? 0.14 : 0) +
    Math.min(0.17, load * 0.05) +
    (s.contract ? 0.035 : 0);
  const delta = clamp(
    (talent - 50) * 0.0015 +
      experience * 0.0014 +
      organization * 0.0007 +
      (fit ? 0.065 : 0) -
      pressure * (deputy ? 0.4 : 1),
    -0.28,
    0.27,
  );
  const reasons = [
    fieldName +
      " · склонность " +
      talent +
      "/100, навык " +
      Math.round(experience) +
      "/100",
  ];
  if (fit) reasons.push("интерес к отрасли");
  if (organization >= 35) reasons.push("опыт организатора");
  if (h.struggling) reasons.push("азарт мешает сосредоточиться");
  if (load >= 2) reasons.push("перегрузка");
  if (s.contract) reasons.push("совмещает с работой");
  if (deputy) reasons.push("часть дел ведёт заместитель");
  return {
    delta,
    field,
    fit,
    fieldName,
    talent,
    experience,
    organization,
    pressure,
    load,
    struggling: !!h.struggling,
    summary: reasons.join(" · "),
  };
}
const strategies = {
  delegate: {
    label: "Передать оперативные решения заместителю",
    effect:
      "Три года часть нагрузки принимает заместитель. Его вознаграждение входит в расходы компании.",
    rate: 0.16,
  },
  audit: {
    label: "Ввести независимую проверку платежей",
    effect: "Контроль затрат уменьшит переменные расходы на два года.",
    rate: 0.12,
  },
  prototype: {
    label: "Испытать идею на малой партии",
    effect:
      "Успех повысит качество продукта. Неудачный образец придётся списать.",
    rate: 0.21,
  },
  mentor: {
    label: "Выделить время наставникам",
    effect: "Знания останутся в команде и повысят её подготовку.",
    rate: 0.15,
  },
  sprint: {
    label: "Вести проект лично по вечерам",
    effect:
      "На год спрос вырастет, но нагрузка владельца возрастёт на два пункта.",
    rate: 0.03,
  },
  pause: {
    label: "Отложить проект и разгрузить календарь",
    effect: "Нагрузка владельца снизится на два пункта; мощности сохранятся.",
    rate: 0,
  },
  no: {
    label: "Продолжить в прежнем режиме",
    effect: "Компания продолжит работу по текущему плану.",
    rate: 0,
  },
};
const situations = {
  control: [
    "В платежах пропущена проверка",
    "Руководителю стало сложнее сосредоточиться. Бухгалтер просит определить, кто будет согласовывать расходы.",
    ["audit", "delegate", "pause"],
  ],
  workload: [
    "Совещания забрали все вечера",
    "Решения стали задерживаться у владельца. Команда просит определить, какие вопросы можно решать самостоятельно.",
    ["delegate", "mentor", "pause"],
  ],
  workshop: [
    "Хороший приём держится на одном мастере",
    "Владелец замечает, что сложные операции умеют выполнять лишь несколько человек. У мастеров есть предложение по обучению смены.",
    ["mentor", "prototype", "sprint"],
  ],
  design: [
    "Авторская идея разделила команду",
    "Творческая группа предлагает идею, которую трудно оценить по обычной смете. Можно испытать её в небольшом проекте.",
    ["prototype", "mentor", "pause"],
  ],
  lab: [
    "Эксперимент без гарантии результата",
    "Команда готова проверить новую гипотезу. Владелец может поддержать опытную серию или передать часть работы наставникам.",
    ["prototype", "mentor", "sprint"],
  ],
  team: [
    "Кто подменит руководителя?",
    "Сотрудники ждут подписи по мелким вопросам. Команда предлагает разделить ответственность, сохранив время на главные решения.",
    ["delegate", "mentor", "sprint"],
  ],
  trust: [
    "Партнёр просит прозрачных условий",
    "Давний заказчик хочет понимать, как проверяются сроки и платежи. У команды есть несколько способов сохранить доверие.",
    ["audit", "mentor", "pause"],
  ],
};
export function leaderSituation(s) {
  const p = leaderProfile(s),
    dirs = s.directions ?? [],
    pool = [];
  if (p.struggling) pool.push("control");
  if (p.load >= 2 || s.contract) pool.push("workload");
  if (p.struggling && s.company.lastLead !== "control") return "control";
  if (p.load >= 2 && s.company.lastLead !== "workload") return "workload";
  if (p.fit || p.experience >= 35 || p.talent >= 65)
    pool.push(
      {
        service: "workshop",
        engineering: "lab",
        studio: "design",
        store: "trust",
      }[s.company.sector],
    );
  if (dirs.includes("art")) pool.push("design");
  if (dirs.includes("science")) pool.push("lab");
  if (dirs.includes("craft")) pool.push("workshop");
  if (dirs.includes("kin") || dirs.includes("people") || s.dream === "family")
    pool.push("team");
  pool.push("team", "trust");
  const unique = [...new Set(pool)].filter(
    (k) => k && k !== s.company.lastLead,
  );
  return unique[(s.people[s.active].seed + s.year) % unique.length];
}
export function leaderProposal(s, event) {
  const story = situations[event.story];
  if (!story) return null;
  const p = leaderProfile(s);
  const chance = Math.round(
    clamp(0.54 + p.delta + 0.14 * (s.company.skill ?? 0), 0.22, 0.91) * 100,
  );
  return {
    title: story[0],
    detail: story[1],
    leader: p.summary,
    options: [...story[2], "no"].map((id) => ({
      ...strategies[id],
      id,
      cost: Math.round(event.base * strategies[id].rate),
      odds: id === "prototype" ? chance : 100,
    })),
  };
}
export function applyStrategy(s, opt, rng) {
  const c = s.company,
    h = (s.people[s.active].habits ??= {});
  c.funds -= opt.cost;
  c.value = Math.max(0, c.value - opt.cost);
  if (opt.id === "delegate" || opt.id === "audit" || opt.id === "sprint") {
    c.policy = {
      kind: opt.id,
      until: s.year + (opt.id === "delegate" ? 3 : opt.id === "audit" ? 2 : 1),
    };
    if (opt.id === "sprint") {
      h.load = Math.min(5, (h.load ?? 0) + 2);
      h.lastOvertime = s.year;
    }
    if (opt.id === "delegate") h.load = Math.max(0, (h.load ?? 0) - 1);
    return "Решение действует по " + c.policy.until + " год.";
  }
  if (opt.id === "prototype") {
    if (rng(s) >= opt.odds / 100)
      return "Испытание не прошло проверку. Стоимость образца списана.";
    c.research = Math.min(6, (c.research ?? 0) + 1);
    return "Опытная партия прошла проверку. Новая разработка повысила качество.";
  }
  if (opt.id === "mentor") {
    c.skill = Math.min(1, c.skill + 0.09);
    return "Команда освоила новые приёмы.";
  }
  if (opt.id === "pause") h.load = Math.max(0, (h.load ?? 0) - 2);
  return opt.effect;
}
