import { PROFESSIONS } from "../data/professions.js";
import { RANKS } from "./people.js";
import { firmInCity } from "./business.js";

export const GRADES = [1, 1.32, 1.7, 2.16, 2.85, 3.7];
const serviceYears = [2, 3, 3, 4, 4],
  reviewScores = [62, 67, 72, 77, 82];
const defaults = {
  employee: "dispatcher",
  trade: "baker",
  science: "researcher",
  arts: "illustrator",
};
const catalog = new Map(PROFESSIONS.map((job) => [job.id, job]));
const effects = ["health", "training", "bonus"];
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
const ageOf = (s, p = s.people[s.active]) => (p.died ?? s.year) - p.born;
export const definition = (id) => catalog.get(id);
export const currentJob = (s) =>
  s.contract?.career === s.career && catalog.has(s.contract.profession)
    ? s.contract
    : null;
export const actionForJob = (job) =>
  defaults[job.career] === job.id ? job.career : "apply:" + job.id;
export const jobForAction = (id) =>
  catalog.get(defaults[id] ?? (id.startsWith("apply:") ? id.slice(6) : ""));
export const professionsInYear = (year) =>
  PROFESSIONS.filter((j) => !j.since || j.since <= year);
export function jobName(s) {
  const job = currentJob(s);
  if (job) return job.title;
  if (s.career === "politics") return RANKS[s.rank];
  if (
    s.career === "business" ||
    (s.career === "none" && s.company.level > 0 && ageOf(s) >= 18)
  )
    return "Владелец компании";
  return ageOf(s) < 6
    ? "Растёт в семье"
    : ageOf(s) < 16
      ? "Учится"
      : "Без работы";
}
function hash(text) {
  let n = 2166136261;
  for (const ch of text) n = Math.imul(n ^ ch.charCodeAt(0), 16777619);
  return n >>> 0;
}
export function vacancy(s, job) {
  const seed = hash(
    [s.year, s.country, job.id, s.people[s.active].seed].join("/"),
  );
  const employer = job.employers[seed % job.employers.length];
  return {
    profession: job.id,
    career: job.career,
    employer,
    title: job.titles[0],
    grade: 0,
    year: s.year,
    pay: job.rate * (0.93 + ((seed >>> 4) % 19) / 100),
    stability: (seed >>> 7) % 5 ? "steady" : "seasonal",
    benefit: effects[(seed >>> 9) % 3],
  };
}
export function hiringMarket(s, offer) {
  const cycle = hash(offer.employer + "/" + Math.floor(s.year / 2)) % 10;
  const firms = [s.company, ...(s.peers ?? []).map((p) => p.company)];
  const jobs =
    firms.reduce((n, c) => n + (firmInCity(c, s) ? (c.jobs ?? 0) : 0), 0) +
    (s.nearbyJobs ?? 0);
  const local = jobs >= 10 ? 2 : jobs >= 2 ? 1 : 0;
  const hiring =
    cycle + local + (s.market === "slump" ? -2 : s.market === "boom" ? 2 : 0);
  return {
    open: hiring >= 2,
    growing: hiring >= 7,
    score: hiring,
    label:
      hiring < 2
        ? "Набор закрыт"
        : hiring >= 7
          ? "Расширяет штат"
          : "Набирает сотрудников",
  };
}
export const SKILLS = {
  organize: "Организация",
  craft: "Ремесло",
  arts: "Творчество",
  science: "Исследования",
  tech: "Техника",
};
const fields = {
  dispatcher: "organize",
  accountant: "organize",
  baker: "craft",
  tailor: "craft",
  machinist: "tech",
  developer: "tech",
  orbital: "tech",
  illustrator: "arts",
  animator: "arts",
  editor: "arts",
  researcher: "science",
  cartographer: "science",
  agronomist: "science",
  chemist: "science",
};
export function aptitude(s, field) {
  return 20 + (hash(s.people[s.active].seed + "/" + field) % 66);
}
export function skill(s, field) {
  return s.people[s.active].skills?.[field] ?? 0;
}
export function practice(s, field, gain) {
  const hero = s.people[s.active];
  hero.skills ??= {};
  hero.skills[field] = Math.min(100, skill(s, field) + gain);
}
export function qualifications(s, job) {
  const field = fields[job.id],
    talent = aptitude(s, field),
    trained = skill(s, field);
  const education = Math.min(
    100,
    s.edu + (s.flags.includes("higher_studies") ? 8 : 0),
  );
  const chance = clamp(
    0.24 +
      talent * 0.003 +
      trained * 0.004 +
      education * 0.0032 -
      job.minEdu * 0.0025,
    0.08,
    0.97,
  );
  return { field, talent, trained, education, chance };
}
export function tryProfession(s, job, offer, base, rng) {
  if (jobRequirement(s, job, offer)) return false;
  const yes = rng(s) < hireChance(s, job);
  if (yes) startJob(s, { ...offer, salary: gradeSalary(base, offer) });
  const result =
    (yes ? "Принят" : "Не прошёл") +
    " · " +
    offer.title +
    " · " +
    offer.employer +
    ".";
  s.lastWorkNews = { year: s.year, text: result };
  return result;
}
export function jobRequirement(s, job, offer) {
  if (!hiringMarket(s, offer).open) return "Набор в этом году закрыт";
  if (ageOf(s) < job.minAge) return "С " + job.minAge + " лет";
  if (s.edu < job.minEdu) return "Нужны знания от " + job.minEdu;
  const old = currentJob(s);
  return old?.profession === job.id && old.employer === offer.employer
    ? "Вы уже работаете здесь"
    : "";
}
export const hireChance = (s, job) => qualifications(s, job).chance;
export function startJob(s, offer) {
  const job = catalog.get(offer.profession);
  s.promotionOffer = null;
  s.career = job.career;
  s.rank = 0;
  s.electionYear = 0;
  s.xp = s.experience?.[job.id] ?? 0;
  s.contract = {
    ...offer,
    title: offer.title ?? job.titles[0],
    grade: offer.grade ?? 0,
    hiredYear: s.year,
    gradeSince: s.year,
    performance: Math.round(42 + qualifications(s, job).chance * 28),
  };
  if (offer.benefit === "bonus")
    s.cash += Math.round((offer.salary ?? 0) * 0.1);
}
export function gradeSalary(base, job) {
  return Math.round(base * job.pay * GRADES[job.grade ?? 0]);
}
export function review(s) {
  const job = currentJob(s);
  if (!job || job.grade >= GRADES.length - 1) return null;
  const grade = job.grade,
    years = Math.max(0, s.year - job.gradeSince),
    needed = serviceYears[grade],
    score = reviewScores[grade];
  return {
    title: catalog.get(job.profession).titles[grade + 1],
    years,
    needed,
    score,
    ready: years >= needed && job.performance >= score,
  };
}

