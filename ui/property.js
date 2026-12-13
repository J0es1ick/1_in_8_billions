import { canOccupy } from "../game/real-estate.js";
import { COUNTRIES } from "../data/countries.js";
import { standardOfLiving } from "./character.js";
import { businessBook } from "./management.js";
import { jobName, currentJob } from "../game/employment.js";
import {
  annualBudget,
  age,
  baseIncome,
  descendants,
  player,
  worth,
  worldLead,
} from "../game/simulation.js";
import { HOUSING } from "../game/people.js";
import { money, salaryMoney, currencyField, rateNote } from "./money.js";

const sections = {
  overview: "Обзор",
  income: "Доходы",
  expenses: "Траты",
  standing: "Уровень жизни",
  savings: "Накопления",
  housing: "Жильё",
  business: "Бизнес",
  debt: "Долги",
  legacy: "Наследство",
};
export function sharedProperty(s, { row, esc }) {
  const budget = annualBudget(s),
    shared = budget.shared,
    wallet = s.sharedWallet;
  if (!shared)
    return '<div id="finance-panel"><p class="field-note">Общий кошелёк появится, когда герой начнёт жить с партнёром. Сейчас герой ведёт личный бюджет.</p></div>';
  const partner = s.people[shared.partnerId],
    hero = player(s);
  const stat = (label, value) => row(label, money(value));
  const balance = shared.openingOwn + shared.openingPartner;
  const last = wallet?.last;
  return (
    '<div id="finance-panel"><div class="wealth-total"><small>Семейный резерв</small><strong>' +
    money(balance) +
    "</strong><p>" +
    esc(hero.name) +
    " и " +
    esc(partner.name) +
    "</p></div>" +
    stat("Ваша доля резерва", shared.openingOwn) +
    stat("Доля партнёра", shared.openingPartner) +
    '<h3 class="asset-title">Доход семьи за год</h3>' +
    stat(esc(hero.name) + " · личный доход", budget.income) +
    stat(esc(partner.name) + " · личный доход", shared.partnerIncome) +
    stat("Доход двоих", budget.income + shared.partnerIncome) +
    '<h3 class="asset-title">План на следующие 12 месяцев</h3>' +
    stat("Ваш взнос", shared.ownDeposit) +
    stat("Взнос партнёра", shared.partnerDeposit) +
    stat("Общие счета семьи", shared.bills) +
    stat("Ожидаемый остаток", shared.own + shared.partner) +
    (last
      ? '<details class="budget-report"><summary>Общий счёт за ' +
        last.year +
        " год</summary>" +
        stat("Остаток в начале", last.openingOwn + last.openingPartner) +
        stat("Взносы двоих", last.ownDeposit + last.partnerDeposit) +
        stat("Оплачено общих счетов", last.bills) +
        stat("Остаток в конце", last.own + last.partner) +
        "</details>"
      : "") +
    '<div class="rates">' +
    currencyField() +
    "<small>" +
    rateNote +
    "</small></div></div>"
  );
}
const countryLabel = (code) =>
  COUNTRIES.find((c) => c.code === code)?.name ?? code;
