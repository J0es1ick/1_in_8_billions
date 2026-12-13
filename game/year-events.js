import { familyInvitations } from "./close-circle.js";
import { standardOfLiving } from "./education.js";
import { actions, addLog, age, baseIncome, player } from "./simulation.js";
import { managesFirm } from "./business.js";
import { partnerOf, sharesHome } from "./relationships.js";

const choice = (effect, label, target) => ({ effect, label, target });
const skip = choice("pass", "Оставить всё как есть");
function draw(s, key) {
  let n = (player(s).seed ^ Math.imul(s.year, 2654435761)) >>> 0;
  for (const ch of key) n = Math.imul(n ^ ch.charCodeAt(0), 16777619) >>> 0;
  n = Math.imul(n ^ (n >>> 16), 2246822507) >>> 0;
  return ((n ^ (n >>> 13)) >>> 0) / 4294967296;
}
// A year's invitation is saved with its options, so reopening the chronicle never rerolls it.
export function offerYear(s) {
  if (s.dead || s.gate || s.yearEvent?.year === s.year) return;
  const a = age(s),
    me = player(s),
    base = baseIncome(s),
    mate = partnerOf(s);
  const available = actions(s).filter((x) => !x.reason),
    byId = new Map(available.map((x) => [x.id, x]));
  const active = new Set(s.directions ?? []),
    offers = [];
  function add(id, title, text, options, vectors = [], weight = 1) {
    const choices = options.filter(Boolean);
    if (!choices.length) return;
    const last = s.eventYears?.[id],
      gap = last == null ? 6 : Math.max(0, s.year - last);
    const affinity = vectors.some((k) => active.has(k)) ? 3 : 1;
    const score =
      -Math.log(Math.max(0.000001, draw(s, id))) /
      (weight * affinity * (0.1 + Math.min(6, gap) / 3));
    offers.push({ id, title, text, choices: [...choices, skip], score });
  }
  const act = (id, label, target) =>
    byId.has(id) ? choice(id, label ?? byId.get(id).title, target) : null;
  if (a < 5) {
    add(
      "childhood",
      [
        "Первые впечатления",
        "Знакомый голос",
        "Первая прогулка",
        "Вопросы обо всём",
        "Новый друг во дворе",
      ][Math.min(a, 4)],
      "Сегодня у близких есть время провести день вместе.",
      [
        act("social", "Побыть с родными"),
        a >= 3 ? act("study", "Исследовать новое") : act("rest", "Отдохнуть"),
      ],
    );
  } else {
    add(
      "everyday",
      "Свободный день",
      "Планы на день неожиданно освободились.",
      [
        act("study", "Разобраться в интересной теме"),
        act("rest", "Выйти на прогулку"),
        act("social", "Увидеться с близкими"),
      ],
      ["curiosity", "health"],
      0.55,
    );
    if (
      a < 18 &&
      !["home", "trade", "independent"].includes(me.education?.track)
    )
      add(
        "classmates",
        "Встреча после занятий",
        "Ребята собираются провести вечер вместе.",
        [
          act("friend", "Познакомиться поближе"),
          act("social", "Позвать знакомых"),
        ],
        ["people"],
      );
  }
  const track = me.education?.track;
  if (a >= 8 && a < 16 && track === "home") {
    add(
      "returnClass",
      s.city?.area === "rural"
        ? "Попутчики до школы"
        : "Место в соседней школе",
      s.city?.area === "rural"
        ? "Соседняя семья ездит на занятия и предлагает брать героя с собой несколько дней в неделю."
        : "Учитель приглашает прийти на занятия по расписанию, которое можно совместить с домашними делами.",
      [
        choice("backToSchool", "Вернуться к урокам и помогать дома"),
        act("social", "Обсудить дела с родными"),
      ],
      ["curiosity", "people"],
      2.4,
    );
  }
  if (a >= 9 && a < 18 && track && track !== "home") {
    const means = standardOfLiving(s);
    if (means === "modest")
      add(
        "sharedBooks",
        "Учебники на двоих",
        "Новый комплект дорог для семьи. Знакомые предлагают делить книги и готовиться по очереди.",
        [
          act("study", "Вместе разобрать задания"),
          act("friend", "Найти напарника для занятий"),
        ],
        ["curiosity", "people"],
        1.8,
      );
    if (means === "affluent")
      add(
        "summerStudio",
        "Свободное место в студии",
        "Семья может устроить героя на летние занятия. Мастерская и творческая студия набирают небольшие группы.",
        [
          act("train:craft", "Пойти в мастерскую"),
          act("train:arts", "Попробовать творческую студию"),
          act("rest", "Оставить лето свободным"),
        ],
        ["craft", "art"],
        1.7,
      );
  }
  if (a >= 14 && (!managesFirm(s) || active.has("employment"))) {
    const favored = active.has("science")
      ? "science"
      : active.has("craft")
        ? "trade"
        : active.has("art")
          ? "arts"
          : "employee";
    const openings = available
      .filter((x) => x.vacancy)
      .sort((x, y) => {
        const score = (v) =>
          (v.vacancy.career === favored ? 0.6 : 0) +
          (v.vacancy.priorGrade ? 0.95 : 0) +
          draw(s, v.id);
        return score(y) - score(x);
      })
      .slice(0, 3);
    const trained = me.education?.track;
    const mentor = s.people[me.studyContacts?.mentor];
    const contact = s.people[me.studyContacts?.campus];
    if (
      !s.contract &&
      ((trained === "trade" && mentor?.died === null) ||
        (trained === "graduate" && contact?.died === null))
    ) {
      const apprentice = trained === "trade",
        friend = apprentice ? mentor : contact;
      const jobs = available
        .filter(
          (v) =>
            v.vacancy &&
            (apprentice
              ? v.vacancy.career === "trade"
              : v.vacancy.career === "science" ||
                v.vacancy.profession === "developer"),
        )
        .slice(0, 2);
      add(
        "referral",
        apprentice ? "Вакансия от наставника" : "Весть от выпускников",
        friend.name +
          " делится вакансией по знакомому профилю. При найме учтут знания и практику героя.",
        jobs.map((v) => act(v.id, v.title)),
        ["employment", apprentice ? "craft" : "science"],
        3.6,
      );
    }
    add(
      "work",
      s.career === "none" || s.career === "business"
        ? "Появилась работа"
        : "Возможность сменить профессию",
      "Можно попробовать себя в одной из открытых профессий. Решение о найме станет известно сразу.",
      openings.map((x) =>
        act(
          x.id,
          x.title + " · " + Math.round(x.qualification.chance * 100) + "%",
        ),
      ),
      ["science", "craft", "art", "independence", "employment", "company"],
      s.career === "none" || s.career === "business" ? 3.7 : 0.45,
    );
  }
  if (a >= 18) {
    add(
      "relocate",
      "Возможность переезда",
      "Появилась возможность сменить место жительства. Перед решением можно выбрать город и посмотреть цену.",
      [
        s.cash >= Math.round(base * 0.12) && act("move", "Посмотреть города"),
        act("buy", "Купить дом здесь"),
        act("sell", "Продать своё жильё"),
        act("rent", "Снять отдельное жильё"),
        act("returnHome", "Вернуться к родным"),
      ],
      ["independence"],
      1.2,
    );
    if (s.housing === "rent" && s.cash < base * 0.4)
      add(
        "rentcost",
        "Аренду стало трудно оплачивать",
        "Хозяин просит определиться с жильём на следующий год.",
        [act("returnHome"), act("street", "Оставить съёмное жильё")],
        [],
        1.3,
      );
    if (s.housing === "street")
      add(
        "shelter",
        "Есть где переночевать",
        "Появился шанс устроить быт на новом месте.",
        [act("shelter"), act("rent"), act("support")],
        ["independence"],
        4,
      );

    if (!mate)
      add(
        "meet",
        "Новое знакомство",
        "В кругу знакомых появился человек, с которым хочется провести больше времени.",
        [
          act("partner", "Познакомиться с женщиной", "f"),
          act("partner", "Познакомиться с мужчиной", "m"),
        ],
        ["kin", "people"],
        1.8,
      );
    if (mate) {
      add(
        "couple",
        "Разговор о будущем",
        mate.name + " хочет обсудить ваши планы.",
        [
          act("cohabit"),
          act("marry"),
          act("date"),
          mate.bond < 55 ? act("separate") : null,
        ],
        ["kin"],
      );
    }
    if (!managesFirm(s))
      add(
        "venture",
        "Идея для своего дела",
        "Вы можете вложить собственные накопления. Название, отрасль и сумма определятся перед открытием.",
        [act("found", "Обдумать открытие")],
        ["company"],
        1.15,
      );
    if (managesFirm(s) && s.company.losses > 0)
      add(
        "rescue",
        "У компании убытки",
        s.company.name + " требуется больше оборотных средств.",
        [act("reserve", "Вложить деньги в компанию")],
        ["company"],
      );
    if (!managesFirm(s))
      add(
        "civic",
        s.career === "politics" ? "Предстоят выборы" : "Городская инициатива",
        "Соседи ищут того, кто будет представлять их интересы.",
        [
          s.career === "politics" ? act("election") : act("politics"),
          act("community"),
        ],
        ["lead"],
        0.8,
      );
    add(
      "expenses",
      "Планы на год",
      "Пора решить, сколько выделить на здоровье, отдых и другие личные расходы.",
      [
        choice("plan", "Настроить годовые траты"),
        choice(
          "insurance",
          s.insured ? "Отказаться от страховки" : "Оформить страховку",
        ),
      ].filter(
        (x) => x.effect !== "insurance" || s.insured || s.cash >= base * 0.025,
      ),
      [],
      1,
    );
    if (mate && sharesHome(me))
      add(
        "joint",
        "Семейные накопления",
        mate.name + " предлагает обсудить общий резерв.",
        [
          s.cash > 1 && choice("sharedDeposit", "Пополнить общий счёт"),
          s.sharedWallet?.own > 0 &&
            choice("sharedWithdraw", "Вернуть свою долю на личный счёт"),
        ],
        ["kin"],
        0.8,
      );
    if (s.career !== "none" && s.career !== "business" && a >= 60)
      add(
        "retire",
        "Время для себя",
        "Можно оставить должность и посвятить время другим делам.",
        [act("quit", "Оставить работу")],
        [],
        0.9,
      );
    const finance = [
      s.cash > 1 && choice("save", "Пополнить вклад"),
      s.cash > 1 && choice("invest", "Купить паи"),
      s.savings > 0 && choice("withdraw", "Закрыть вклад"),
      s.investment > 0 && choice("redeem", "Продать паи"),
    ];
    add(
      "capital",
      "Свободные средства",
      "Можно пересмотреть, где хранятся ваши деньги.",
      finance,
      ["independence", "company"],
      0.65,
    );
  }
  const family = familyInvitations(s).sort(
    (a, b) => draw(s, "pick-" + a.id) - draw(s, "pick-" + b.id),
  )[0];
  if (family) {
    add(
      family.id,
      family.title,
      family.text,
      family.choices,
      ["kin", "people"],
      2.8,
    );
    Object.assign(offers.at(-1), { person: family.person, fact: family.fact });
  }
  if (!offers.length)
    offers.push({
      id: "quiet",
      title: "Тихий год",
      text: "Жизнь идёт своим чередом.",
      choices: [skip],
      score: 0,
    });
  const event = offers.sort((x, y) => x.score - y.score)[0];
  if (event) {
    s.yearEvent = {
      year: s.year,
      owner: s.active,
      id: event.id,
      title: event.title,
      text: event.text,
      choices: event.choices,
      ...(event.person ? { person: event.person } : {}),
      ...(event.fact ? { fact: event.fact } : {}),
    };
    (s.eventYears ??= {})[event.id] = s.year;
    addLog(s, event.title, event.text, "life");
    if (event.fact) s.log[0].fact = event.fact;
  }
}
