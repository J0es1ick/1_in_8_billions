import { purchaseStoryTitle } from "../game/pastimes.js";
import { leaderProfile } from "../game/leadership.js";
import { educationName } from "../game/education.js";
import {
  age,
  annualBudget,
  baseIncome,
  firmRank,
  player,
} from "../game/simulation.js";
import {
  aptitude,
  skill,
  SKILLS,
  currentJob,
  careerLadder,
  gradeSalary,
  hiringMarket,
  review,
} from "../game/employment.js";
import {
  LIFESTYLES,
  PURCHASES,
  STAT_NAMES,
  purchaseQuote,
  useQuote,
  CATEGORIES,
  LEVELS,
  defaultPlan,
  aidTerms,
} from "../game/living.js";
import {
  businessProposal,
  SECTORS,
  openingCost,
  payoutQuote,
  businessSkills,
} from "../game/business.js";
import { SEARCH_TYPES, searchReason, pendingSearch } from "../game/shopping.js";
import { money, moneyText, salaryMoney, currencyField } from "./money.js";
const note = (t) => '<p class="field-note">' + t + "</p>";
const head = (t) => '<h3 class="asset-title">' + t + "</h3>";
function select(label, key, options, current, locked) {
  return (
    '<label class="select-field">' +
    label +
    '<select data-plan="' +
    key +
    '" ' +
    (locked ? "disabled" : "") +
    ">" +
    Object.entries(options)
      .map(
        ([id, n]) =>
          '<option value="' +
          id +
          '" ' +
          (String(id) === String(current) ? "selected" : "") +
          ">" +
          n +
          "</option>",
      )
      .join("") +
    "</select></label>"
  );
}
export function expenses(s, { row, btn }, editing = false) {
  const b = annualBudget(s),
    plan = s.spending ?? defaultPlan(),
    last = s.lastBudget,
    locked =
      !editing || s.dead || s.awaitingBirthStart || s.gate === "adulthood";
  const account =
    age(s) < 18 ? "Расходы родительской семьи" : "Ваши личные расходы";
  const stat = (k, n) => row(k, money(n)),
    report = last?.openingCash !== undefined;
  const categories = Object.entries(CATEGORIES)
    .map(
      ([id, c]) =>
        '<div class="spend-category">' +
        (editing
          ? select(c.name, id, LEVELS, plan[id], locked)
          : row(c.name, LEVELS[plan[id]])) +
        note(c.hint) +
        stat("К оплате за год", b.categories[id]) +
        (b.wanted[id] > b.categories[id]
          ? note(
              "По плану " +
                money(b.wanted[id]) +
                ". Расход ограничен доступными средствами.",
            )
          : "") +
        "</div>",
    )
    .join("");
  const changes = {
    health: "Здоровье",
    joy: "Счастье",
    edu: "Знания",
    rep: "Репутация",
  };
  return (
    '<div id="expenses-panel"><div class="wealth-total"><small>' +
    account +
    " · прогноз на год</small><strong>" +
    money(b.expenses) +
    "</strong><p>Доход " +
    money(b.income) +
    " · после трат и погашения долга " +
    money(b.net - b.payment) +
    "</p></div>" +
    (editing
      ? select(
          "Уровень жизни",
          "style",
          Object.fromEntries(
            Object.entries(LIFESTYLES).map(([id, x]) => [id, x.name]),
          ),
          plan.style,
          locked,
        )
      : row("Уровень жизни", LIFESTYLES[plan.style].name)) +
    stat("Жильё и повседневные нужды", b.essential) +
    (b.partnerShare
      ? stat("Партнёр отдельно оплачивает", b.partnerShare)
      : "") +
    stat("Доплата за комфорт", b.comfort) +
    '<div class="spend-grid">' +
    categories +
    "</div>" +
    note(
      "При годовом расчёте сначала оплачиваются базовые нужды и семейный взнос. Если у героя есть долг, свободные дивиденды идут на погашение до покупок по плану.",
    ) +
    (editing
      ? btn("applyPlan", "", "check", "Сохранить план", "primary") +
        note(
          "План действует со следующего годового расчёта. Его можно изменить в кошельке в любое время.",
        )
      : age(s) < 18
        ? note(
            "Сейчас расходами распоряжаются родители. Собственный план появится в 18 лет.",
          )
        : s.adulthood?.pending
          ? note("Сначала выберите, как начать самостоятельную жизнь.")
          : "") +
    (s.adulthood && (s.adulthood.annual || s.adulthood.paid)
      ? head("Помощь родителей") +
        stat("Получено помощи", s.adulthood.paid) +
        (s.adulthood.annual
          ? note(
              "До " +
                s.adulthood.until +
                " г. включительно · " +
                money(s.adulthood.annual) +
                " в год, пока нет работы.",
            )
          : "")
      : "") +
    (report
      ? '<details class="budget-report"><summary>' +
        ((last.personal === false || last.parentTransfer !== undefined) &&
        age(s) >= 18
          ? "Итог родительского бюджета за "
          : "Отчёт за ") +
        last.year +
        " год</summary>" +
        stat("На счёте в начале", last.openingCash) +
        stat("Получено доходов", last.income) +
        (last.rentalIncome
          ? stat("В том числе аренда недвижимости", last.rentalIncome)
          : "") +
        stat("Потрачено на жизнь", last.expenses) +
        (last.propertyCosts
          ? stat("В том числе содержание других объектов", last.propertyCosts)
          : "") +
        Object.entries(CATEGORIES)
          .map(([k, c]) => stat("В том числе · " + c.name, last.categories[k]))
          .join("") +
        (last.premium ? stat("Страховой взнос", last.premium) : "") +
        (last.treatment ? stat("Внеплановое лечение", last.treatment) : "") +
        (last.payment ? stat("Возврат долга", last.payment) : "") +
        (last.borrowed ? stat("Покрыто новым долгом", last.borrowed) : "") +
        (last.sharedChange
          ? stat("Изменение вашей доли общего резерва", last.sharedChange)
          : "") +
        (last.sharedReturn
          ? stat("Возврат семейного резерва", last.sharedReturn)
          : "") +
        (last.recovered ? stat("Ликвидация бизнеса", last.recovered) : "") +
        (last.parentTransfer
          ? stat("Осталось у родителей", last.parentTransfer)
          : "") +
        stat("На счёте в конце", last.closingCash) +
        head("Изменения от образа жизни") +
        Object.entries(changes)
          .map(([id, n]) =>
            row(n, (last.effects[id] > 0 ? "+" : "") + last.effects[id]),
          )
          .join("") +
        "</details>"
      : "") +
    currencyField() +
    "</div>"
  );
}
const shelves = {
  home: ["Дом и техника", ["computer", "fridge", "camera"]],
  health: ["Движение и здоровье", ["bicycle", "checkup"]],
  learn: ["Образование", ["course", "tools"]],
  culture: ["Творчество и культура", ["concert", "museum", "music"]],
  travel: ["Путешествия", ["journey", "holiday"]],
  social: ["Друзья и город", ["community"]],
  prestige: ["Престиж", []],
};
for (const [id, item] of Object.entries(PURCHASES))
  if (item.group) shelves[item.group][1].push(id);
