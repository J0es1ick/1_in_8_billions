// homeValue is the total estate. Former homes keep their original address and book value.
export const occupiedValue = (s) =>
  Math.max(
    0,
    (s.homeValue ?? 0) - (s.awayHomes ?? []).reduce((v, h) => v + h.value, 0),
  );
export function rentalAccounts(s, year) {
  let rentalIncome = 0,
    propertyCosts = 0;
  for (const h of s.awayHomes ?? []) {
    propertyCosts += h.upkeep;
    if (h.lease && year >= h.lease.from && year <= h.lease.until)
      rentalIncome += h.rent;
  }
  return { rentalIncome, propertyCosts };
}
function rentalNotice(s, home, title, text, log) {
  log(s, title, home.name + " · " + home.city + ". " + text, "money");
  s.log[0].rentalHome = home.id;
}
export function keepHomeOnMove(s, log) {
  const value = occupiedValue(s);
  if (!value) return;
  const h = {
    id: (s.estateSerial ?? 0) + 1,
    value,
    name: s.homeDetails?.name ?? "Собственное жильё",
    city: s.city?.name ?? s.country,
    cityId: s.city?.id,
    area: s.city?.area,
    country: s.country,
    upkeep: Math.max(1, Math.round(value * 0.015)),
    rent: Math.max(2, Math.round(value * 0.065)),
    lease: null,
    nextOffer: s.year + 3,
    homeDetails: s.homeDetails ?? null,
  };
  s.estateSerial = h.id;
  (s.awayHomes ??= []).push(h);
  s.homeDetails = null;
  rentalNotice(
    s,
    h,
    "Что делать с прежним домом?",
    "Местные жильцы готовы заключить договор на три года. Можно принять их предложение, сохранить дом для себя или продать его.",
    log,
  );
}
export const canOccupy = (s, h) =>
  !h.lease &&
  s.housing !== "owned" &&
  s.country === h.country &&
  (h.cityId != null ? s.city?.id === h.cityId : s.city?.name === h.city) &&
  s.city?.area === h.area;
export function manageHome(s, id, choice, log) {
  const h = s.awayHomes?.find((home) => home.id === id);
  if (
    s.dead ||
    s.awaitingBirthStart ||
    s.adulthood?.pending ||
    s.year - s.people[s.active].born < 18 ||
    !h ||
    h.lease
  )
    return false;
  let title, text;
  if (choice === "lease") {
    h.lease = { from: s.year + 1, until: s.year + 3 };
    title = "Подписан договор аренды";
    text =
      "Арендная плата — " +
      h.rent +
      " $ в год. Первое поступление в " +
      h.lease.from +
      " году.";
  } else if (choice === "hold") {
    if (h.declined === s.year) return false;
    h.declined = s.year;
    h.nextOffer = s.year + 3;
    title = "Дом оставлен свободным";
    text =
      "Объект остаётся в собственности. Предложения жильцов можно пересмотреть в кошельке.";
  } else if (choice === "sell" || (choice === "occupy" && canOccupy(s, h))) {
    s.awayHomes = s.awayHomes.filter((home) => home.id !== id);
    if (choice === "sell") {
      s.homeValue -= h.value;
      s.cash += h.value;
      title = "Продана недвижимость";
      text = "На личный счёт поступило " + h.value + " $.";
    } else {
      s.housing = "owned";
      s.homeDetails = h.homeDetails;
      title = "Возвращение в свой дом";
      text = "Герой снова живёт здесь. Аренда другого жилья больше не нужна.";
    }
  } else return false;
  log(s, title, h.name + " · " + h.city + ". " + text, "money");
  return true;
}
export function rentalYear(s, log) {
  for (const h of s.awayHomes ?? []) {
    if (h.lease && s.year === h.lease.until) {
      h.lease = null;
      h.nextOffer = s.year + 3;
      rentalNotice(
        s,
        h,
        "Договор аренды закончился",
        "Последний платёж учтён. Жильцы предлагают продлить договор ещё на три года.",
        log,
      );
    } else if (!h.lease && s.year >= h.nextOffer) {
      h.nextOffer = s.year + 3;
      rentalNotice(
        s,
        h,
        "Нашлись жильцы",
        "Поступило новое предложение аренды. Условия доступны в разделе жилья.",
        log,
      );
    }
  }
}
