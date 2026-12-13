import test from "node:test";
import assert from "node:assert/strict";
import {
  startLife,
  nextYear,
  automaticChoice,
  chooseTurn,
  sceneModel,
  yearsDuration,
  elapse,
} from "../game/lifeline.js";
import {
  age,
  player,
  addLog,
  baseIncome,
  decide,
  act,
} from "../game/simulation.js";
import { turningPoint } from "../game/turning-points.js";
import {
  employmentYear,
  review,
  practice,
  startJob,
  vacancy,
  definition,
  resolvePromotion,
  gradeSalary,
} from "../game/employment.js";
import { terrainFor } from "../art/scene.js";
import { standardOfLiving } from "../game/education.js";

const game = () =>
  startLife({ seed: 396, country: "IND", stamp: 17, gentle: true });
function reach(s, years) {
  while (age(s) < years) {
    automaticChoice(s);
    assert.ok(nextYear(s));
  }
}
function choose(s, track) {
  const index = turningPoint(s).choices.findIndex(
    (o) => o[1] === "learn:" + track,
  );
  assert.notEqual(index, -1);
  assert.ok(chooseTurn(s, index));
}

test("months publish dated entries and a playable invitation before the next birthday", () => {
  const s = game(),
    serial = s.logSerial,
    ms = yearsDuration(s);
  elapse(s, ms * 0.55);
  assert.equal(age(s), 0);
  assert.ok(s.log.some((e) => e.id > serial && e.month > 0));
  assert.equal(s.yearEvent.year, s.year);
  const copy = JSON.parse(JSON.stringify(s));
  elapse(copy, ms * 0.4);
  elapse(s, ms * 0.4);
  assert.deepEqual(copy.log, s.log);
  const months = s.log.filter((e) => e.id > serial).map((e) => e.month);
  assert.ok(new Set(months).size >= 2);
  assert.deepEqual(
    months,
    [...months].sort((a, b) => b - a),
  );
});

test("the same coastal location can show rural surroundings, a town or a metropolis", () => {
  const s = game();
  s.city = { ...s.city, area: "urban", terrain: "coast", population: 2000000 };
  assert.equal(terrainFor(sceneModel(s)), "urban");
  assert.equal(sceneModel(s).settlement, "metro");
  s.city.population = 30000;
  assert.equal(sceneModel(s).settlement, "town");
  s.city.area = "rural";
  assert.equal(terrainFor(sceneModel(s)), "coast");
  s.origin = "Скромный достаток";
  s.cash = 0;
  assert.equal(standardOfLiving(s), "modest");
  s.cash = baseIncome(s) * 12;
  assert.equal(sceneModel(s).standard, "affluent");
});

test("a child who stays home can catch up at evening school and earn a degree later", () => {
  const s = game();
  reach(s, 6);
  choose(s, "home");
  const p = player(s);
  assert.equal(sceneModel(s).setting, "home");
  assert.ok(p.skills.craft > 0);
  reach(s, 16);
  assert.equal(turningPoint(s).title, "Вернуться за парту");
  choose(s, "evening");
  assert.ok(p.friends.includes(p.studyContacts.evening));
  assert.equal(sceneModel(s).education, "evening");
  reach(s, 19);
  choose(s, "parttime");
  assert.ok(!s.flags.includes("higher_studies"));
  reach(s, 23);
  assert.equal(p.education.track, "parttime");
  reach(s, 24);
  assert.equal(p.education.track, "graduate");
  assert.ok(s.flags.includes("higher_studies"));
  assert.equal(s.log.filter((e) => e.title === "Защита диплома").length, 1);
});

test("only an experienced qualified executive can accept the board seat at their own employer", () => {
  const s = game(),
    role = definition("developer");
  s.year += 42;
  s.market = "boom";
  s.edu = 90;
  startJob(s, vacancy(s, role));
  const job = s.contract;
  Object.assign(job, {
    grade: 5,
    hiredYear: s.year - 22,
    gradeSince: s.year - 4,
    performance: 96,
  });
  practice(s, "tech", 85);
  assert.equal(review(s).ready, false);
  practice(s, "organize", 45);
  assert.equal(review(s).ready, true);
  s.edu = 87;
  assert.equal(review(s).ready, false);
  s.edu = 90;
  // Open market with no downsizing; a board invitation still requires its own draw.
  employmentYear(s, () => 0.8, addLog);
  assert.equal(s.promotionOffer, null);
  employmentYear(s, () => 0.015, addLog);
  assert.equal(s.promotionOffer.title, "Генеральный директор");
  const employer = job.employer,
    salary = gradeSalary(baseIncome(s), job);
  assert.ok(resolvePromotion(s, true, addLog));
  assert.equal(job.grade, 6);
  assert.equal(job.employer, employer);
  assert.ok(gradeSalary(baseIncome(s), job) > salary);
  assert.equal(s.company.level, 0);
  assert.equal(review(s), null);
});

test("event animations follow the outcome, including adoption, moving and death", () => {
  const s = game();
  s.year += 24;
  s.story = "bio-dog";
  s.outcome = null;
  const refuse = structuredClone(s);
  assert.ok(decide(refuse, 1));
  assert.ok(!refuse.sceneCues.some((q) => q.type === "dog"));
  assert.ok(decide(s, 0));
  assert.equal(sceneModel(s).pet, "dog");
  assert.equal(s.sceneCues.at(-1).type, "dog");
  s.cash = baseIncome(s) * 100;
  assert.ok(act(s, "buy"));
  assert.equal(s.sceneCues.at(-1).type, "moving");
  s.year = player(s).born + 109;
  assert.ok(nextYear(s));
  assert.ok(s.dead);
  assert.equal(s.sceneCues.at(-1).type, "death");
  assert.ok(sceneModel(s).dead);
});