function gainsText(gains) {
  return Object.entries(gains)
    .filter(([, v]) => v > 0)
    .map(([k, v]) => STAT_NAMES[k] + " +" + v.toLocaleString("ru"))
    .join(" · ");
}
export function purchasePanel(s, { row, btn, esc }, selected = "all") {
  const base = baseIncome(s);
  const receipts = (s.purchases ?? [])
    .filter((p) => p.owner === s.active)
    .slice()
    .reverse();
  const searches = Object.entries(SEARCH_TYPES)
    .map(([kind, event]) => {
      const reason = searchReason(s, kind),
        pending = pendingSearch(s, kind);
      return (
        '<article class="catalog-card"><h4>' +
        event.name +
        "</h4>" +
        note(event.hint) +
        (reason
          ? note(reason)
          : btn(
              "shoppingSearch",
              kind,
              event.icon,
              pending ? "Вернуться к предложениям" : event.button,
            )) +
        "</article>"
      );
    })
    .join("");
  function card(id) {
    const item = PURCHASES[id],
      q = purchaseQuote(s, id, base),
      owned = item.object && s.belongings?.[id];
    const title = owned ? item.object : q.name;
    if (owned) {
      const uses = item.uses
        .map((_, index) => {
          const use = useQuote(s, id, index);
          return (
            btn("shoppingUse", id + "/" + index, "right", use.label) +
            note(gainsText(use.gains))
          );
        })
        .join("");
      const available = useQuote(s, id, 0);
      return (
        '<article class="catalog-card"><h4>' +
        title +
        "</h4><small>В хозяйстве с " +
        owned.acquired +
        " г.</small>" +
        (available.reason
          ? note(available.reason)
          : "<details><summary>Использовать</summary>" + uses + "</details>") +
        "</article>"
      );
    }
    return (
      '<article class="catalog-card"><h4>' +
      title +
      "</h4>" +
      note(gainsText(q.gains) || "Характеристики достигли предела") +
      (item.story
        ? note("Событие · " + esc(purchaseStoryTitle(item.story)))
        : "") +
      (item.uses
        ? "<small>После покупки · " +
          item.uses.map((use) => use[0].toLocaleLowerCase("ru")).join(" или ") +
          "</small>"
        : "") +
      (q.reason
        ? '<div class="catalog-unavailable"><b>' +
          money(q.cost) +
          "</b><small>" +
          (q.lockedTier ? "Престиж пока закрыт" : esc(moneyText(q.reason))) +
          "</small></div>"
        : btn("buyPurchase", id, "wallet", "Оплатить " + money(q.cost))) +
      "</article>"
    );
  }
  return (
    '<div class="shopping-catalog"><div class="shop-balance">' +
    row(
      age(s) < 18 ? "Личный бюджет с 18 лет" : "На личном счёте",
      age(s) < 18 ? "—" : money(s.cash),
    ) +
    "</div>" +
    '<label class="catalog-filter">Раздел каталога<select data-change="catalog-group"><option value="all">Все разделы · ' +
    (Object.keys(PURCHASES).length + Object.keys(SEARCH_TYPES).length) +
    "</option>" +
    Object.entries({
      major: ["Крупные решения", Object.keys(SEARCH_TYPES)],
      ...shelves,
    })
      .map(
        ([key, [name, ids]]) =>
          '<option value="' +
          key +
          '" ' +
          (selected === key ? "selected" : "") +
          ">" +
          name +
          " · " +
          ids.length +
          "</option>",
      )
      .join("") +
    "</select></label>" +
    (["all", "major"].includes(selected)
      ? head("Крупные решения") +
        '<div class="catalog-grid">' +
        searches +
        "</div>"
      : "") +
    Object.entries(shelves)
      .filter(([key]) => selected === "all" || selected === key)
      .map(
        ([key, [group, ids]]) =>
          head(group) +
          (key === "prestige"
            ? note(
                "Для владельцев компании с прибылью за два последних года и личным капиталом от " +
                  money(base * 8) +
                  ". Оплата с личного счёта.",
              )
            : "") +
          '<div class="catalog-grid">' +
          ids.map(card).join("") +
          "</div>",
      )
      .join("") +
    (receipts.length
      ? '<details class="budget-report"><summary>История трат · ' +
        receipts.length +
        "</summary>" +
        receipts
          .map((p) =>
            row(
              p.year +
                " · " +
                esc(p.label ?? PURCHASES[p.id]?.name ?? "Разовая трата"),
              money(p.cost),
            ),
          )
          .join("") +
        "</details>"
      : "") +
    "</div>"
  );
}
export function shoppingEvent(s, kind, search, selected, { row, btn, esc }) {
  const home = kind === "house",
    prefix = kind + "/" + search.id + "/";
  const offer = search.offers.find((o) => o.key === selected);
  if (offer) {
    const reserve = Math.round(offer.cost * 0.58);
    return (
      '<div class="shopping-confirm"><h3>' +
      esc(offer.name) +
      "</h3>" +
      note(esc(offer.detail)) +
      (home
        ? row(
            "Базовое содержание в год",
            money(Math.round(baseIncome(s) * offer.upkeep)),
          )
        : '<label class="select-field">Название компании<input id="shopping-firm-name" maxlength="48" required value="' +
          esc("Дом " + player(s).surname) +
          '"></label>' +
          row("Оборудование", money(offer.cost - reserve)) +
          row("Оборотные средства", money(reserve)) +
          row(
            "Подготовка основателя",
            Math.round(businessSkills(s, SECTORS[offer.key]) * 100) + " / 100",
          )) +
      row("На личном счёте", money(s.cash)) +
      row(home ? "Цена жилья" : "Стартовый капитал", money(offer.cost)) +
      (s.cash >= offer.cost
        ? row("Останется после оплаты", money(s.cash - offer.cost)) +
          btn(
            "shoppingConfirm",
            prefix + offer.key,
            home ? "key" : "shop",
            (home ? "Купить за " : "Открыть за ") + money(offer.cost),
            "primary",
          )
        : note("До покупки не хватает " + money(offer.cost - s.cash))) +
      btn("shoppingCompare", kind + "/" + search.id, "back", "К предложениям") +
      "</div>"
    );
  }
  return (
    '<div class="shop-balance">' +
    row("На личном счёте", money(s.cash)) +
    "</div>" +
    note(
      (search.city ? esc(search.city) + " · " : "") +
        "Предложения до конца " +
        search.until +
        " года. Просмотр бесплатный.",
    ) +
    '<div class="catalog-grid">' +
    search.offers
      .map(
        (o) =>
          '<article class="catalog-card"><h4>' +
          esc(o.name) +
          "</h4>" +
          note(esc(o.detail)) +
          row(home ? "Цена" : "Вложения", money(o.cost)) +
          (home
            ? row(
                "Содержание в год",
                money(Math.round(baseIncome(s) * o.upkeep)),
              )
            : row("Сфера", SECTORS[o.key].name)) +
          btn("shoppingPick", prefix + o.key, "right", "Подробнее") +
          "</article>",
      )
      .join("") +
    "</div>" +
    btn("shoppingConfirm", prefix + "cancel", "close", "Отказаться от поиска")
  );
}
export function adulthoodPanel(s, { row, btn }) {
  const terms = aidTerms(s, baseIncome(s));
  return (
    '<div class="event"><div class="event-label">18 лет · самостоятельная жизнь</div><h2>Как обустроиться?</h2><p>Теперь у вас свой счёт. Доходы родителей остаются у них. Можно сразу оплачивать отдельное жильё или попросить помощи на первые три года.</p>' +
    row("Личные деньги", money(s.cash)) +
    row("Накопления родителей", money(s.adulthood.funds)) +
    '<div class="choices">' +
    btn("independent", "own", "key", "Жить на свои средства", "primary") +
    (terms.reason
      ? note(terms.reason)
      : btn("independent", "help", "hands", "Попросить помощи") +
        note(
          "Шанс согласия " +
            Math.round(terms.chance * 100) +
            "% · " +
            money(terms.annual) +
            " в год. При отказе расходы на жильё останутся за вами. Трудоустройство прекращает выплаты.",
        )) +
    "</div></div>"
  );
}
export function careerSummary(s, { row, esc, btn }) {
  const job = currentJob(s),
    r = review(s);
  const talents =
    '<details class="budget-report"><summary>Таланты и навыки</summary>' +
    Object.entries(SKILLS)
      .map(([k, v]) =>
        row(v, "Талант " + aptitude(s, k) + " · навык " + skill(s, k)),
      )
      .join("") +
    note(
      "Талант задаётся при рождении. Практика и работа развивают навык, обучение повышает знания.",
    ) +
    "</details>";
  return (
    head(job ? "Трудовой договор" : "Профессиональный путь") +
    (educationName(s) ? row("Образовательный путь", educationName(s)) : "") +
    (job
      ? ""
      : note(
          s.company.level && age(s) >= 18
            ? "Герой развивает собственное дело. Финансовые результаты компании доступны в кошельке."
            : age(s) < 14
              ? "До первой работы таланты развиваются через учёбу и занятия."
              : "Предложения работы появляются в летописи. При найме учитываются образование, талант и практика.",
        )) +
    (job
      ? row("Работодатель", esc(job.employer)) +
        row(
          "Оклад за год",
          salaryMoney(gradeSalary(baseIncome(s), job), s.country),
        ) +
        row("Оценка работы", job.performance + " / 100") +
        row("Компания", hiringMarket(s, job).label) +
        '<details class="budget-report"><summary>Карьерная лестница · ' +
        (job.grade + 1) +
        " из " +
        careerLadder(job.profession).length +
        "</summary>" +
        careerLadder(job.profession)
          .map((name, i) =>
            row(
              i + 1 + ". " + esc(name) + (i === job.grade ? " · вы здесь" : ""),
              money(gradeSalary(baseIncome(s), { ...job, grade: i })) +
                " / год",
            ),
          )
          .join("") +
        (r
          ? note(
              "Для повышения нужны " +
                r.needed +
                " г. на должности и оценка " +
                r.score +
                ". Сейчас стаж " +
                r.years +
                " г." +
                (r.board
                  ? " Совет также оценивает знания (88), профильный навык (75), организацию (40) и стаж в компании (18 лет). Подходящему кандидату могут предложить возглавить компанию."
                  : ""),
            )
          : "") +
        "</details>"
      : "") +
    (s.company.level && age(s) >= 18
      ? row("Своё дело", esc(s.company.name)) +
        (!job
          ? note(
              "Чтобы получать вакансии и продолжать вести компанию, выберите вектор «Работа по найму».",
            )
          : "")
      : "") +
    talents +
    (s.lastWorkNews
      ? note(s.lastWorkNews.year + " · " + esc(s.lastWorkNews.text))
      : "")
  );
}
export function businessDecision(s, { btn, esc, row }) {
  const c = s.company,
    x = c.opportunity;
  if (!x) return "";
  const event = businessProposal(s);
  return (
    '<div class="event"><div class="event-label">' +
    esc(c.name) +
    " · " +
    x.year +
    "</div><h2>" +
    event.title +
    "</h2><p>" +
    event.detail +
    "</p>" +
    row("Руководитель", esc(event.leader)) +
    row("На счёте компании", money(c.funds)) +
    '<div class="choices">' +
    event.options
      .map(
        (o) =>
          '<div class="business-option">' +
          (o.cost <= c.funds
            ? btn("firmDecision", o.id, "branch", o.label, "choice")
            : "<strong>" + o.label + "</strong>") +
          note(o.effect) +
          (o.cost ? row("Стоимость", money(o.cost)) : "") +
          (o.stipend ? row("Стипендии в год", money(o.stipend)) : "") +
          (o.odds && o.odds < 100 ? row("Шанс успеха", o.odds + "%") : "") +
          (o.cost > c.funds
            ? note("Не хватает " + money(o.cost - c.funds))
            : "") +
          "</div>",
      )
      .join("") +
    "</div></div>"
  );
}