export function rentalPanel(s, h, { row, esc, btn }) {
  const id = h.id + "/";
  return (
    '<div class="shopping-confirm"><h3>' +
    esc(h.name) +
    "</h3><p>" +
    esc(h.city + " · " + countryLabel(h.country)) +
    "</p>" +
    row("Арендная плата за год", money(h.rent)) +
    row("Содержание за год", money(h.upkeep)) +
    (h.lease
      ? row("Договор", h.lease.from + "–" + h.lease.until) +
        row("Доход после содержания", money(h.rent - h.upkeep))
      : note(
          "Жильцы готовы заключить договор на три года. Первый платёж поступит при следующем годовом расчёте. Содержание оплачивается и при простое.",
        ) +
        btn(
          "rentalChoice",
          id + "lease",
          "key",
          "Сдать на три года",
          "primary",
        ) +
        (canOccupy(s, h)
          ? btn("rentalChoice", id + "occupy", "home", "Заселиться самому")
          : "") +
        (h.declined === s.year
          ? ""
          : btn("rentalChoice", id + "hold", "clock", "Оставить свободным")) +
        '<details class="budget-report"><summary>Продать объект</summary>' +
        note(
          "Право собственности перейдёт покупателю. Вся сумма поступит на личный счёт.",
        ) +
        btn(
          "rentalChoice",
          id + "sell",
          "wallet",
          "Продать за " + money(h.value),
        ) +
        "</details>") +
    "</div>"
  );
}
export function property(s, tab, { row, esc, btn, icon }) {
  if (!Object.hasOwn(sections, tab)) tab = "overview";
  const b = annualBudget(s),
    me = player(s),
    last = s.lastBudget,
    c = s.company,
    stake = c.value * c.share;
  const personal = age(s) >= 18;
  const transfers = [c, ...(s.closedCompanies ?? [])]
    .flatMap((firm) => firm.transfers ?? [])
    .filter((t) => t.year === s.year && t.recipient === s.active);
  const extraIncome = transfers.reduce((sum, t) => sum + t.owner, 0);
  const extraPayment = transfers.reduce((sum, t) => sum + t.debtPaid, 0);
  const base = baseIncome(s);
  const stat = (label, value) => row(label, money(value));
  const note = (text) => '<p class="field-note">' + text + "</p>";
  const salaryLabel = "Зарплата · " + esc(me.name);
  const card = (tab, ic, label, value) =>
    `<button class="asset-tile" data-do="assetTab" data-value="${tab}"><small>${icon(ic, 14)}${label}</small><b>${value}</b>${icon("right", 12)}</button>`;
  const title = (text) => '<h3 class="asset-title">' + text + "</h3>";
  const allocation = Math.round(
    Math.max(1, Math.min(base * 0.5, s.cash * 0.35)),
  );
  let body = "";
  if (tab === "overview")
    body = `<div class="wealth-total"><small>${personal ? "Личный капитал" : "Капитал семьи"}</small><strong>${money(worth(s))}</strong><p>${personal ? "Ваши деньги, вклады, доля семейного резерва, жильё и бизнес за вычетом долгов." : "Средства родительской семьи. Личный заработок ребёнка показан отдельно в разделе доходов."}</p></div><div class="asset-grid">${card("savings", "wallet", personal ? "На личном счёте" : "На семейном счёте", money(s.cash))}${card("savings", "coin", "Вклады и паи", money(s.savings + s.investment))}${card("housing", "home", personal ? "Моя недвижимость" : "Недвижимость семьи", money(s.homeValue))}${card("business", "shop", "Доля в бизнесе", money(stake))}${card("debt", "book", personal ? "Мои долги" : "Долги семьи", money(s.debt))}${b.pay || !personal || !c.level ? card("income", "brief", "Зарплата героя в год", money(b.pay)) : ""}${personal && (c.level || extraIncome) ? card("business", "coin", "Выплаты компании · " + s.year, money((last?.year === s.year && last.personal ? (last.dividend ?? 0) : 0) + extraIncome)) : ""}</div>`;
  if (tab === "income")
    body =
      title("Бюджет на следующие 12 месяцев") +
      `<div class="wealth-total compact-total"><small>${salaryLabel}</small><strong>${salaryMoney(b.pay, s.country)} <em>/ год</em></strong><p>${age(s) < 14 ? "У ребёнка пока нет своего заработка. Деньги на семейном счёте принадлежат домохозяйству." : s.career === "none" ? "У героя пока нет оплачиваемой работы." : esc(jobName(s)) + (currentJob(s) ? " · " + esc(currentJob(s).employer) : "") + " · с учётом текущей экономики."}</p></div>` +
      title(personal ? "Личные поступления" : "Кто приносит деньги") +
      stat(salaryLabel, b.pay) +
      (personal ? [] : b.adults)
        .map((a) =>
          stat(
            esc(a.name) +
              " · " +
              esc(a.relation) +
              " · " +
              esc(a.occupation) +
              (a.pension ? " · пенсия" : ""),
            a.income,
          ),
        )
        .join("") +
      stat("Помощь близких", b.support) +
      (b.propertyCosts
        ? stat("Арендная плата от жильцов за год", b.rentalIncome) +
          stat("Содержание других объектов", b.propertyCosts)
        : "") +
      stat("Дивиденды по последней выплате", b.dividend) +
      stat(personal ? "Мой доход за год" : "Доход семьи за год", b.income) +
      title("После повседневных расходов") +
      (b.partnerShare
        ? stat("Часть общих расходов оплачивает партнёр", b.partnerShare)
        : "") +
      stat("Расходы на жизнь за год", b.expenses) +
      (b.sharedChange
        ? stat("Изменение вашей части семейных накоплений", b.sharedChange)
        : "") +
      (b.payment ? stat("Плановое погашение долга", b.payment) : "") +
      stat(
        personal
          ? "Годовой баланс личного бюджета"
          : "Изменение родительского счёта за год",
        b.net - b.payment,
      ) +
      note(
        "Годовые дивиденды зависят от прибыли. Дополнительные выплаты из компании, страховка и разовые покупки в прогноз не входят.",
      );
  if (tab === "standing") body = standardOfLiving(s, { row, esc });
  if (tab === "savings")
    body =
      title("Доступные деньги") +
      stat(personal ? "Личный счёт" : "Семейный счёт", s.cash) +
      note(
        age(s) < 16
          ? "Взрослые ведут общий счёт. Герой сможет управлять вложениями с 16 лет."
          : personal
            ? "Отсюда вы оплачиваете свою часть расходов, покупки и вложения."
            : "На счёте находятся средства семьи, включая заработок героя.",
      ) +
      title("Вклады и инвестиции") +
      stat("Банковский вклад · 1,8% в год", s.savings) +
      stat("Стоимость паёв", s.investment) +
      note(
        "Стоимость паёв меняется вместе с экономикой. На одну покупку можно направить " +
          money(allocation) +
          ".",
      ) +
      title("Страховой полис") +
      row("Покрытие лечения", s.insured ? "85%" : "Полиса нет") +
      stat("Годовая стоимость полиса", Math.round(base * 0.025)) +
      note("Изменить страхование можно при планировании расходов года.");
  if (tab === "housing")
    body =
      title(personal ? "Моё жильё" : "Где живёт семья") +
      row("Условия проживания", HOUSING[s.housing]) +
      (s.housing === "owned" && s.homeDetails
        ? row("Объект", esc(s.homeDetails.name))
        : "") +
      stat("Стоимость жилья в собственности", s.homeValue) +
      note(
        {
          family:
            "Герой живёт у родных. Их жильё не записано на героя и не входит в оценку его семейного имущества.",
          rent: "Семья снимает жильё, аренда входит в годовые расходы.",
          owned:
            "Дом входит в чистый капитал. Его можно продать или передать наследнику.",
          street:
            "Постоянного адреса пока нет. В летописи могут появиться предложения жилья.",
        }[s.housing],
      ) +
      (s.awayHomes?.length
        ? title("Жильё по другим адресам") +
          s.awayHomes
            .map(
              (h) =>
                '<article class="catalog-card"><h4>' +
                esc(h.name) +
                "</h4>" +
                note(esc(h.city + " · " + countryLabel(h.country))) +
                stat("Стоимость", h.value) +
                row(
                  "Состояние",
                  h.lease
                    ? "Сдано до конца " + h.lease.until + " г."
                    : "Свободно",
                ) +
                btn("rentalHome", h.id, "home", "Управлять жильём") +
                "</article>",
            )
            .join("")
        : "") +
      note("Возможности для переезда появляются в летописи.");
  if (tab === "business")
    body =
      businessBook(s, { row, esc, btn }) +
      title("Состояния игрового мира") +
      stat("Капитал мирового лидера", worldLead(s));
  if (tab === "debt") {
    const hasReport = last?.openingDebt !== undefined;
    const parental = last?.personal === false && personal;
    body =
      stat(personal ? "Личный долг сейчас" : "Долг семьи сейчас", s.debt) +
      (hasReport
        ? title(
            (parental
              ? "Расчёт родительской семьи за "
              : "Движение долга за ") +
              last.year +
              " год",
          ) +
          stat("Долг в начале года", last.openingDebt) +
          stat("Начислены проценты", last.interest) +
          stat("Новые займы", last.borrowed) +
          stat("Погашено за год", 0 - last.payment) +
          (last.parentDebt
            ? stat("Обязательства, оставшиеся у родителей", -last.parentDebt)
            : "") +
          stat("Долг в конце года", last.closingDebt) +
          (s.debt !== last.closingDebt
            ? stat(
                "Изменение после годового расчёта",
                s.debt - last.closingDebt,
              )
            : "")
        : note("Первый годовой расчёт появится, когда пройдёт игровой год.")) +
      (extraPayment
        ? stat("Из дополнительных выплат компании после расчёта", extraPayment)
        : "") +
      (hasReport && (last.dividend || (c.level && last.personal))
        ? title("Куда пошли дивиденды") +
          stat("Получено от компании за " + last.year + " год", last.dividend) +
          (last.dividendPayment !== undefined
            ? stat(
                "На базовые расходы и семейный взнос",
                last.dividendForBills,
              ) +
              stat("В погашение долга", last.dividendPayment) +
              stat(
                "Осталось для других целей",
                last.dividend - last.dividendForBills - last.dividendPayment,
              )
            : note(
                "В этом сохранённом отчёте записана общая сумма погашения. Разбивка по дивидендам появится после следующего годового расчёта.",
              ))
        : "") +
      note(
        personal
          ? "Раз в год на долг начисляется 2,5%. После базовых расходов и семейного взноса свободные дивиденды идут на долг. Из остальных денег после покупок на погашение идёт ещё 32%, пока долг не закрыт. Нехватка денег на обязательные расходы увеличивает долг."
          : "Обязательства относятся к бюджету родителей. В 18 лет у героя появится собственный счёт.",
      ) +
      (c.level
        ? note(
            "Стоимость доли в компании входит в капитал. Для выплаты долга используются деньги, которые компания перечислила владельцу.",
          )
        : "");
  }

  if (tab === "legacy") {
    const heirs = descendants(s);
    body =
      title("Что перейдёт следующему поколению") +
      stat("Чистая стоимость наследства", worth(s)) +
      note(
        "Наследник продолжит распоряжаться счётом, вкладами, инвестициями, домом и долей в компании. Долги и история семейных решений тоже перейдут к нему.",
      ) +
      title("Наследники") +
      (heirs.length
        ? heirs
            .map((h) =>
              row(
                esc(h.name + " " + h.surname),
                s.will === h.id ? "По завещанию" : "Потомок",
              ),
            )
            .join("")
        : note("У героя пока нет живых потомков.")) +
      btn("heirPlan", "", "tree", "Дети и наследник");
  }
  return `<div id="finance-panel"><nav class="asset-tabs" aria-label="Разделы имущества">${Object.entries(
    sections,
  )
    .map(([id, label]) =>
      id === "expenses"
        ? `<button class="chip-button" data-do="expenses" aria-label="Траты и образ жизни">${icon("shop", 15)}Траты</button>`
        : `<button class="chip-button ${id === tab ? "active" : ""}" data-do="assetTab" data-value="${id}" aria-pressed="${id === tab}">${label}</button>`,
    )
    .join(
      "",
    )}</nav><div class="asset-content">${body}</div><div class="rates">${currencyField()}<small>${rateNote}</small></div></div>`;
}
