import test from "node:test";
import assert from "node:assert/strict";
import {
  startLife,
  automaticChoice,
  nextYear,
  finishPurchaseSearch,
  takeAction,
  prepareLife,
} from "../game/lifeline.js";
import {
  age,
  addLog,
  annualBudget,
  baseIncome,
  player,
  advance,
  worth,
  salary,
} from "../game/simulation.js";
import { startSearch, pendingSearch } from "../game/shopping.js";
import { buyPurchase, usePurchase, purchaseQuote } from "../game/living.js";
import {
  manageHome,
  rentalAccounts,
  occupiedValue,
} from "../game/real-estate.js";
import {
  definition,
  vacancy,
  startJob,
  gradeSalary,
  tryProfession,
  practice,
  hiringMarket,
} from "../game/employment.js";
import { destinations, moveQuote } from "../game/relocation.js";
import { CURRENCIES } from "../data/currencies.js";

function adult() {
  const s = startLife({ country: "RUS", seed: 158, stamp: 45, gentle: true });
  while (age(s) < 21) {
    automaticChoice(s);
    nextYear(s);
  }
  automaticChoice(s);
  s.directions = [];
  s.cash = baseIncome(s) * 30;
  return s;
}
test("house and business searches preserve quotes, cost nothing to browse, and settle once", () => {
  const s = adult();
  s.actionsLeft = 0;
  const initial = s.cash,
    yearEvent = structuredClone(s.yearEvent);
  let search = startSearch(s, "house", baseIncome(s), addLog);
  assert.equal(s.cash, initial);
  assert.equal(startSearch(s, "house", baseIncome(s), addLog), search);
  assert.deepEqual(
    pendingSearch(JSON.parse(JSON.stringify(s)), "house"),
    search,
  );
  const h = search.offers[0];
  s.cash = h.cost - 1;
  assert.equal(finishPurchaseSearch(s, "house", search.id, h.key), false);
  s.cash = initial;
  assert.ok(finishPurchaseSearch(s, "house", search.id, h.key));
  assert.equal(s.cash, initial - h.cost);
  assert.equal(s.homeValue, h.cost);
  assert.equal(finishPurchaseSearch(s, "house", search.id, h.key), false);
  search = startSearch(s, "venture", baseIncome(s), addLog);
  assert.ok(finishPurchaseSearch(s, "venture", search.id, "cancel"));
  assert.equal(s.company.level, 0);
  const again = startSearch(s, "venture", baseIncome(s), addLog);
  assert.equal(
    finishPurchaseSearch(s, "venture", search.id, "service", "Тест"),
    false,
  );
  assert.ok(
    finishPurchaseSearch(s, "venture", again.id, "service", "Мастерская"),
  );
  assert.equal(s.actionsLeft, 0);
  assert.equal(s.company.name, "Мастерская");
  assert.equal(s.cash, initial - h.cost - s.company.capital);
  assert.deepEqual(s.yearEvent, yearEvent);
  assert.deepEqual(
    s.purchases.slice(-2).map((p) => p.id),
    ["house", "venture"],
  );
});
test("durable purchases persist, have yearly uses and respect eras and personal funds", () => {
  const s = adult(),
    base = baseIncome(s);
  s.edu = 40;
  s.health = 45;
  s.joy = 45;
  const q = purchaseQuote(s, "fridge", base),
    cash = s.cash;
  assert.ok(buyPurchase(s, "fridge", base, addLog));
  assert.equal(s.cash, cash - q.cost);
  const after = s.cash;
  assert.ok(usePurchase(s, "fridge", 0, addLog));
  assert.ok(s.health > 45);
  assert.equal(usePurchase(s, "fridge", 1, addLog), false);
  s.year++;
  assert.ok(usePurchase(s, "fridge", 1, addLog));
  assert.equal(s.cash, after);
  assert.equal(buyPurchase(s, "fridge", base, addLog), false);
  s.year = 1970;
  s.people[s.active].born = 1940;
  assert.match(purchaseQuote(s, "computer", base).reason, /1981/);
});
test("foreign properties and the firm survive moving, rent reaches the budget once per year", () => {
  const s = adult(),
    base = baseIncome(s);
  const h = startSearch(s, "house", base, addLog);
  finishPurchaseSearch(s, "house", h.id, h.offers[0].key);
  const b = startSearch(s, "venture", base, addLog);
  finishPurchaseSearch(s, "venture", b.id, "store", "Лавка");
  const firm = s.company,
    home = s.homeValue,
    origin = s.city.name;
  const dest = {
    country: "USA",
    type: "metro",
    cityId: destinations("USA", "metro")[0].id,
  };
  const price = moveQuote(s, base, dest).cost,
    money = s.cash,
    capital = worth(s);
  s.cash = 0;
  assert.equal(moveQuote(s, base, dest).canPay, false);
  s.cash = money;
  s.actionsLeft = 2;
  s.used = [];
  assert.ok(takeAction(s, "move", dest));
  assert.equal(s.cash, money - price);
  assert.equal(worth(s), capital - price);
  assert.equal(s.homeValue, home);
  assert.equal(occupiedValue(s), 0);
  assert.equal(s.company, firm);
  assert.equal(s.company.hq, "RUS");
  assert.equal(s.awayHomes[0].city, origin);
  assert.equal(s.housing, "rent");
  assert.match(s.log.find((e) => e.rentalHome)?.title, /дом/);
  const rental = s.awayHomes[0];
  assert.ok(manageHome(s, rental.id, "lease", addLog));
  assert.equal(manageHome(s, rental.id, "lease", addLog), false);
  for (let i = 0; i < 3; i++) {
    assert.equal(annualBudget(s).rentalIncome, rental.rent);
    advance(s, 1, false);
    assert.equal(s.lastBudget.rentalIncome, rental.rent);
    assert.equal(s.lastBudget.propertyCosts, rental.upkeep);
  }
  assert.equal(annualBudget(s).rentalIncome, 0);
  assert.equal(rental.lease, null);
  assert.ok(s.log.some((e) => e.title === "Договор аренды закончился"));
  const newHome = startSearch(s, "house", baseIncome(s), addLog);
  s.cash += newHome.offers[0].cost;
  assert.ok(
    finishPurchaseSearch(s, "house", newHome.id, newHome.offers[0].key),
  );
  assert.equal(s.homeValue, home + newHome.offers[0].cost);
  const preSale = s.cash;
  assert.ok(manageHome(s, rental.id, "sell", addLog));
  assert.equal(s.cash, preSale + home);
  assert.equal(occupiedValue(s), newHome.offers[0].cost);
  assert.deepEqual(rentalAccounts(s, s.year), {
    rentalIncome: 0,
    propertyCosts: 0,
  });
});
test("an international move retains seniority even from a prior-version chronicle", () => {
  const s = adult(),
    role = definition("accountant");
  startJob(s, vacancy(s, role));
  Object.assign(s.contract, { grade: 5, title: role.titles[5] });
  s.edu = 92;
  practice(s, "organize", 90);
  s.actionsLeft = 2;
  s.used = [];
  assert.ok(takeAction(s, "move", "USA"));
  assert.equal(s.contract, null);
  delete player(s).careerRecord;
  prepareLife(s);
  assert.equal(player(s).careerRecord.accountant.grade, 5);
  let senior;
  const grades = new Set(),
    arrival = s.year;
  for (let seed = 1; seed < 140; seed++) {
    player(s).seed = seed;
    s.market = "boom";
    s.year = arrival + (seed % 3);
    const o = vacancy(s, role);
    if (!hiringMarket(s, o).open) continue;
    grades.add(o.grade);
    if (o.grade === 5 && !senior) senior = { o, year: s.year, seed };
  }
  assert.ok(grades.has(0));
  assert.ok(senior);
  s.year = senior.year;
  player(s).seed = senior.seed;
  assert.match(
    tryProfession(s, role, senior.o, baseIncome(s), () => 0),
    /Принят/,
  );
  assert.equal(s.contract.grade, 5);
  assert.equal(s.contract.hiredYear, s.year);
  assert.equal(salary(s), gradeSalary(baseIncome(s), senior.o));
});
test("US assistant pay, the job offer and currency conversion use the same benchmark", () => {
  const s = adult();
  s.country = "USA";
  const role = definition("accountant"),
    offer = vacancy(s, role);
  const usd = gradeSalary(82910, offer),
    rub = CURRENCIES.find((c) => c.code === "RUB").perUSD;
  assert.ok(usd >= 39060 && usd <= 46620);
  assert.ok(usd * rub < 4000000);
  startJob(s, offer);
  delete s.contract.payCountry;
  prepareLife(s);
  assert.equal(salary(s), gradeSalary(baseIncome(s), offer));
  assert.ok(gradeSalary(82910, { ...offer, grade: 5 }) > usd * 3);
});
