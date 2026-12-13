import { countrySocial } from "../data/social.js";
import {
  annualBudget,
  baseIncome,
  worth,
  player,
  person,
  age,
} from "./simulation.js";
import { practice } from "./employment.js";

const clamp = (n) => Math.max(0, Math.min(100, n));
const tracks = {
  bridge: "Подготовительные курсы",
  tutor: "Занятия с наставником",
  primary: "Начальная школа",
  mixed: "Школа и помощь семье",
  home: "Помощь семье",
  upper: "Старшие классы",
  evening: "Вечерняя школа",
  trade: "Ученичество",
  university: "Университет",
  parttime: "Заочное обучение",
  independent: "Самообразование",
  graduate: "Высшее образование",
  work: "Работа и практика",
};
export const educationName = (s) =>
  tracks[player(s).education?.track] ??
  (s.flags.includes("higher_studies") ? tracks.graduate : null);
export function standardOfLiving(s) {
  const b = baseIncome(s) || 1,
    child = age(s) < 18;
  const budget = annualBudget(s);
  const income = child
    ? budget.familyPay / Math.max(1, budget.adults.length)
    : budget.pay +
      (budget.dividend ?? 0) +
      (budget.shared?.partnerIncome ?? 0) / 2;
  const net = worth(s) / b;
  if (s.housing === "street") return "modest";
  if (
    net >= 8 ||
    income / b >= 2.2 ||
    (child && s.origin === "Состоятельная семья" && income > b * 0.8)
  )
    return "affluent";
  if (
    (income < b * 0.72 && net < 2) ||
    (child && s.origin === "Скромный достаток" && net < 1.5)
  )
    return "modest";
  return "comfortable";
}
function access(s) {
  const p = player(s),
    carers = p.parents
      .map((id) => s.people[id])
      .filter((v) => v?.died === null);
  const means =
    age(s) < 18
      ? standardOfLiving(s)
      : (p.education?.familyMeans ?? standardOfLiving(s));
  const school = countrySocial(s.country, s.era).school ?? 90;
  const pressure =
    (means === "modest" ? 0.38 : means === "affluent" ? -0.18 : 0) +
    (s.city?.area === "rural" ? 0.16 : 0) +
    (100 - Math.min(100, school)) / 140 +
    (carers.length < 2 ? 0.16 : 0) +
    (carers.some((v) => v.bond >= 70) ? -0.12 : 0);
  const roll = ((Math.imul(p.seed ^ s.year, 2654435761) >>> 0) % 1000) / 1000;
  return { pressure: roll < Math.max(0.03, Math.min(0.9, pressure)), means };
}
const options = {
  bridge: [
    "Пройти подготовительные курсы",
    "Два года занятий восполнят пропущенную программу. Затем можно вернуться к вопросу о поступлении.",
  ],
  tutor: [
    "Заниматься ещё и с наставником",
    "Дополнительные занятия ускоряют рост знаний и оставляют меньше свободного времени.",
  ],
  primary: [
    "Ходить в школу каждый день",
    "Регулярные уроки развивают знания и готовят к старшим классам.",
  ],
  mixed: [
    "Учиться и помогать дома",
    "Знания растут медленнее. Родные сблизятся с героем, свободного времени станет меньше.",
  ],
  home: [
    "Остаться помогать семье",
    "Растут ремесленный навык и близость с родными. Вернуться к занятиям можно позднее.",
  ],
  upper: [
    "Продолжить в старших классах",
    "Углублённые занятия подготовят к очному поступлению.",
  ],
  evening: [
    "Догнать программу по вечерам",
    "Можно вернуться после перерыва и подготовиться к заочному обучению.",
  ],
  trade: [
    "Стать учеником мастера",
    "Практика развивает ремесло и повышает шансы при найме.",
  ],
  university: [
    "Поступить на очное отделение",
    "Четыре года занятий ведут к диплому. Время на практику ограничено.",
  ],
  parttime: [
    "Совмещать работу с заочной учёбой",
    "Пять лет до диплома. Учёба развивает знания, совмещение отнимает силы.",
  ],
  independent: [
    "Учиться самостоятельно",
    "Самообразование развивает знания без формального диплома.",
  ],
  work: [
    "Сосредоточиться на практике",
    "Рабочие проекты дают опыт и организационные навыки.",
  ],
};
export function educationTurn(s) {
  if (!["school", "education", "university"].includes(s.turn)) return null;
  const old = player(s).education?.track,
    { pressure, means } = access(s);
  let title, text, ids;
  if (s.turn === "school") {
    title = pressure ? "Кто поможет дома?" : "Место в первом классе";
    text = pressure
      ? "Дома рассчитывают на помощь ребёнка. Удастся ли договориться о времени для уроков?"
      : "Семья обсуждает расписание школы и ежедневные домашние дела.";
    ids = ["primary", "mixed", "home"];
    if (means === "affluent" && !pressure) ids.push("tutor");
  } else if (s.turn === "education") {
    title = old === "home" ? "Вернуться за парту" : "После основной школы";
    text = pressure
      ? "Близкие рассчитывают, что герой скоро начнёт зарабатывать. Мастер готов взять ученика, а преподаватель предлагает занятия по вечерам."
      : "Можно посвятить время старшим классам или получить первые навыки в мастерской.";
    ids =
      old === "home"
        ? ["evening", "trade", "independent"]
        : ["upper", "evening", "trade"];
  } else {
    const prepared =
      ["upper", "evening", "bridge"].includes(old) || s.edu >= 70;
    title = prepared ? "Продолжить образование?" : "Учёба после перерыва";
    text = pressure
      ? "Родные не могут содержать студента. Можно добиваться места со стипендией или совмещать занятия с заработком."
      : "Наставник помогает оценить подготовку, расписание и возможности дальнейшей учёбы.";
    ids = prepared
      ? ["university", "parttime", "work"]
      : ["bridge", "independent", "work"];
    if (pressure && prepared)
      return {
        title,
        text,
        choices: [
          [
            "Пройти конкурс на стипендию",
            "learn:grant",
            "При знаниях от 65 доступно очное место. Иначе можно начать с заочного курса.",
          ],
          ...ids.slice(1).map(choice),
        ],
      };
  }
  return { title, text, choices: ids.map(choice) };
}
function choice(id) {
  return [options[id][0], "learn:" + id, options[id][1]];
}
function meet(s, track) {
  const p = player(s);
  const group = {
    primary: "class",
    mixed: "class",
    tutor: "class",
    upper: "class",
    evening: "evening",
    trade: "mentor",
    university: "campus",
    parttime: "campus",
  }[track];
  if (!group) return "";
  p.studyContacts ??= {};
  const old = s.people[p.studyContacts[group]];
  if (old?.died === null) return "";
  const contact = person(
    s,
    (p.seed + s.year) % 2 ? "f" : "m",
    group === "mentor" ? p.born - 23 : p.born,
  );
  contact.birthCity = s.city?.name;
  contact.birthArea = s.city?.area;
  p.studyContacts[group] = contact.id;
  (p.friends ??= []).push(contact.id);
  return (
    " " +
    (group === "mentor"
      ? "Наставником становится "
      : "В кругу общения появляется ") +
    contact.name +
    "."
  );
}
export function enroll(s, effect) {
  let track = effect.slice(6);
  if (track === "grant") track = s.edu >= 65 ? "university" : "parttime";
  const p = player(s);
  const { pressure } = access(s);
  const familyMeans =
    age(s) < 18 ? standardOfLiving(s) : p.education?.familyMeans;
  p.education = { track, since: s.year, familyMeans };
  const practical = ["home", "trade", "work"].includes(track);
  practice(
    s,
    track === "work" ? "organize" : practical ? "craft" : "science",
    practical ? 6 : 2,
  );
  s.edu = clamp(s.edu + (practical ? 0 : 3));
  if (["home", "mixed"].includes(track))
    for (const id of p.parents) {
      const parent = s.people[id];
      if (parent?.died === null) parent.bond = clamp(parent.bond + 4);
    }
  let detail = tracks[track] + ". " + options[track][1];
  if (pressure && ["primary", "upper"].includes(track)) {
    for (const id of p.parents)
      if (s.people[id]?.died === null)
        s.people[id].bond = clamp(s.people[id].bond - 3);
    detail += " Учёбу удалось отстоять, но с родными вышел спор.";
  }
  return detail + meet(s, track);
}
export function educationYear(s, log) {
  const path = player(s).education;
  if (!path) return;
  const { track, since } = path;
  if (
    ["university", "parttime"].includes(track) &&
    s.year - since >= (track === "parttime" ? 5 : 4)
  ) {
    path.track = "graduate";
    if (!s.flags.includes("higher_studies")) s.flags.push("higher_studies");
    s.edu = clamp(s.edu + 6);
    log(
      s,
      "Защита диплома",
      "Завершена программа высшего образования. Квалификация учитывается при найме.",
      "career",
      "graduation",
    );
    return;
  }
  if (
    age(s) > 25 ||
    track === "graduate" ||
    (since < player(s).born + 18 && age(s) > 18)
  )
    return;
  const gain = {
    bridge: 5,
    tutor: 4,
    primary: 2,
    mixed: 1,
    upper: 3,
    evening: 2,
    independent: 2,
    university: 4,
    parttime: 3,
  }[track];
  if (gain) s.edu = clamp(s.edu + gain);
  else practice(s, track === "work" ? "organize" : "craft", 3);
  if (["tutor", "mixed", "parttime", "evening"].includes(track))
    s.joy = clamp(s.joy - 1);
}
