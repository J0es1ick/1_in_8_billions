import test from "node:test";
import assert from "node:assert/strict";
import { mountScene } from "../art/scene.js";
import { act, addLog, baseIncome, person, player } from "../game/simulation.js";
import { startLife } from "../game/lifeline.js";
import { buyPurchase } from "../game/living.js";
import { couple } from "../game/relationships.js";

test("a checkup and an accepted proposal record exactly the scene that can be replayed", () => {
  const s = startLife({ country: "USA", seed: 86, stamp: 341 });
  s.year += 25;
  s.adulthood = { pending: false };
  s.awaitingBirthStart = false;
  s.health = 48;
  s.cash = baseIncome(s);
  s.housing = "rent";
  const id = s.sceneSerial ?? 0;
  assert.ok(buyPurchase(s, "checkup", baseIncome(s), addLog));
  assert.equal(s.sceneSerial, id + 1);
  assert.equal(s.log[0].scene.type, "checkup");
  assert.equal(s.sceneCues.at(-1), s.log[0].scene);
  const hero = player(s),
    mate = person(s, "f", s.year - 26);
  couple(hero, mate, "dating", s.year);
  mate.bond = 100;
  const refusal = structuredClone(s);
  refusal.rng = 1960;
  assert.ok(act(refusal, "marry"));
  assert.equal(player(refusal).union, "dating");
  assert.equal(refusal.sceneSerial, id + 1);
  s.rng = 1;
  assert.ok(act(s, "marry"));
  assert.equal(s.sceneSerial, id + 2);
  const wedding = s.log[0].scene;
  assert.equal(wedding.type, "wedding");
  assert.equal(wedding.partner.seed, mate.seed);
  assert.equal(wedding.actor.age, 25);
  s.year++;
  assert.deepEqual(JSON.parse(JSON.stringify(s)).log[0].scene, wedding);
});

test("16× keeps milestones in order, waits behind dialogs and finishes on pause", (t) => {
  let nextFrame,
    now = 0;
  const ctx = { fillRect() {}, drawImage() {} };
  const canvas = () => ({
    getContext: () => ctx,
    getBoundingClientRect: () => ({ width: 550, height: 180 }),
    style: {},
    dataset: {},
  });
  const noop = () => {};
  const globals = {
    document: {
      createElement: canvas,
      hidden: false,
      addEventListener: noop,
      removeEventListener: noop,
    },
    window: {
      matchMedia: () => ({
        matches: false,
        addEventListener: noop,
        removeEventListener: noop,
      }),
    },
    requestAnimationFrame: (fn) => {
      nextFrame = fn;
      return 1;
    },
    cancelAnimationFrame: () => {
      nextFrame = null;
    },
  };
  Object.assign(globalThis, globals);
  function pass(ms) {
    for (let n = 0; n < ms; n += 50) {
      now += 50;
      const fn = nextFrame;
      nextFrame = null;
      fn?.(now);
    }
  }
  const surface = canvas(),
    model = { lifeId: "life", speed: 16, paused: true, cues: [] },
    stage = mountScene(surface, model);
  t.after(() => {
    stage.destroy();
    for (const key of Object.keys(globals)) delete globalThis[key];
  });
  const cues = [
    { id: 1, type: "study", major: false },
    { id: 2, type: "illness", major: true },
    { id: 3, type: "wedding", major: true },
  ];
  stage.update({ ...model, cues: cues.slice(0, 1) });
  assert.equal(surface.dataset.occasion, "study");
  stage.update({ ...model, cues, covered: true });
  pass(5000);
  assert.equal(stage.presenting(), false);
  stage.update({ ...model, cues, covered: false });
  assert.equal(stage.presenting(), true);
  pass(2800);
  assert.equal(surface.dataset.occasion, "illness");
  pass(650);
  assert.equal(surface.dataset.occasion, "wedding");
  pass(3600);
  assert.equal(surface.dataset.occasion, "");
  assert.equal(stage.presenting(), false);
  stage.replay(cues[2]);
  assert.equal(surface.dataset.occasion, "wedding");
  pass(3700);
  assert.equal(surface.dataset.occasion, "");
  assert.equal(nextFrame, null);
});
