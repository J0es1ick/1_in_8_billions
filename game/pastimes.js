// All costs here are paid by the person. Firm cash never enters a personal purchase.
import { worth } from "./shared-wallet.js";
export const luxuryAccess = (s, base) =>
  !!s.company?.level &&
  worth(s) >= 8 * base &&
  s.company.history?.slice(-2).length === 2 &&
  s.company.history.slice(-2).every((y) => y.profit > 0);
const buy = (group, name, rate, gains, extras = {}) => ({
  group,
  name,
  rate,
  gains,
  ...extras,
});
const durable = (group, name, object, rate, gains, uses, extras = {}) =>
  buy(group, name, rate, gains, { object, uses, ...extras });
export const NEW_PURCHASES = {
  washer: durable(
    "home",
    "Купить стиральную машину",
    "Стиральная машина",
    0.18,
    { joy: 3 },
    [
      [
        "Освободить вечер для отдыха",
        { joy: 4, health: 1 },
        "Домашние дела закончились раньше обычного.",
      ],
    ],
  ),
  sewing: durable(
    "home",
    "Купить швейную машину",
    "Швейная машина",
    0.12,
    { edu: 2 },
    [
      [
        "Сшить вещь по своей выкройке",
        { edu: 3, joy: 2 },
        "После нескольких примерок вещь готова.",
      ],
    ],
  ),
  guitar: durable("culture", "Купить гитару", "Гитара", 0.08, { joy: 3 }, [
    [
      "Разучить любимую песню",
      { joy: 3, edu: 2 },
      "Герой сыграл песню целиком.",
    ],
    [
      "Дать небольшой концерт",
      { rep: 3, joy: 2 },
      "Слушатели попросили сыграть ещё.",
    ],
  ]),
  telescope: durable("learn", "Купить телескоп", "Телескоп", 0.14, { edu: 4 }, [
    [
      "Вести дневник наблюдений",
      { edu: 5 },
      "В дневнике появилась карта видимой части неба.",
    ],
  ]),
  tent: durable("travel", "Купить палатку", "Палатка", 0.065, { joy: 2 }, [
    [
      "Провести выходные на природе",
      { health: 3, joy: 4 },
      "Утром герой проснулся у тропы и встретил рассвет.",
    ],
  ]),
  mat: durable(
    "health",
    "Купить спортивный коврик",
    "Спортивный коврик",
    0.012,
    { health: 2 },
    [
      [
        "Потренироваться дома",
        { health: 3, joy: 1 },
        "Удалось выделить время на занятия дома.",
      ],
    ],
  ),
  oven: buy(
    "home",
    "Обновить кухню",
    0.38,
    { joy: 7, edu: 2 },
    { scene: "cooking" },
  ),
  pottery: buy(
    "culture",
    "Слепить посуду на гончарном круге",
    0.018,
    { edu: 3, joy: 4 },
    { scene: "repair" },
  ),
  dance: buy("culture", "Взять урок танца", 0.015, { health: 2, joy: 4 }),
  theatre: buy(
    "culture",
    "Пойти на премьеру в театр",
    0.026,
    { joy: 5, edu: 2 },
    { scene: "recital" },
  ),
  books: buy(
    "learn",
    "Собрать домашнюю библиотеку",
    0.07,
    { edu: 6, joy: 2 },
    { scene: "bookclub" },
  ),
  language: buy("learn", "Записаться на языковой интенсив", 0.1, {
    edu: 8,
    rep: 1,
  }),
  cookingClass: buy(
    "learn",
    "Пройти кулинарный мастер-класс",
    0.022,
    { edu: 3, joy: 3 },
    { scene: "cooking" },
  ),
  swim: buy("health", "Купить абонемент в бассейн", 0.035, {
    health: 6,
    joy: 2,
  }),
  walking: buy(
    "health",
    "Записаться в поход выходного дня",
    0.025,
    { health: 4, joy: 4 },
    { scene: "recovery" },
  ),
  rail: buy("travel", "Поехать в другой город на выходные", 0.055, {
    edu: 3,
    joy: 5,
  }),
  sea: buy(
    "travel",
    "Пройти парусный курс",
    0.12,
    { health: 4, edu: 4 },
    { scene: "sailing" },
  ),
  picnic: buy("social", "Устроить пикник для друзей", 0.018, {
    rep: 2,
    joy: 4,
  }),
  tutoring: buy(
    "social",
    "Оплатить учебники для местной библиотеки",
    0.12,
    { rep: 6, edu: 2 },
    { scene: "bookclub" },
  ),
  charity: buy(
    "social",
    "Организовать соседский праздник",
    0.09,
    { rep: 5, joy: 4 },
    { scene: "gala" },
  ),
  gala: buy(
    "prestige",
    "Провести благотворительный вечер",
    1.4,
    { rep: 14, joy: 6 },
    { story: "gala", scene: "gala" },
  ),
  scholarship: buy(
    "prestige",
    "Учредить именную стипендию",
    2.2,
    { rep: 17, edu: 8 },
    { story: "scholarship", scene: "bookclub" },
  ),
  regatta: buy(
    "prestige",
    "Выступить в парусной регате",
    1.1,
    { health: 9, joy: 15 },
    { story: "regatta", scene: "sailing" },
  ),
  collectors: buy(
    "prestige",
    "Стать меценатом выставки",
    1.65,
    { edu: 11, rep: 13 },
    { story: "collectors", scene: "gala" },
  ),
  members: buy(
    "prestige",
    "Провести вечер в закрытом клубе",
    0.75,
    { rep: 7, joy: 12 },
    { story: "members", scene: "club" },
  ),
  retreat: buy(
    "prestige",
    "Уехать в длительное восстановительное путешествие",
    1.25,
    { health: 13, joy: 15 },
    { story: "retreat", scene: "recovery" },
  ),
};
const stories = {
  gala: [
    "После сбора средств",
    "Как распорядиться вниманием гостей?",
    [
      ["Опубликовать смету", "Репутация +4", "trust"],
      ["Привлечь новых участников", "Навык организации +4", "network"],
    ],
  ],
  scholarship: [
    "Первый стипендиат",
    "Комиссия предлагает владельцу познакомиться с участниками.",
    [
      ["Стать наставником", "Знания +4", "learn"],
      [
        "Передать отбор преподавателям",
        "Подготовка команды вырастет",
        "delegate",
      ],
    ],
  ],
  regatta: [
    "После финиша",
    "Экипаж хочет снова тренироваться вместе.",
    [
      ["Взять день отдыха", "Нагрузка снизится", "rest"],
      ["Обсудить маршрут с командой", "Навык организации +4", "network"],
    ],
  ],
  collectors: [
    "Судьба выставки",
    "После закрытия выставки организаторы предлагают два продолжения.",
    [
      ["Открыть бесплатный показ", "Репутация +4", "trust"],
      ["Составить каталог работ", "Знания +4", "learn"],
    ],
  ],
  retreat: [
    "Отпуск заканчивается",
    "В дороге удалось понять, сколько вечеров занимала работа.",
    [
      ["Сохранить дни без встреч", "Нагрузка снизится", "rest"],
      ["Передать часть дел команде", "Подготовка команды вырастет", "delegate"],
    ],
  ],
  members: [
    "После закрытия клуба",
    "Часть гостей переходит за игровой стол. В соседнем зале продолжается разговор.",
    [
      [
        "Остаться в гостиной",
        "Навык организации +4. Дополнительных расходов нет.",
        "network",
      ],
      [
        "Присоединиться к игре",
        "Цена вечера увеличится. Повторение усиливает риск утраты контроля.",
        "gamble",
      ],
      ["Уехать домой", "Нагрузка снизится", "rest"],
    ],
  ],
  support: [
    "Стало трудно остановиться",
    "Азарт начинает занимать время, отложенное на отдых и работу. Как поступить?",
    [
      [
        "Ограничить доступ к игре и обратиться за поддержкой",
        "Два года без новых ставок. Восстановление идёт постепенно.",
        "support",
      ],
      [
        "Взять паузу своими силами",
        "Риск немного снизится. Возможен возврат к игре.",
        "pause",
      ],
    ],
  ],
};
export const purchaseStoryTitle = (key) => stories[key]?.[0];
export const personalEvent = (s) => s.people[s.active].personalQueue?.[0];
export function personalView(s) {
  const event = personalEvent(s),
    story = stories[event?.key];
  if (!story) return null;
  return {
    token: event.year + "-" + event.key,
    title: story[0],
    text: story[1],
    fact: event.key === "support" ? "gambling" : null,
    options: story[2].map(([label, detail, id]) => ({
      label,
      detail,
      id,
      cost: id === "gamble" ? event.fee : 0,
      locked:
        id === "gamble" &&
        (s.people[s.active].habits?.blockedUntil ?? 0) >= s.year,
    })),
  };
}
function enqueue(s, key, fee = 0) {
  const me = s.people[s.active];
  (me.personalQueue ??= []).push({ key, fee, year: s.year });
}
export function purchaseAftermath(s, item, base) {
  if (item.story) enqueue(s, item.story, Math.max(1, Math.round(base * 0.12)));
}
export function resolvePersonal(s, id, log, rng) {
  if (s.dead || s.gate !== "personal") return false;
  const event = personalEvent(s),
    view = personalView(s),
    opt = view?.options.find((o) => o.id === id);
  if (!opt || opt.locked || s.cash < opt.cost) return false;
  const me = s.people[s.active],
    h = (me.habits ??= {});
  s.cash -= opt.cost;
  if (opt.cost)
    (s.purchases ??= []).push({
      id: "club-fee",
      owner: s.active,
      year: s.year,
      label: "Вечер за игровым столом",
      cost: opt.cost,
    });
  let result = opt.detail;
  if (id === "gamble") {
    h.exposure = (h.exposure ?? 0) + 1;
    h.lastPlay = s.year;
    result =
      "За игровым столом потрачено " + opt.cost + " $ из личных средств.";
    if (
      h.exposure >= 2 &&
      !h.struggling &&
      rng(s) <
        Math.min(0.85, 0.3 + (h.exposure - 2) * 0.2 + (h.load ?? 0) * 0.08)
    ) {
      h.struggling = true;
      enqueue(s, "support");
      result += " Всё труднее уйти вовремя.";
    }
  } else if (id === "support") {
    h.blockedUntil = s.year + 2;
    h.support = true;
    h.rested = 0;
  } else if (id === "pause") {
    h.exposure = Math.max(0, (h.exposure ?? 0) - 1);
    h.rested = 0;
  } else if (id === "network") {
    me.skills ??= {};
    me.skills.organize = Math.min(100, (me.skills.organize ?? 0) + 4);
  } else if (id === "trust") s.rep = Math.min(100, s.rep + 4);
  else if (id === "learn") s.edu = Math.min(100, s.edu + 4);
  else if (id === "rest") h.load = Math.max(0, (h.load ?? 0) - 2);
  else if (id === "delegate" && s.company?.level)
    s.company.skill = Math.min(1, (s.company.skill ?? 0) + 0.05);
  me.personalQueue.shift();
  s.gate = null;
  log(
    s,
    view.title,
    opt.label + ". " + result,
    "choice",
    id === "support" ? "recovery" : undefined,
  );
  if (view.fact) s.log[0].fact = view.fact;
  return true;
}
export function habitsYear(s, log) {
  const me = s.people[s.active];
  const dualRole = !!(
    s.company?.level &&
    s.contract &&
    (s.company.policy?.kind !== "delegate" || s.company.policy.until < s.year)
  );
  if (dualRole && (s.year + me.seed) % 2 === 0) {
    const h = (me.habits ??= {});
    h.load = Math.min(5, (h.load ?? 0) + 1);
    h.lastOvertime = s.year;
  }
  const h = me.habits;
  if (!h) return;
  if ((h.lastOvertime ?? -Infinity) < s.year - 1)
    h.load = Math.max(0, (h.load ?? 0) - 1);
  if ((h.lastPlay ?? -Infinity) < s.year - 1) {
    h.exposure = Math.max(0, (h.exposure ?? 0) - 1);
    h.rested = (h.rested ?? 0) + 1;
    if (
      h.struggling &&
      h.rested >= (h.support ? 2 : h.familySupportUntil >= s.year ? 3 : 4)
    ) {
      h.struggling = false;
      h.support = false;
      log(
        s,
        "Вернулось время для себя",
        "Несколько спокойных сезонов помогли герою вернуться к привычному ритму.",
        "life",
        "recovery",
      );
    }
  } else h.rested = 0;
  if (h.struggling) {
    s.joy = Math.max(0, s.joy - 2);
    if (
      !h.support &&
      s.year - (h.lastOffer ?? h.lastPlay) >= 2 &&
      !me.personalQueue?.some((e) => e.key === "support")
    ) {
      enqueue(s, "support");
      h.lastOffer = s.year;
    }
  }
}
