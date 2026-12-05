import { COUNTRIES } from "../data/countries.js";
import { countryGini } from "../data/income-distribution.js";
import { countryWealth } from "../data/wealth.js";
import {
  age,
  annualBudget,
  baseIncome,
  countryOf,
  player,
  statistics,
  worth,
} from "./simulation.js";

function household(s, budget) {
  const me = player(s),
    ids = new Set([me.id, ...budget.adults.map((p) => p.id)]);
  const carers = new Set([me.id, ...budget.adults.map((p) => p.id)]);
  for (const p of Object.values(s.people)) {
    if (
      p.died === null &&
      age(s, p) < 18 &&
      p.parents.some((id) => carers.has(id))
    )
      ids.add(p.id);
  }
  const adults = [...ids].filter((id) => age(s, s.people[id]) >= 18).length;
  return { people: ids.size, adults };
}
// Standard normal CDF and its inverse for the lognormal income/wealth models.
function cdf(x) {
  const t = 1 / (1 + 0.2316419 * Math.abs(x));
  const tail =
    0.3989422804 *
    Math.exp(-0.5 * x * x) *
    t *
    (0.31938153 +
      t *
        (-0.356563782 +
          t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
  return x >= 0 ? 1 - tail : tail;
}
function inverseCDF(p) {
  let lo = -8,
    hi = 8;
  for (let i = 0; i < 36; i++) {
    const mid = (lo + hi) / 2;
    if (cdf(mid) < p) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}
const median = (values) => {
  const a = [...values].sort((x, y) => x - y),
    m = Math.floor(a.length / 2);
  return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2;
};
const regionalRatios = new Map();
function typicalRatios(region) {
  if (regionalRatios.has(region)) return regionalRatios.get(region);
  const sample = COUNTRIES.map((c) => ({
    region: c.region,
    income: c.income,
    ref: countryWealth(c.code),
  })).filter((c) => c.ref && c.income > 0);
  const peers = sample.filter((c) => c.region === region),
    used = peers.length ? peers : sample;
  const ratios = {
    mean: median(used.map((c) => c.ref.mean / c.income)),
    median: median(used.map((c) => c.ref.median / c.income)),
    source: peers.length ? "region" : "world",
  };
  regionalRatios.set(region, ratios);
  return ratios;
}
function wealthReference(country, base) {
  const ref = countryWealth(country.code);
  if (ref) return { ...ref, source: "country", scale: base / country.income };
  const ratios = typicalRatios(country.region);
  return {
    mean: ratios.mean,
    median: ratios.median,
    year: 2022,
    scale: base,
    source: ratios.source,
    shares: null,
  };
}
export function wealthPosition(perAdult, ref) {
  const value = perAdult / ref.scale,
    sigma = Math.sqrt(2 * Math.log(Math.max(1.001, ref.mean / ref.median)));
  const modeled = (x) =>
    x <= 0 ? 0 : cdf(Math.log(x / ref.median) / sigma) * 100;
  const anchors = [{ value: ref.median, rank: 50 }];
  if (ref.shares) {
    let cumulative = 0;
    const total = ref.shares.reduce((a, b) => a + b, 0);
    for (const [i, amount] of [1e4, 1e5, 1e6].entries()) {
      cumulative += ref.shares[i];
      const rank = (cumulative * 100) / total;
      if (amount === ref.median) continue;
      anchors.push({
        value: amount,
        rank: amount < ref.median ? Math.min(rank, 50) : Math.max(rank, 50),
      });
    }
  }
  anchors.sort((a, b) => a.value - b.value);
  if (value <= 0) return { rank: null, upper: anchors[0].rank };
  const lo = anchors.findLast((a) => a.value <= value),
    hi = anchors.find((a) => a.value > value);
  let rank;
  if (!lo)
    rank = (hi.rank * modeled(value)) / Math.max(0.000001, modeled(hi.value));
  else if (!hi) {
    const tail = 100 - modeled(lo.value);
    rank =
      tail > 0.000001
        ? 100 - ((100 - lo.rank) * (100 - modeled(value))) / tail
        : lo.rank;
  } else
    rank =
      lo.rank +
      ((hi.rank - lo.rank) * Math.log(value / lo.value)) /
        Math.log(hi.value / lo.value);
  return { rank: Math.min(100, Math.max(0, rank)), upper: null };
}
export function householdProfile(s) {
  const budget = annualBudget(s),
    size = age(s) >= 18 ? { people: 1, adults: 1 } : household(s, budget),
    country = countryOf(s),
    base = baseIncome(s);
  const personal = budget.income / size.people,
    ratio = personal / base,
    assets = worth(s),
    perAdult = assets / Math.max(1, size.adults);
  const gini = countryGini(country.code, s.era, s.year);
  let incomeRank = null;
  if (gini) {
    const sigma = Math.SQRT2 * inverseCDF((1 + gini.gini / 100) / 2);
    incomeRank =
      ratio <= 0
        ? 0
        : 100 * cdf((Math.log(ratio) + (sigma * sigma) / 2) / sigma);
  }
  const ref = wealthReference(country, base);
  return {
    budget,
    size,
    country,
    base,
    baseYear: statistics(s).years?.income,
    personal,
    ratio,
    incomeRank,
    gini,
    assets,
    perAdult,
    ref,
    position: size.adults
      ? wealthPosition(perAdult, ref)
      : { rank: null, upper: null },
  };
}
