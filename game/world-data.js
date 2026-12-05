import { COUNTRIES, SNAPSHOT_YEAR } from "../data/countries.js";

const indicators = {
  population: "SP.POP.TOTL",
  birthRate: "SP.DYN.CBRT.IN",
  lifeExpectancy: "SP.DYN.LE00.IN",
  income: "NY.GNP.PCAP.CD",
  growth: "NY.GDP.MKTP.KD.ZG",
};
const codes = new Set(COUNTRIES.map((c) => c.code));

// Population and birth rate must refer to the same year for a country's birth weight.
export async function fetchSnapshot(
  fetcher = fetch,
  through = new Date().getFullYear() - 1,
) {
  const from = Math.max(SNAPSHOT_YEAR, through - 4);
  const signal = AbortSignal.timeout(25000);
  const series = await Promise.all(
    Object.entries(indicators).map(async ([field, id]) => {
      const url = new URL(
        "https://api.worldbank.org/v2/country/all/indicator/" + id,
      );
      url.search = new URLSearchParams({
        date: from + ":" + through,
        format: "json",
        per_page: "20000",
        source: "2",
      });
      const response = await fetcher(url, { signal, credentials: "omit" });
      if (!response.ok) throw Error("source");
      const [meta, rows] = await response.json();
      if (!Array.isArray(rows) || Number(meta.pages) !== 1)
        throw Error("series");
      const result = new Map();
      for (const row of rows) {
        if (codes.has(row.countryiso3code) && Number.isFinite(row.value))
          result.set(row.countryiso3code + "/" + row.date, row.value);
      }
      return [field, result];
    }),
  );
  const tables = Object.fromEntries(series);
  let year = through;
  for (; year >= from; year--) {
    const complete = COUNTRIES.filter(
      (c) =>
        tables.population.has(c.code + "/" + year) &&
        tables.birthRate.has(c.code + "/" + year),
    );
    if (complete.length >= COUNTRIES.length * 0.95) break;
  }
  if (year < from) throw Error("coverage");
  const countries = {};
  for (const c of COUNTRIES) {
    const record = { years: { ...c.years }, estimated: [...c.estimated] };
    const k = c.code + "/" + year;
    for (const field of Object.keys(indicators)) {
      const pair = field === "population" || field === "birthRate";
      const validBirths = tables.population.has(k) && tables.birthRate.has(k);
      let observed = year;
      let value;
      if (!pair || validBirths) {
        for (; observed >= (pair ? year : from); observed--) {
          value = tables[field].get(c.code + "/" + observed);
          if (value !== undefined) break;
        }
      }
      if (
        value === undefined ||
        ((field === "income" ||
          field === "population" ||
          field === "lifeExpectancy") &&
          value <= 0)
      ) {
        record[field] = c[field];
        continue;
      }
      record[field] = value;
      record.years[field] = observed;
      record.estimated = record.estimated.filter((x) => x !== field);
    }
    record.births = Math.round((record.population * record.birthRate) / 1000);
    countries[c.code] = record;
  }
  return { year, countries };
}
