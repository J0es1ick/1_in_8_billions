import { familyMonth } from "./close-circle.js";
import { age, player, addLog } from "./simulation.js";
import { currentJob, practice } from "./employment.js";
import { standardOfLiving } from "./education.js";
import { passiveMoments } from "./turning-points.js";
import { offerYear } from "./year-events.js";

function seed(s, salt) {
  let x = (player(s).seed ^ Math.imul(s.year, 2654435761) ^ salt) >>> 0;
  x = Math.imul(x ^ (x >>> 16), 2246822507);
  return (x ^ (x >>> 13)) >>> 0;
}
function dailyLife(s, month) {
  const a = age(s),
    p = player(s),
    track = p.education?.track,
    job = currentJob(s);
  const studying =
    p.education && (a < 18 || p.education.since >= p.born + 18) && a < 26;
  const choices = [];
  function add(title, text, stat, scene) {
    choices.push({ title, text, stat, scene });
  }
  if (a < 5) {
    add(
      "Новая игра",
      "Знакомая мелодия превращается в игру: теперь герой сам подхватывает ритм.",
      "joy",
    );
    add(
      "Долгая прогулка",
      "По пути домой нашлось столько интересного, что привычная прогулка заняла вдвое больше времени.",
      "edu",
    );
    add(
      "Семейный вечер",
      "Кто-то начинает сказку, а конец все придумывают вместе.",
      "joy",
    );
  }
  if (studying && ["primary", "tutor", "upper", "university"].includes(track)) {
    add(
      "Общий проект",
      "Герой вместе с товарищами по учёбе готовит выступление. Объясняя свою часть, начинает лучше понимать тему.",
      "edu",
      "school",
    );
    add(
      "Самостоятельная работа",
      "На этот раз трудную задачу удалось разобрать без подсказки преподавателя.",
      "edu",
      "school",
    );
  }
  if (
    studying &&
    ["mixed", "evening", "parttime", "independent", "bridge"].includes(track)
  ) {
    add(
      "Занятия после дел",
      "Герой догоняет программу короткими вечерними занятиями. Исписана ещё одна тетрадь.",
      "edu",
      "study",
    );
    add(
      "Помощь с расписанием",
      "Знакомый делится конспектами пропущенной темы. Время между делами уходит на повторение.",
      "edu",
      "study",
    );
  }
  if (["home", "trade", "work"].includes(track) && a < 26) {
    add(
      "Работа своими руками",
      "Герою доверили самостоятельно закончить заказ. Практика прибавила уверенности в ремесле.",
      "craft",
      "work",
    );
    add(
      "Новые обязанности",
      "При распределении дел герой договаривается, кому что удобнее взять на себя.",
      "organize",
      "work",
    );
  }
  if (studying && track !== "graduate" && p.studyContacts) {
    const contact = Object.values(p.studyContacts)
      .reverse()
      .map((id) => s.people[id])
      .find((other) => other?.died === null);
    if (contact)
      add(
        "Встреча после занятий",
        contact.name +
          " предлагает подготовиться вместе. Разобраться в сложной теме вдвоём удаётся быстрее.",
        "edu",
        "study",
      );
  }
  if (job) {
    add(
      "Коллегам нужен совет",
      "В «" +
        job.employer +
        "» герой помогает новичку освоиться. Появляется опыт наставничества.",
      "organize",
      "work",
    );
    add(
      "Сложный заказ",
      "Команда «" +
        job.employer +
        "» поручает герою сверить результат перед сдачей проекта.",
      "edu",
      "work",
    );
  }
  if (a >= 5) {
    const means = standardOfLiving(s);
    if (means === "affluent")
      add(
        "Своя мастерская",
        "В доме нашлось место для инструментов. Свободные часы уходят на собственный проект.",
        "craft",
        "study",
      );
    if (means === "modest")
      add(
        "Обмен в соседнем доме",
        "Соседи делятся нужными вещами. Заодно герой узнаёт, к кому можно обратиться за помощью.",
        "joy",
      );
    if (s.city?.area === "rural")
      add(
        "Дорога между посёлками",
        "По пути на местную ярмарку герой знакомится с людьми из соседнего посёлка.",
        "joy",
      );
    else
      add(
        "Соседи по кварталу",
        "На встрече жителей герой помогает составить расписание общих дел.",
        "organize",
      );
    if (p.partner && s.people[p.partner]?.died === null)
      add(
        "День вдвоём",
        s.people[p.partner].name +
          " предлагает прогуляться вдвоём. Появляется время для давно отложенного разговора.",
        "joy",
      );
    if (s.flags.includes("pet_dog"))
      add(
        "Новый маршрут с собакой",
        "Пёс первым находит тропинку. Ежедневная прогулка заканчивается игрой.",
        "joy",
        "dog",
      );
    if (a >= 60)
      add(
        "Встреча поколений",
        "История из молодости неожиданно помогает младшим разобраться в сегодняшнем споре.",
        "joy",
      );
  }
  s.monthlySeen ??= {};
  const fresh = choices.filter(
    (o) => s.year - (s.monthlySeen[o.title] ?? -Infinity) >= 3,
  );
  if (!fresh.length) return;
  const o = fresh[seed(s, month) % fresh.length];
  s.monthlySeen[o.title] = s.year;
  if (o.stat === "organize" || o.stat === "craft") practice(s, o.stat, 2);
  else s[o.stat] = Math.min(100, s[o.stat] + 1);
  addLog(s, o.title, o.text, "life", o.scene, false);
}
export function passMonths(s, from, to) {
  s.quietSeen ??= [];
  const key = seed(s, 731);
  const early = 1 + (key % 3),
    invite = 4 + ((key >>> 4) % 3),
    late = 8 + ((key >>> 8) % 3);
  for (
    let m = Math.floor(from * 12) + 1;
    m <= Math.min(11, Math.floor(to * 12));
    m++
  ) {
    if (m !== early && m !== invite && m !== late) continue;
    s.clock.fraction = m / 12;
    if (m === early && familyMonth(s, key)) continue;
    if (m === invite) offerYear(s);
    else {
      const moments = passiveMoments.filter(
        ([[lo, hi], title]) =>
          age(s) >= lo && age(s) <= hi && !s.quietSeen.includes(title),
      );
      if (m === late && moments.length) {
        const [, title, text] = moments[key % moments.length];
        s.quietSeen.push(title);
        addLog(s, title, text);
      } else dailyLife(s, m);
    }
  }
}