export function workProject(s) {
  const job = currentJob(s);
  if (!job) return;
  practice(s, fields[job.profession], 5);
  job.performance = clamp(job.performance + 12, 0, 100);
  s.experience ??= {};
  s.experience[job.profession] = (s.experience[job.profession] ?? 0) + 2;
}
export function endJob(s) {
  s.promotionOffer = null;
  s.contract = null;
  s.career = s.company?.level ? "business" : "none";
  s.xp = 0;
  s.rank = 0;
  s.electionYear = 0;
}
// Evaluate a completed year after its salary has been credited.
export function employmentYear(s, random, log) {
  const job = currentJob(s);
  if (!job) return;
  const role = catalog.get(job.profession);
  s.experience ??= {};
  s.experience[role.id] = (s.experience[role.id] ?? 0) + 1;
  if (job.benefit === "training") s.edu = Math.min(100, s.edu + 1);
  practice(s, fields[role.id], job.benefit === "training" ? 4 : 2);
  const delta =
    Math.floor(random(s) * 13) -
    7 +
    Math.round(qualifications(s, role).chance * 4) +
    (s.market === "slump" ? -4 : 1);
  job.performance = clamp(job.performance + delta, 12, 100);
  const employer = hiringMarket(s, job);
  const downsizing =
    (s.market === "slump" ? (job.stability === "seasonal" ? 0.14 : 0.035) : 0) +
    (employer.open ? 0 : 0.075);
  const risk = downsizing + (job.performance < 45 ? 0.08 : 0);
  if (risk && random(s) < risk) {
    const reason =
      job.performance < 45
        ? "по результатам аттестации"
        : "из-за сокращения штата";
    const message =
      "Компания «" +
      job.employer +
      "» прекратила договор " +
      reason +
      ". Последняя должность — " +
      job.title +
      ".";
    endJob(s);
    s.lastWorkNews = { year: s.year, text: message };
    log(s, "Увольнение", message, "career");
    return;
  }
  if (
    !s.promotionOffer &&
    employer.open &&
    review(s)?.ready &&
    random(s) < (employer.growing ? 0.58 : 0.25)
  ) {
    const next = review(s);
    s.promotionOffer = {
      year: s.year,
      employer: job.employer,
      title: next.title,
      grade: job.grade + 1,
    };
    log(
      s,
      "Предложено повышение",
      job.employer +
        " предлагает должность «" +
        next.title +
        "» по итогам работы.",
      "career",
    );
  }
}
export function resolvePromotion(s, yes, log) {
  const offer = s.promotionOffer,
    job = currentJob(s);
  if (!offer || !job || s.dead) return false;
  if (yes) {
    job.grade = offer.grade;
    job.title = offer.title;
    job.gradeSince = s.year;
    job.performance = clamp(job.performance - 8, 52, 96);
  }
  const message = yes
    ? "Вы приняли должность «" + offer.title + "» в «" + job.employer + "»."
    : "Вы решили остаться на текущей должности.";
  s.lastWorkNews = { year: s.year, text: message };
  log(s, yes ? "Повышение" : "Повышение отклонено", message, "career");
  s.promotionOffer = null;
  if (s.gate === "promotion") s.gate = null;
  return true;
}
export function relativeJob(s, p) {
  if (p.workRecord !== undefined) return p.workRecord;
  const age = ageOf(s, p);
  if (age < 18 || age >= 65) return null;
  const available = professionsInYear(Math.min(p.died ?? s.year, p.born + 20)),
    role = available[p.seed % available.length];
  const grade = Math.min(
    5,
    Math.floor((age - 18) / 9),
    Math.floor(p.seed / 37) % 6,
  );
  return {
    profession: role.id,
    career: role.career,
    grade,
    title: role.titles[grade],
    pay: role.rate,
    employer: role.employers[Math.floor(p.seed / 13) % role.employers.length],
    stability: "steady",
    benefit: "health",
    hiredYear: p.born + 18,
    gradeSince: (p.died ?? s.year) - Math.min(3, age - 18),
    performance: 60 + (p.seed % 19),
  };
}
export function migrateEmployment(s, legacySalary, base) {
  if (!defaults[s.career] || currentJob(s)) return;
  const old = s.contract ?? {},
    role = catalog.get(defaults[s.career]),
    offer = vacancy(s, role);
  const carriedTitle = old.title ?? role.titles[0],
    joined = Math.min(s.year, old.year ?? s.year);
  s.contract = {
    ...offer,
    ...old,
    profession: role.id,
    career: s.career,
    pay: legacySalary / Math.max(1, base),
    grade: 0,
    title: carriedTitle,
    hiredYear: joined,
    gradeSince: joined,
    performance: 60,
  };
}
export function normalizeOffer(s, base) {
  if (!s.offer || catalog.has(s.offer.profession)) return;
  const old = s.offer,
    role = catalog.get(defaults[old.career]);
  if (!role) return;
  s.offer = {
    ...vacancy(s, role),
    ...old,
    profession: role.id,
    grade: 0,
    pay: old.salary && base ? old.salary / base : (old.pay ?? role.rate),
  };
}
