import test from "node:test";
import assert from "node:assert/strict";
import {
  startLife,
  nextYear,
  automaticChoice,
  chooseYearEvent,
  prepareLife,
  moneyAction,
  takeAction,
} from "../game/lifeline.js";
import {
  annualBudget,
  age,
  player,
  worth,
  person,
  baseIncome,
} from "../game/simulation.js";
import { couple } from "../game/relationships.js";
import { offerYear } from "../game/year-events.js";
import {
  projectSharedWallet,
  settleSharedWallet,
} from "../game/shared-wallet.js";
import { defaultPlan } from "../game/living.js";

function adult() {
  const s = startLife({
    country: "IND",
    gentle: true,
    seed: 385,
    stamp: 12345,
  });
  while (age(s) < 18) {
    automaticChoice(s);
    assert.ok(nextYear(s));
  }
  automaticChoice(s);
  return s;
}

test("repeated practice helps a beginner more than an expert and still improves both", () => {
  const base = adult();
  for (const value of [45, 92]) {
    const s = structuredClone(base);
    s.edu = value;
    s.actionsLeft = 2;
    s.used = [];
    assert.ok(takeAction(s, "study"));
    if (value === 45) assert.equal(s.edu - value, 9);
    else assert.ok(s.edu > value && s.edu - value < 4);
  }
});

test("the chronicle offers an age-appropriate decision each year and optional events never block time", () => {
  const s = startLife({ country: "IND", gentle: true, seed: 822, stamp: 3 });
  for (let i = 0; i < 45; i++) {
    automaticChoice(s);
    assert.ok(nextYear(s));
    assert.ok(s.gate || s.yearEvent || s.dead);
    if (s.dead) break;
    if (s.gate) continue;
    const e = structuredClone(s.yearEvent);
    assert.ok(
      s.log.some(
        (row) =>
          row.owner === s.active &&
          row.year === s.year &&
          row.title === e.title,
      ),
    );
    offerYear(s);
    assert.deepEqual(e, s.yearEvent);
    assert.deepEqual(prepareLife(structuredClone(s)).yearEvent, e);
    if (i % 2 === 0) {
      assert.ok(
        chooseYearEvent(
          s,
          e.choices.findIndex((c) => c.effect === "pass"),
        ),
      );
      assert.equal(chooseYearEvent(s, 0), false);
    }
  }
});
test("an annual spending decision commits the whole plan once and leaves a failed or stale choice untouched", () => {
  const s = adult(),
    before = { ...s.spending };
  s.yearEvent = {
    year: s.year,
    owner: s.active,
    title: "План расходов",
    choices: [{ effect: "plan", label: "Принять план" }],
  };
  assert.equal(chooseYearEvent(s, 0, { ...defaultPlan(), rest: 8 }), false);
  assert.deepEqual(s.spending, before);
  const plan = { ...defaultPlan(), style: "comfort", care: 2, rest: 1 };
  assert.ok(chooseYearEvent(s, 0, plan));
  assert.deepEqual(s.spending, plan);
  assert.equal(chooseYearEvent(s, 0, before), false);
  const stale = { ...s.yearEvent, resolved: false, year: s.year - 1 };
  s.yearEvent = stale;
  assert.equal(chooseYearEvent(s, 0, before), false);
});
test("joint bills, the two reserves and personal income reconcile, including a partner with zero pay", () => {
  for (const [income, partnerIncome, bills] of [
    [120, 900, 230],
    [0, 600, 100],
    [0, 0, 150],
    [230, 0, 90],
    [400, 600, 0],
  ]) {
    const s = { sharedWallet: { partnerId: "p", own: 23, partner: 17 } };
    const r = projectSharedWallet(s, { id: "p" }, income, partnerIncome, bills);
    assert.equal(
      r.own + r.partner,
      40 + r.ownDeposit + r.partnerDeposit - bills,
    );
    assert.equal(r.ownSpent + r.partnerSpent, bills);
    assert.ok(r.own >= 0 && r.partner >= 0);
    assert.ok(r.partnerDeposit <= partnerIncome);
  }
});
test("the hero owns one share of a couple's wallet and takes only that share on separation", () => {
  const s = adult(),
    me = player(s);
  s.cash = baseIncome(s) * 4;
  s.used = [];
  s.actionsLeft = 2;
  const mate = person(s, "f", s.year - 26, "Рай");
  couple(me, mate, "dating", s.year);
  assert.equal(annualBudget(s).shared, null);
  couple(me, mate, "married", s.year);
  let b = annualBudget(s);
  assert.equal(b.familyPay, 0);
  assert.equal(b.income, b.pay + b.support + b.dividend);
  assert.equal(b.net, b.income - b.expenses - b.sharedChange);
  const before = worth(s);
  assert.ok(moneyAction(s, "sharedDeposit"));
  assert.equal(worth(s), before);
  assert.ok(moneyAction(s, "sharedWithdraw"));
  assert.equal(worth(s), before);
  b = annualBudget(s);
  settleSharedWallet(s, b.shared);
  const wallet = { ...s.sharedWallet };
  assert.equal(wallet.partnerId, mate.id);
  const cash = s.cash,
    personalWorth = worth(s),
    partnerSavings = mate.privateSavings ?? 0;
  assert.ok(takeAction(s, "separate"));
  assert.equal(s.sharedWallet, null);
  assert.equal(s.cash, cash + wallet.own);
  assert.equal(mate.privateSavings, partnerSavings + wallet.partner);
  assert.equal(worth(s), personalWorth);
  assert.equal(annualBudget(s).shared, null);
});
