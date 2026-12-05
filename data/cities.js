import { CITY_ROWS } from "./city-rows.js";

const groups = new Map();

// Population is a relative weight among gazetteer entries in the same economy.
export function citiesFor(code) {
  if (!groups.has(code)) {
    const rows = CITY_ROWS[code] ?? [];
    groups.set(
      code,
      rows.map(([id, name, population, lat, lon, terrain]) => ({
        id,
        name,
        population,
        lat,
        lon,
        terrain,
      })),
    );
  }
  return groups.get(code);
}

export function drawCity(code, rng = Math.random) {
  const cities = citiesFor(code);
  if (!cities.length) return null;
  let draw = rng() * cities.reduce((sum, city) => sum + city.population, 0);
  for (const city of cities) {
    draw -= city.population;
    if (draw < 0) return city;
  }
  return cities[cities.length - 1];
}
