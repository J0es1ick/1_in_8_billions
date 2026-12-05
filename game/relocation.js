import { citiesFor } from "../data/cities.js";
import { residence } from "./birthplace.js";
export const PLACES = {
  town: "Город",
  metro: "Мегаполис",
  rural: "Сельские окрестности",
};
export const placeKind = (city) =>
  city?.area === "rural"
    ? "rural"
    : city?.population >= 1000000
      ? "metro"
      : "town";
export const rentFactor = (city) =>
  ({ rural: 0.78, town: 1, metro: 1.28 })[placeKind(city)];
export function destinations(code, type) {
  return citiesFor(code).filter(
    (c) =>
      type === "rural" ||
      (type === "metro" ? c.population >= 1000000 : c.population < 1000000),
  );
}
export function moveQuote(s, base, target) {
  if (!target || !Object.hasOwn(PLACES, target.type)) return null;
  const city = destinations(target.country, target.type).find(
    (c) => c.id === target.cityId,
  );
  if (!city) return null;
  const abroad = target.country !== s.country,
    area = target.type === "rural" ? "rural" : "urban";
  const destination = residence(target.country, s.era, { ...city, area }, 0);
  const same = !abroad && city.id === s.city?.id && area === s.city?.area;
  const cost = Math.round(
    base * (abroad ? 0.5 : target.type === "metro" ? 0.21 : 0.12),
  );
  return {
    city: destination,
    abroad,
    same,
    cost,
    canPay: s.cash + s.homeValue >= cost,
  };
}
