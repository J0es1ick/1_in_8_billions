import {
  age,
  baseIncome,
  circle,
  player,
  random,
  addLog,
  descendants,
} from "./simulation.js";
import { healthLimit } from "./living.js";
const clamp = (v) => Math.max(0, Math.min(100, v));
const budget = (s, n) => {
  s.cash += Math.round(n);
  if (s.cash < 0) {
    s.debt -= s.cash;
    s.cash = 0;
  }
};
const percent = (n) => Math.round(n * 100) + "%";

// Proposals save their counterpart, valuation and odds when they arrive.
const paths = [
  {
    id: "public-shares",
    when: (s) =>
      s.company.level >= 3 &&
      s.company.history?.at(-1)?.profit > 0 &&
      s.company.funds >= baseIncome(s) * 0.3,
    details: (s, x) => [
      "Первый крупный инвестор",
      "Инвестор из " +
        x.city +
        " предлагает выкупить 15% вашей доли в «" +
        s.company.name +
        "». Деньги можно вложить в новую линию производства.",
      [
        ["Продать 15% своей доли", "sell"],
        ["Совместно разработать продукт", "build"],
        ["Сохранить дело в семье", "hold"],
      ],
    ],
    apply(s, x, k) {
      if (k === "sell") {
        const sold = s.company.share * 0.15;
        s.company.share -= sold;
        budget(s, x.valuation * sold);
        return "Инвестор получил долю. Деньги от продажи поступили семье.";
      }
      if (k === "build") {
        const cost = Math.round(x.base * 0.3);
        if (s.company.funds < cost)
          return "Компания отложила проект до пополнения счёта.";
        s.company.funds -= cost;
        s.company.value = Math.max(0, s.company.value - cost);
        const ok = random(s) < x.odds;
        if (ok) s.company.research = Math.min(5, (s.company.research ?? 0) + 1);
        return ok
          ? "Совместный продукт прошёл испытания. Спрос проверит следующий год."
          : "Испытания затянулись, вложения пока не окупились.";
      }
      s.rep = clamp(s.rep + 4);
      s.flags.push("family_brand");
      return "Контроль остался у семьи. Это решение войдёт в историю предприятия.";
    },
  },
  {
    id: "council",
    when: (s) => s.career === "politics",
    details: (s, x) => [
      "Бюджет для своего города",
      "Совет в " +
        x.city +
        " выделил деньги на один проект. Какое предложение вы вынесете на голосование?",
      [
        ["Жилищная программа", "housing"],
        ["Дополнительные классы", "schools"],
        ["Заказы для мастерских", "contracts"],
      ],
    ],
    apply(s, x, k) {
      s.policy = k;
      s.marketUntil = s.year + 5;
      s.rep = clamp(s.rep + 7);
      return "Программа утверждена на пять лет. Её условия уже влияют на жизнь города.";
    },
  },
  {
    id: "housing-back",
    when: (s) => s.housing === "street",
    details: (s, x) => [
      "Адрес для почты",
      "В районе " +
        x.city +
        " освободилась комната. Для неё нужен залог. В центре занятости тем временем предлагают временную смену.",
      [
        ["Внести залог в долг", "rent"],
        ["Взять смену за наличные", "shift"],
      ],
    ],
    apply(s, x, k) {
      if (k === "rent") {
        budget(s, -x.base * 0.28);
        s.housing = "rent";
        s.health = Math.min(healthLimit(age(s)), s.health + 5);
        return "Теперь есть адрес для документов. Осталось рассчитаться за залог.";
      }
      budget(s, x.base * 0.16);
      s.xp += 1;
      return "За смену заплатили сразу. Поиск постоянного жилья продолжается.";
    },
  },
  {
    id: "balance-debt",
    when: (s) => s.debt > baseIncome(s) * 0.7,
    details: (s, x) => [
      "Разговор с кредитором",
      "Доходы семьи изменились. Кредитор предлагает обсудить условия.",
      [
        ["Отдать треть свободных средств", "pay"],
        ["Принять дополнительную работу", "shift"],
      ],
    ],
    apply(s, x, k) {
      if (k === "pay") {
        const p = Math.min(s.debt, s.cash / 3);
        s.debt = Math.round((s.debt - p) * 0.9);
        budget(s, -p);
        return "Часть долга погашена, по остатку удалось получить скидку.";
      }
      s.debt = Math.max(0, s.debt - x.base * 0.28);
      s.health = clamp(s.health - 4);
      return "Подработка уменьшила долг, но почти не оставила времени на отдых.";
    },
  },
  {
    id: "family-trade",
    when: (s) =>
      s.company.level > 0 && descendants(s).some((p) => age(s, p) >= 10),
    details: (s, x) => [
      "Место в семейном деле",
      x.relative +
        " приходит на предприятие и спрашивает, кому оно достанется. Что предложить?",
      [
        ["Пригласить учиться управлению", "teach"],
        ["Дать свободу выбрать свой путь", "free"],
      ],
    ],
    apply(s, x, k) {
      const p = s.people[x.id];
      if (p) p.bond = clamp(p.bond + 7);
      if (k === "teach") {
        if (!s.flags.includes("taught_trade")) s.flags.push("taught_trade");
        s.company.skill = Math.min(1, (s.company.skill ?? 0) + 0.03);
        return "Знание семейного дела перейдёт наследнику.";
      }
      s.joy = clamp(s.joy + 8);
      return "Разговор укрепил доверие. Решение о профессии останется за ребёнком.";
    },
  },
  {
    id: "research",
    when: (s) => s.career === "science",
    details: (s, x) => [
      "Чей будет патент?",
      "Лаборатория подготовила заявку. Можно продать лицензию или потратить время на открытое исследование. Вероятность публикации — " +
        percent(x.odds) +
        ".",
      [
        ["Продать лицензию", "license"],
        ["Опубликовать результаты", "publish"],
      ],
    ],
    apply(s, x, k) {
      if (k === "license") {
        budget(s, x.base * 0.62);
        return "Лицензионный платёж поступил на счёт.";
      }
      if (random(s) < x.odds) {
        s.edu = clamp(s.edu + 9);
        s.rep = clamp(s.rep + 8);
        return "Статья опубликована. Ваш метод цитируют коллеги.";
      }
      s.edu = clamp(s.edu + 4);
      return "Редакция запросила доработку. В лаборатории появились новые данные.";
    },
  },
  {
    id: "family-name",
    when: (s) =>
      s.generation > 1 &&
      (s.flags.includes("family_brand") || s.flags.includes("family_scandal")),
    details: (s, x) => [
      "Фамилия на вывеске",
      "Жители " +
        x.city +
        " помнят, как вела дела ваша семья. Вас пригласили обсудить прошлое на открытой встрече.",
      [
        ["Ответить на вопросы", "meet"],
        ["Помочь городу средствами", "give"],
      ],
    ],
    apply(s, x, k) {
      s.rep = clamp(s.rep + (k === "give" ? 10 : 5));
      if (k === "give") budget(s, -x.base * 0.24);
      return "Люди связывают вашу фамилию и с поступками нового поколения.";
    },
  },
  {
    id: "help",
    when: (s) => circle(s).some((p) => p.bond >= 60) && age(s) >= 18,
    details: (s, x) => [
      "Просьба о помощи",
      x.relative +
        " просит помочь с переездом в " +
        x.city +
        ". Как вы договоритесь?",
      [
        ["Помочь деньгами", "gift"],
        ["Провести выходные вместе", "time"],
      ],
    ],
    apply(s, x, k) {
      const p = s.people[x.id];
      if (p) p.bond = clamp(p.bond + (k === "gift" ? 9 : 13));
      if (k === "gift") budget(s, -x.base * 0.14);
      else s.joy = clamp(s.joy + 4);
      return "Близкий человек запомнит эту помощь. Теперь легче попросить поддержки в ответ.";
    },
  },
];
export function makeCrossroad(s) {
  const recent = s.recentCrossroads ?? [],
    options = paths.filter((p) => p.when(s) && !recent.includes(p.id));
  if (!options.length) return null;
  const p = options[Math.floor(random(s) * options.length)];
  const pool =
    p.id === "family-trade"
      ? descendants(s).filter((k) => age(s, k) >= 10)
      : circle(s).filter((k) => k.bond >= 60);
  const relative = pool[Math.floor(random(s) * pool.length)];
  s.recentCrossroads = [...recent, p.id].slice(-3);
  return {
    key: p.id,
    id: relative?.id,
    relative: relative?.name ?? "Близкий человек",
    city: s.city?.name ?? "городе",
    base: baseIncome(s),
    valuation: s.company.value,
    odds: 0.42 + s.edu * 0.004 + s.rep * 0.001,
  };
}
export function presentCrossroad(s) {
  const x = s.crossroad,
    p = paths.find((p) => p.id === x?.key);
  if (!p) return null;
  const [title, text, choices] = p.details(s, x);
  return { title, text, choices };
}
export function resolveCrossroad(s, index) {
  if (s.gate !== "crossroad" || s.dead) return false;
  const x = s.crossroad,
    p = paths.find((p) => p.id === x?.key),
    view = presentCrossroad(s);
  const chosen = view?.choices[index];
  if (!chosen) return false;
  const result = p.apply(s, x, chosen[1]);
  s.gate = null;
  s.crossroad = null;
  addLog(
    s,
    view.title,
    chosen[0] + ". " + result,
    "choice",
    x.key === "housing-back" && chosen[1] === "rent" ? "moving" : undefined,
  );
  return true;
}
