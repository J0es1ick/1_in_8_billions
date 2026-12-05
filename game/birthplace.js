import { countrySocial } from "../data/social.js";
import { citiesFor, drawCity } from "../data/cities.js";

const urbanShares = new Map();
function urbanShare(code, era) {
  const key = code + "/" + era;
  if (!urbanShares.has(key))
    urbanShares.set(
      key,
      countrySocial(code, era).urban ?? countrySocial(code, "present").urban,
    );
  return urbanShares.get(key);
}
// Independent of the life RNG so loading existing families never rerolls their future.
function placeRoll(key) {
  let h = 2166136261;
  for (const char of key) h = Math.imul(h ^ char.charCodeAt(0), 16777619);
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
}
export function locality(code, era, city, seed) {
  const share = urbanShare(code, era);
  if (!Number.isFinite(share))
    return city.population >= 10000 ? "urban" : "rural";
  return placeRoll(code + "|" + city.id + "|" + seed) < share / 100
    ? "urban"
    : "rural";
}
export function residence(code, era, city, seed) {
  if (!city) return null;
  const area = city.area ?? locality(code, era, city, seed);
  return {
    ...city,
    area,
    terrain:
      area === "rural" && city.terrain === "urban" ? "plains" : city.terrain,
  };
}
export function restoreBirthplace(s, p) {
  if (p.birthCity && p.birthArea) return;
  const code = p.birthplace ?? s.country,
    cities = citiesFor(code);
  const known = cities.find((c) => c.name === p.birthCity);
  const samePlace = s.city && s.country === code && s.city.name === p.birthCity;
  const bornHere =
    !p.birthCity && s.city && s.country === code && p.born === s.year;
  const city =
    known ??
    (bornHere
      ? s.city
      : drawCity(code, () => placeRoll("city|" + code + "|" + p.seed)));
  if (!city) return;
  p.birthCity ??= city.name;
  p.birthArea ??=
    (samePlace || bornHere ? s.city.area : null) ??
    locality(code, s.era, city, p.seed);
}
export const areaName = (area) =>
  area === "rural"
    ? "Сельская местность"
    : area === "urban"
      ? "Городская местность"
      : "Тип местности неизвестен";
export const cityLabel = (area) =>
  area === "rural" ? "Ближайший город" : "Город рождения";
