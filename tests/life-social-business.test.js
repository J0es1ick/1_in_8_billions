import test from "node:test";
import assert from "node:assert/strict";
import {
  startLife,
  sceneModel,
  chooseYearEvent,
  resumeDecisions,
  automaticChoice,
} from "../game/lifeline.js";
import { addLog, baseIncome, player, person } from "../game/simulation.js";
import { familyInvitations, familyMonth } from "../game/close-circle.js";
import { routine, routineCast } from "../game/life-settings.js";
import { purchaseQuote, buyPurchase, PURCHASES } from "../game/living.js";
import {
  NEW_PURCHASES,
  resolvePersonal,
  personalView,
  habitsYear,
} from "../game/pastimes.js";
import {
  startFirm,
  runFirmYear,
  businessProposal,
  automaticFirmChoice,
  operatingFactors,
  resolveBusiness,
} from "../game/business.js";
import { leaderSituation, leaderProfile } from "../game/leadership.js";
import { walk, look } from "../art/people.js";
import { worldFact } from "../data/world-facts.js";
function adult() {
  const s = startLife({ country: "USA", seed: 408, stamp: 409, gentle: true });
  s.year += 30;
  s.gate = null;
  s.awaitingBirthStart = false;
  s.queuedGates = [];
  s.housing = "rent";
  s.adulthood = { pending: false };
  s.cash = baseIncome(s) * 60;
  s.joy = 40;
  s.edu = 55;
  s.rep = 41;
  s.health = 61;
  return s;
}
function owner() {
  const s = adult(),
    base = baseIncome(s);
  assert.ok(startFirm(s, base, { name: "Спектр", sector: "engineering" }));
  return s;
}
test("daily environments and living companions follow the active person's actual life", () => {
  const s = startLife({ country: "IND", seed: 272, stamp: 417 });
  s.clock.fraction = 0;
  assert.equal(routine(s), "nursery");
  assert.ok(
    routineCast(s, "nursery").every((p) => s.people[p.id]?.died === null),
  );
  const p = player(s);
  s.year += 9;
  const friend = person(s, "f", s.year - 9);
  p.friends = [friend.id];
  p.education = { track: "primary", since: s.year - 2 };
  p.studyContacts = { class: friend.id };
  assert.equal(sceneModel(s).place, "classroom");
  assert.equal(sceneModel(s).companions[0].id, friend.id);
  p.education.track = "home";
  assert.equal(routine(s), "kitchen");
  s.year += 13;
  s.career = "trade";
  s.contract = {
    profession: "baker",
    career: "trade",
    employer: "Пекарня",
    grade: 0,
    hiredYear: s.year,
  };
  assert.equal(routine(s), "bakery");
  assert.ok(routineCast(s, "bakery").every((p) => p.role === "Коллега"));
  s.housing = "street";
  assert.equal(routine(s), "shelter");
  s.housing = "rent";
  s.contract = null;
  s.career = "none";
  s.year += 48;
  assert.equal(routine(s), "garden");
  const child = person(s, "m", s.year - 37, "", [p.id]),
    grandchild = person(s, "f", s.year - 7, "", [child.id]);
  assert.equal(routineCast(s, "garden")[0].id, grandchild.id);
  grandchild.died = s.year;
  assert.ok(!routineCast(s, "garden").some((p) => p.id === grandchild.id));
  s.clock.fraction = 0.9;
  assert.equal(routine(s), "street");
});
test("a relative's decision, snapshot, save and later visit retain the same relative", () => {
  const s = adult(),
    me = player(s),
    daughter = person(s, "f", s.year - 8, "", [me.id]);
  const e = familyInvitations(s).find((v) => v.id === "kin-concert");
  assert.equal(e.person, daughter.id);
  const grandparent = s.people[s.people[me.parents[0]].parents[0]];
  grandparent.died = null;
  const event = familyInvitations(s).find((v) => v.id === "kin-recipe");
  const guest = s.people[event.person];
  guest.bond = 32;
  s.yearEvent = { ...event, year: s.year, owner: s.active };
  assert.ok(chooseYearEvent(s, 0));
  assert.equal(guest.bond, 37);
  assert.equal(s.log[0].scene.guest.id, guest.id);
  assert.equal(s.log[0].scene.guest.seed, guest.seed);
  assert.equal(chooseYearEvent(s, 0), false);
  const loaded = JSON.parse(JSON.stringify(s));
  loaded.year++;
  assert.ok(familyMonth(loaded, 99));
  assert.equal(loaded.log[0].scene.guest.id, guest.id);
  assert.match(loaded.log[0].title, /Год спустя/);
  assert.equal(familyMonth(loaded, 99), false);
  const bereaved = structuredClone(s);
  bereaved.year++;
  bereaved.people[guest.id].died = bereaved.year;
  assert.equal(familyMonth(bereaved, 99), false);
  assert.ok(worldFact(event.fact)?.url.startsWith("https:"));
});
test("personal premium spending, follow-ups and gambling risk respect available funds and the player's choices", () => {
  const s = owner(),
    base = baseIncome(s),
    firm = s.company;
  assert.equal(Object.keys(NEW_PURCHASES).length, 26);
  assert.equal(
    Object.keys(PURCHASES).filter((k) => PURCHASES[k].group === "prestige")
      .length,
    6,
  );
  assert.ok(purchaseQuote(s, "members", base).reason);
  firm.history = [{ profit: 20 }, { profit: 24 }];
  const funds = firm.funds,
    cash = s.cash;
  assert.ok(buyPurchase(s, "members", base, addLog));
  assert.equal(buyPurchase(s, "members", base, addLog), false);
  assert.equal(cash - s.cash, Math.round(base * 0.75));
  resumeDecisions(s);
  assert.equal(s.gate, "personal");
  assert.ok(resolvePersonal(s, "network", addLog, () => 0));
  assert.equal(player(s).habits.exposure, undefined);
  for (let i = 0; i < 2; i++) {
    s.year++;
    assert.ok(buyPurchase(s, "members", base, addLog));
    resumeDecisions(s);
    const spent = s.cash,
      fee = personalView(s).options.find((o) => o.id === "gamble").cost;
    s.cash = 0;
    assert.equal(
      resolvePersonal(s, "gamble", addLog, () => 0),
      false,
    );
    s.cash = spent;
    assert.ok(resolvePersonal(s, "gamble", addLog, () => 0));
    assert.equal(s.cash, spent - fee);
  }
  assert.ok(player(s).habits.struggling);
  resumeDecisions(s);
  assert.equal(personalView(s).fact, "gambling");
  automaticChoice(s);
  assert.equal(s.gate, null);
  s.year++;
  assert.ok(buyPurchase(s, "members", base, addLog));
  resumeDecisions(s);
  assert.ok(personalView(s).options.find((o) => o.id === "gamble").locked);
  assert.equal(
    resolvePersonal(s, "gamble", addLog, () => 0),
    false,
  );
  automaticChoice(s);
  for (let i = 0; i < 3; i++) {
    s.year++;
    habitsYear(s, addLog);
  }
  assert.equal(player(s).habits.struggling, false);
  assert.equal(firm.funds, funds);
});
test("skills and pressure influence decisions, the commissioning year and the operating accounts", () => {
  const strong = owner(),
    base = baseIncome(strong),
    p = player(strong),
    c = strong.company;
  Object.assign(c, {
    funds: 10 * base,
    equipment: 2 * base,
    orders: 18 * base,
    commissioned: strong.year - 1,
  });
  p.skills = { science: 92, organize: 75 };
  strong.directions = ["science"];
  strong.market = "steady";
  const tired = structuredClone(strong);
  player(tired).skills = {};
  player(tired).habits = { struggling: true, load: 4 };
  tired.directions = [];
  assert.ok(operatingFactors(strong).quality > operatingFactors(tired).quality);
  assert.equal(leaderSituation(tired), "control");
  const backup = structuredClone(tired);
  backup.company.policy = { kind: "delegate", until: backup.year + 3 };
  assert.ok(leaderProfile(backup).delta > leaderProfile(tired).delta);
  for (const s of [strong, tired]) runFirmYear(s, base, () => 0.6, addLog);
  const a = c.history.at(-1),
    b = tired.company.history.at(-1);
  assert.ok(a.rampUp > b.rampUp);
  assert.ok(a.profit > b.profit);
  assert.match(b.leader, /азарт/);
  const before = tired.company.funds;
  tired.company.opportunity = {
    type: "leader",
    story: "control",
    year: tired.year,
    expires: tired.year + 1,
    base,
  };
  const req = businessProposal(tired);
  assert.match(req.leader, /перегрузка/);
  assert.ok(resolveBusiness(tired, "audit", () => 0, addLog));
  assert.equal(
    tired.company.funds,
    before - req.options.find((o) => o.id === "audit").cost,
  );
  assert.equal(tired.company.policy.kind, "audit");
  assert.equal(
    resolveBusiness(tired, "audit", () => 0, addLog),
    false,
  );
});
test("a growing company rotates strategic questions while the team reinvests real profits", () => {
  const s = owner(),
    base = baseIncome(s),
    c = s.company;
  s.edu = 96;
  s.rep = 90;
  s.health = 94;
  s.market = "boom";
  c.funds = 8 * base;
  c.orders = base * 12;
  const events = [];
  for (let i = 0; i < 32; i++) {
    s.year++;
    runFirmYear(s, base, () => 0.79, addLog);
    if (c.opportunity) {
      events.push([c.opportunity.type, s.year]);
      assert.ok(resolveBusiness(s, "yes", () => 0.2, addLog));
    }
  }
  assert.ok(
    events.filter(([t]) => t === "expand").length < events.length / 2 + 0.5,
  );
  assert.ok(events.some(([t]) => t === "leader"));
  assert.ok(c.history.some((h) => h.reinvested > 0));
  assert.ok(c.history.every((h) => h.profit === h.revenue - h.costs));
});
test("automatic directors with different interests choose different plans, and a trusted relative can ease overload", () => {
  const s = owner(),
    p = player(s),
    base = baseIncome(s);
  s.company.funds = base * 8;
  s.company.opportunity = {
    type: "leader",
    story: "lab",
    year: s.year,
    base,
    expires: s.year + 1,
  };
  s.directions = ["science"];
  p.skills = { science: 90 };
  assert.equal(automaticFirmChoice(s), "prototype");
  s.directions = ["kin"];
  assert.equal(automaticFirmChoice(s), "mentor");
  p.habits = { load: 4, struggling: true };
  s.company.opportunity.story = "control";
  assert.equal(automaticFirmChoice(s), "audit");
  const mother = s.people[p.parents[0]];
  mother.died = null;
  mother.bond = 80;
  const e = familyInvitations(s).find((v) => v.id === "kin-balance");
  assert.ok(e);
  s.yearEvent = { ...e, year: s.year, owner: s.active };
  assert.ok(chooseYearEvent(s, 0));
  assert.equal(p.habits.load, 2);
  assert.equal(p.habits.familySupportUntil, s.year + 2);
});

test("adult character silhouettes vary independently of the color palette", () => {
  const shapes = new Set(),
    cuts = new Set();
  for (let seed = 2; seed < 28; seed++) {
    const pixels = new Set();
    const ctx = {
      fillRect(x, y, w, h) {
        for (let i = x; i < x + w; i++)
          for (let j = y; j < y + h; j++) pixels.add(i + "," + j);
      },
    };
    const p = { age: 32, gender: "m", seed };
    walk(ctx, p, 22, 48, 1.3, 0);
    shapes.add([...pixels].sort().join("|"));
    cuts.add(look(p).cut);
    assert.equal(look(p).cut, look({ ...p, age: 76 }).cut);
  }
  assert.ok(shapes.size >= 15);
  assert.ok(cuts.size >= 6);
});
