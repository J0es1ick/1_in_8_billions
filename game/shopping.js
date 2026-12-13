import { openingCost, SECTORS, startFirm } from "./business.js";
import { canEditSpending, stopAid } from "./living.js";
import { placeKind, rentFactor } from "./relocation.js";

export const SEARCH_TYPES = {
  house: {
    name: "Купить дом",
    title: "Поиск жилья",
    button: "Посмотреть жильё",
    icon: "home",
    hint: "Сравните местные предложения по цене и расходам на содержание.",
  },
  venture: {
    name: "Открыть своё дело",
    title: "Поиск бизнес-идеи",
    button: "Посмотреть идеи",
    icon: "shop",
    hint: "Выберите занятие, оцените стартовый капитал и назовите компанию.",
  },
};
const locationKey = (s) =>
  [s.country, s.city?.id ?? s.city?.name, s.city?.area].join("/");
export function searchReason(s, kind) {
  if (!Object.hasOwn(SEARCH_TYPES, kind)) return "Неизвестный поиск";
  if (!canEditSpending(s))
    return "Доступно с самостоятельным бюджетом в 18 лет";
  if (kind === "house" && s.housing === "owned")
    return "У вас уже есть своё жильё";
  if (kind === "venture" && s.company.level) return "Вы уже владеете компанией";
  return "";
}
export function pendingSearch(s, kind) {
  const search = s.purchaseSearches?.[kind];
  return search &&
    !searchReason(s, kind) &&
    search.owner === s.active &&
    search.location === locationKey(s) &&
    s.year <= search.until
    ? search
    : null;
}
function listings(s, base) {
  const place = placeKind(s.city),
    rural = place === "rural",
    metro = place === "metro";
  const prices =
    base *
    rentFactor(s.city) *
    (s.market === "slump" ? 0.93 : s.market === "boom" ? 1.08 : 1);
  const homes = [
    [
      rural ? "Домик у просёлка" : "Небольшая квартира",
      "Компактное жильё с недорогим обслуживанием.",
      1.65,
      0.13,
    ],
    [
      rural
        ? "Дом с садом"
        : metro
          ? "Квартира в жилом квартале"
          : "Отдельный дом",
      "Больше места для семьи, отдельная спальня и общая кухня.",
      3,
      0.22,
    ],
    [
      rural
        ? "Усадьба с двором"
        : metro
          ? "Просторная квартира в центре"
          : "Дом с просторным двором",
      "Достаточно места для гостей и своих занятий. Содержание обходится дороже.",
      4.7,
      0.34,
    ],
  ];
  return homes.map(([name, detail, rate, upkeep], i) => ({
    key: "home" + i,
    name,
    detail,
    cost: Math.max(1, Math.round(prices * rate)),
    upkeep,
  }));
}
function ideas(s, base) {
  const rural = placeKind(s.city) === "rural";
  const names = {
    service: [
      rural ? "Ремонт сельской техники" : "Ремонт домашних приборов",
      "Заказы местных жителей. Для старта достаточно небольшой мастерской.",
    ],
    store: [
      rural ? "Лавка для посёлка" : "Магазин у дома",
      "Деньги нужны на товар и оборотный запас. Выручка зависит от спроса.",
    ],
    studio: [
      s.year < 1985 ? "Мастерская вывесок" : "Студия оформления",
      "Оформление заказов для местных предприятий. Важны творческий опыт и репутация.",
    ],
    engineering: [
      s.era === "future" ? "Бюро бытовой робототехники" : "Бюро проектирования",
      "Заказы сложнее и оборудование дороже. Помогут техническая подготовка и опыт.",
    ],
  };
  return Object.keys(SECTORS).map((key) => ({
    key,
    name: names[key][0],
    detail: names[key][1],
    cost: openingCost(base, key),
  }));
}
export function startSearch(s, kind, base, log) {
  if (searchReason(s, kind)) return null;
  const old = pendingSearch(s, kind);
  if (old) return old;
  const search = {
    id: (s.shoppingSerial ?? 0) + 1,
    owner: s.active,
    location: locationKey(s),
    year: s.year,
    until: s.year + 1,
    city: s.city?.name ?? "",
    base,
    offers: kind === "house" ? listings(s, base) : ideas(s, base),
  };
  s.shoppingSerial = search.id;
  (s.purchaseSearches ??= {})[kind] = search;
  log(
    s,
    SEARCH_TYPES[kind].title,
    (kind === "house"
      ? "Подобраны варианты жилья"
      : "Найдены идеи для своего дела") +
      (search.city ? " · " + search.city : "") +
      ". Предложения действуют до конца " +
      search.until +
      " года.",
    "life",
  );
  s.log[0].shopping = { kind, id: search.id };
  return search;
}
export function buyHome(s, price, details = null) {
  if (
    s.housing === "owned" ||
    !Number.isFinite(price) ||
    price <= 0 ||
    s.cash < price
  )
    return false;
  s.cash -= price;
  s.homeValue = (s.homeValue ?? 0) + price;
  s.homeDetails = details;
  s.housing = "owned";
  return true;
}
export function resolveSearch(s, kind, id, key, name, log) {
  const search = pendingSearch(s, kind);
  if (!search || search.id !== id) return false;
  if (key === "cancel") {
    delete s.purchaseSearches[kind];
    log(
      s,
      SEARCH_TYPES[kind].title,
      "Герой решил отложить планы. Деньги остались на личном счёте.",
      "choice",
    );
    return true;
  }
  const offer = search.offers.find((o) => o.key === key);
  if (!offer || s.cash < offer.cost) return false;
  let label;
  if (kind === "house") {
    if (!buyHome(s, offer.cost, { name: offer.name, upkeep: offer.upkeep }))
      return false;
    label = offer.name;
    log(
      s,
      "Куплено жильё",
      label +
        (search.city ? " · " + search.city : "") +
        ". Уплачено " +
        offer.cost +
        " $. Семья переехала в собственное жильё.",
      "money",
      "moving",
    );
  } else {
    if (!startFirm(s, search.base, { sector: key, name })) return false;
    s.company.concept = offer.name;
    stopAid(s, log);
    label = "Открытие «" + s.company.name + "»";
    log(
      s,
      "Открыто своё дело",
      label +
        ". " +
        offer.name +
        ". Вложено " +
        offer.cost +
        " $ личных средств. Первые результаты появятся в годовом отчёте компании.",
      "career",
      "work",
    );
  }
  (s.purchases ??= []).push({
    id: kind,
    label,
    owner: s.active,
    year: s.year,
    cost: offer.cost,
  });
  delete s.purchaseSearches[kind];
  return true;
}
