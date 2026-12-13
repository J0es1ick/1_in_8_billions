import {
  jobForAction,
  jobName,
  hireChance,
  vacancy,
  gradeSalary,
} from "./employment.js";
import { proposalChance, partnerOf } from "./relationships.js";
import {
  age,
  annualBudget,
  baseIncome,
  circle,
  currentStory,
} from "./simulation.js";
import {
  answer,
  chooseTurn,
  acceptOffer,
  takeAction,
  DREAMS,
} from "./lifeline.js";
import { turningPoint } from "./turning-points.js";
import { presentCrossroad, resolveCrossroad } from "./crossroads.js";
import { HOUSING } from "./people.js";

const flagNotes = {
  family_later: "Вопрос о ребёнке вернётся в 36 лет, если детей ещё не будет.",
  family_archive: "Семейный архив сохранится у наследников.",
  taught_trade: "Знание дела прибавит наследнику 8 знаний.",
  family_brand: "Фамильную марку унаследуют потомки.",
  master_school: "Следующее поколение сохранит память о школе мастера.",
  higher_studies: "В биографии появится отметка о высшем образовании.",
};
function trial(s) {
  const { world, peers, album, log, history, ...state } = s;
  return {
    ...structuredClone(state),
    world,
    peers: [],
    album: [],
    log: [],
    history: [...(history ?? [])],
  };
}
export function previewChoice(s, kind, value) {
  const lines = [],
    changes = [];
  if (kind === "dream") {
    const dream = DREAMS.find((d) => d.id === value);
    if (dream)
      lines.push(dream.goal, "Исполнение мечты прибавит до 10 радости.");
    return { lines, changes };
  }
  if (kind === "inherit") {
    const heir = s.people[value];
    if (heir)
      lines.push(
        heir.name +
          " продолжит жизнь в возрасте " +
          age(s, heir) +
          " лет. Дом, деньги, доля в компании и долги останутся в семье. Близость с предшественником повлияет на знания, радость и репутацию.",
      );
    return { lines, changes };
  }
  const effect =
    kind === "act"
      ? value
      : kind === "turn"
        ? turningPoint(s)?.choices[value]?.[1]
        : null;
  const role = effect && jobForAction(effect);
  if (role) {
    const offer = vacancy(s, role);
    return {
      lines: [
        offer.title +
          " · " +
          offer.employer +
          ". " +
          (offer.priorGrade
            ? "Учтён опыт на должности «" +
              role.titles[offer.priorGrade] +
              "». Грейд вакансии зависит от местного спроса, навыков и перерыва в профессии. "
            : "") +
          "Результат появится сразу. Шанс получить должность — " +
          Math.round(hireChance(s, role, offer) * 100) +
          "%. При успехе вы сразу начнёте работу. При отказе текущее занятие сохранится.",
      ],
      changes: [
        {
          label: "Оклад вакансии за год",
          salaryCountry: s.country,
          value: gradeSalary(baseIncome(s), offer),
          money: true,
        },
      ],
    };
  }
  if (effect === "found")
    return {
      lines: [
        "Вы выберете отрасль и увидите стоимость открытия. Текущая работа сохранится. Компания платит ежегодные дивиденды из прибыли, а свободные средства можно вывести через кошелёк.",
      ],
      changes,
    };
  if (effect === "marry" && partnerOf(s))
    return {
      lines: [
        "Шанс согласия — " +
          Math.round(proposalChance(partnerOf(s)) * 100) +
          "%. Супруги делят расходы на жильё. В случае отказа отношения продолжатся.",
      ],
      changes,
    };
  const next = trial(s);
  if (kind === "crossroad") {
    const x = s.crossroad,
      effect = presentCrossroad(s)?.choices[value]?.[1];
    if (effect === "build" || effect === "publish") {
      const odds = Math.round(x.odds * 100);
      if (effect === "build") {
        changes.push({
          label: "Расходы на продукт",
          value: Math.round(x.base * 0.3),
          money: true,
        });
        lines.push(
          "Шанс успеха " +
            odds +
            "%. Разработка оплачивается со счёта компании. Успешные испытания улучшают продукт. Финансовый результат зависит от будущих заказов.",
        );
      } else
        lines.push(
          "Шанс публикации " +
            odds +
            "%. Публикация даст до 9 знаний и 8 репутации, доработка — до 4 знаний.",
        );
      return { lines, changes };
    }
    if (!resolveCrossroad(next, value)) return { lines, changes };
    if (effect === "housing" || effect === "schools" || effect === "contracts")
      lines.push(
        {
          housing: "Аренда станет дешевле.",
          schools: "Школьники будут быстрее набирать знания.",
          contracts: "Вырастут дивиденды семейных предприятий.",
        }[effect] + " Программа действует пять лет.",
      );
    else lines.push(next.log[0].text.split(". ").slice(1).join(". "));
  } else if (kind === "choice") {
    const option = currentStory(s).options[value];
    if (!option || !answer(next, value)) return { lines, changes };
    lines.push(option.result);
  } else if (kind === "turn") {
    if (!chooseTurn(next, value)) return { lines, changes };
    const effect = turningPoint(s).choices[value][1];
    if (effect.startsWith("learn:")) lines.push(next.log[0].text);
    if (effect === "partner")
      lines.push(
        "Вы начнёте встречаться. После решения жить вместе можно будет делить расходы на жильё.",
      );
    if (effect === "child")
      lines.push(
        "В семье появится ребёнок. После вашей смерти за него можно будет продолжить игру, если он переживёт вас.",
      );
    if (effect === "friend")
      lines.push("В вашем кругу появится новый друг, если есть место.");
  } else if (kind === "job") {
    if (!acceptOffer(next, value === "yes")) return { lines, changes };
    if (value === "no")
      lines.push("Вакансия закроется. Занятие и нынешний доход сохранятся.");
    else
      lines.push(
        "Вы начнёте работу в организации «" +
          s.offer.employer +
          "». " +
          {
            training: "Дополнительное обучение даёт 1 знание за год.",
            health: "Страховка покрывает 85% расходов на лечение.",
            bonus: "Герой сразу получит премию в размере 10% ставки.",
          }[s.offer.benefit] +
          (s.offer.stability === "seasonal"
            ? " При спаде есть риск потерять сезонный контракт."
            : ""),
      );
  } else if (kind === "act") {
    if (value === "election")
      return {
        lines: [
          "При победе вы займёте следующую должность и получите до 8 репутации. При поражении узнаваемость принесёт до 4 репутации.",
        ],
        changes,
      };
    if (value === "move")
      return {
        lines: [
          "Вы сможете выбрать город и увидеть цену. Семья перейдёт на аренду. Прежний дом можно сохранить, сдать жильцам или продать отдельным решением. При переезде за границу герой оставит наёмную или политическую должность. В собственности останется доля в бизнесе.",
        ],
        changes: [],
      };
    if (!takeAction(next, value)) return { lines, changes };
  } else return { lines, changes };
  const add = (label, n, money = false) => {
    if (Math.abs(n) >= 0.5)
      changes.push({ label, value: Math.round(n), money, signed: true });
  };
  for (const [k, label] of Object.entries({
    health: "Здоровье",
    joy: "Радость",
    edu: "Знания",
    rep: "Репутация",
    xp: "Опыт",
  }))
    add(label, next[k] - s[k]);
  for (const [k, label] of Object.entries({
    cash: age(s) < 18 ? "Деньги семьи" : "Личный счёт",
    debt: age(s) < 18 ? "Долг семьи" : "Личный долг",
    homeValue: "Недвижимость",
  }))
    add(label, next[k] - s[k], true);
  add(
    age(s) < 18 ? "Доля семьи в бизнесе" : "Ваша доля в бизнесе",
    next.company.value * next.company.share - s.company.value * s.company.share,
    true,
  );
  add("Зарплата за год", annualBudget(next).pay - annualBudget(s).pay, true);
  if (next.career !== s.career)
    lines.push("Занятие после выбора — " + jobName(next) + ".");
  if (next.housing !== s.housing)
    lines.push("Жильё после выбора — " + HOUSING[next.housing] + ".");
  const bonds = circle(s)
    .map((p) => (next.people[p.id]?.bond ?? p.bond) - p.bond)
    .filter((n) => n);
  if (bonds.length) {
    const strongest = bonds.reduce((a, b) =>
      Math.abs(a) > Math.abs(b) ? a : b,
    );
    lines.push(
      "Близость с окружением " +
        (strongest > 0 ? "вырастет" : "снизится") +
        " до " +
        Math.round(Math.abs(strongest)) +
        " пунктов.",
    );
  }
  for (const flag of next.flags.filter((f) => !s.flags.includes(f)))
    if (flagNotes[flag]) lines.push(flagNotes[flag]);
  if (!lines.length && !changes.length)
    lines.push(next.lastAction || "Выбор останется в летописи.");
  return { lines, changes };
}