export function payoutPanel(s, percent, { row, btn, esc }) {
  const q = payoutQuote(s, baseIncome(s), percent);
  if (!q) return "";
  return (
    head("«" + esc(s.company.name) + "»") +
    row("Свободно для распределения", money(q.available)) +
    '<div class="asset-tabs" role="group" aria-label="Часть свободных средств">' +
    [25, 50, 100]
      .map(
        (n) =>
          '<button class="chip-button ' +
          (n === percent ? "active" : "") +
          '" data-do="payoutPercent" data-value="' +
          n +
          '" aria-pressed="' +
          (n === percent) +
          '">' +
          n +
          "%</button>",
      )
      .join("") +
    "</div>" +
    row("Со счёта компании", money(q.total)) +
    (s.company.share < 1
      ? row("Другим владельцам", money(q.total - q.owner))
      : "") +
    row("Ваша выплата", money(q.owner)) +
    row("В погашение личного долга", money(q.debtPaid)) +
    row("На личный счёт", money(q.cash)) +
    row("Останется на счёте компании", money(q.funds - q.total)) +
    (q.owner
      ? btn(
          "confirmPayout",
          percent + "/" + q.funds,
          "wallet",
          "Подтвердить выплату",
          "primary",
        )
      : note("При такой сумме выплата владельцу округляется до нуля."))
  );
}
export function businessBook(s, { row, esc, btn }) {
  const c = s.company;
  const q = payoutQuote(s, baseIncome(s));
  const transferred = (firm) =>
    (firm.transfers ?? [])
      .slice()
      .reverse()
      .map(
        (t) =>
          "<details><summary>" +
          t.year +
          " · " +
          esc(s.people[t.recipient]?.name ?? "Владелец") +
          " · " +
          money(t.owner) +
          "</summary>" +
          row("Всего распределено", money(t.total)) +
          row("Погашено долга", money(t.debtPaid)) +
          row("На личный счёт", money(t.cash)) +
          "</details>",
      )
      .join("");
  function details(firm) {
    const founder = s.people[firm.founder];
    return (
      head("«" + esc(firm.name) + "»") +
      row("Отрасль", SECTORS[firm.sector]?.name ?? "Предприятие") +
      (firm === s.company
        ? row(
            "Кто руководит",
            esc(player(s).name) + " · " + esc(leaderProfile(s).summary),
          )
        : "") +
      (firm.policy?.until >= s.year && !firm.closed
        ? row(
            "Действующее решение",
            {
              delegate: "Делегирование",
              audit: "Проверка платежей",
              sprint: "Работа по вечерам",
            }[firm.policy.kind] +
              " · до " +
              firm.policy.until +
              " г.",
          )
        : "") +
      (firm.concept ? row("Направление", esc(firm.concept)) : "") +
      (firm.hqCity
        ? row(
            "Главный офис",
            esc(firm.hqCity) + (firm.hq ? " · " + esc(firm.hq) : ""),
          )
        : "") +
      (firm.hq && firm.hq !== s.country
        ? note(
            "Вы управляете компанией из другой страны. Рабочие места и рынок сбыта остаются по адресу главного офиса.",
          )
        : "") +
      row("Основание", firm.opened ?? "Год не записан") +
      (founder
        ? row("Основатель", esc(founder.name + " " + founder.surname))
        : "") +
      (firm.capital != null
        ? row("Вложено при открытии", money(firm.capital))
        : "") +
      row("Состояние", esc(firm.status)) +
      (firm.jobs !== undefined
        ? row("Рабочие места в городе", firm.jobs)
        : "") +
      (firm.project && !firm.closed
        ? row(
            "Текущий проект",
            esc(firm.project.label) + " · до " + firm.project.until + " г.",
          )
        : "") +
      (firm.closed
        ? row("Год закрытия", firm.closed)
        : row("Масштаб", firmRank(s)) +
          row("Счёт предприятия", money(firm.funds)) +
          row("Доля семьи", Math.round(firm.share * 100) + "%") +
          row("Оценка доли", money(firm.value * firm.share))) +
      (firm.transfers?.length
        ? head("Дополнительные выплаты") + transferred(firm)
        : "") +
      (firm.history.length
        ? '<div class="firm-years">' +
          firm.history
            .slice()
            .reverse()
            .map(
              (x, i) =>
                "<details " +
                (i === 0 ? "open" : "") +
                "><summary>" +
                x.year +
                " · " +
                x.status +
                " · " +
                money(x.profit) +
                "</summary>" +
                (x.project ? row("Проект года", esc(x.project)) : "") +
                (x.jobs !== undefined
                  ? row("Местные рабочие места", x.jobs)
                  : "") +
                row("Выручка", money(x.revenue)) +
                row("Расходы", money(x.costs)) +
                row("Прибыль / убыток", money(x.profit)) +
                row("Распределено владельцам", money(x.payout)) +
                (x.ownerDividend !== undefined
                  ? row(
                      "Выплата · " +
                        esc(s.people[x.recipient]?.name ?? "владелец"),
                      money(x.ownerDividend),
                    )
                  : "") +
                (x.delays ? row("Задержки и переделки", money(x.delays)) : "") +
                (x.reinvested
                  ? row("Из прибыли в оборудование", money(x.reinvested))
                  : "") +
                (x.leader ? row("Влияние руководителя", esc(x.leader)) : "") +
                note(esc(x.reason)) +
                "</details>",
            )
            .join("") +
          "</div>"
        : note("Первый отчёт появится после года работы."))
    );
  }
  return (
    (c.level
      ? head("Выплаты владельцам") +
        note(
          "Ежегодно компания распределяет 22% положительной прибыли. Между расчётами можно вывести свободные деньги по долям владельцев. Процент собственности сохраняется.",
        ) +
        row("Резерв на постоянные расходы года", money(q.reserve)) +
        row("Можно получить на вашу долю", money(q.owner)) +
        (age(s) >= 18 && !s.dead && !s.adulthood?.pending && q.owner
          ? btn("payout", "", "wallet", "Вывести деньги", "primary")
          : note(
              !q.owner
                ? "Для выплаты нужны деньги сверх резерва на работу компании."
                : "Самостоятельные выплаты доступны совершеннолетнему владельцу.",
            )) +
        details(c)
      : note(
          "С 18 лет герой может вложить накопления в своё дело, когда в летописи появится подходящая возможность.",
        )) +
    (s.closedCompanies ?? [])
      .slice()
      .reverse()
      .map(
        (f) =>
          "<details><summary>Закрытая компания · " +
          esc(f.name) +
          "</summary>" +
          details(f) +
          "</details>",
      )
      .join("")
  );
}
export function launchFields(s, key, { row, esc, btn }, name) {
  const c = SECTORS[key],
    cost = openingCost(baseIncome(s), key),
    owner = player(s);
  const can =
    s.cash >= cost &&
    s.actionsLeft > 0 &&
    !s.adulthood?.pending &&
    !s.company.level;
  return (
    '<label class="select-field">Название компании<input id="firm-name" maxlength="48" required value="' +
    esc(name ?? "Дом " + owner.surname) +
    '"></label><label class="select-field">Отрасль<select id="firm-sector">' +
    Object.entries(SECTORS)
      .map(
        ([id, c]) =>
          '<option value="' +
          id +
          '" ' +
          (id === key ? "selected" : "") +
          ">" +
          c.name +
          "</option>",
      )
      .join("") +
    "</select></label>" +
    row("Личные средства", money(s.cash)) +
    row("Стартовый капитал", money(cost)) +
    row("Из него на оборудование", money(cost - Math.round(cost * 0.58))) +
    row("Оборотные средства", money(Math.round(cost * 0.58))) +
    row(
      "Подготовка основателя",
      Math.round(100 * businessSkills(s, c)) + " / 100",
    ) +
    note(
      "Можно совмещать своё дело с работой по найму. Должность, стаж и зарплата сохранятся. Предприятие оплачивает свои расходы и перечисляет владельцам долю прибыли.",
    ) +
    (can
      ? btn(
          "launch",
          key,
          "shop",
          "Вложить " + money(cost) + " и открыть",
          "primary",
        )
      : note(
          s.cash < cost
            ? "До открытия нужно накопить ещё " + money(cost - s.cash) + "."
            : "Для открытия нужно свободное действие и самостоятельный бюджет.",
        ))
  );
}
