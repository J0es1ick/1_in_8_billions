import test from "node:test";
import assert from "node:assert/strict";
import { startLife } from "../game/lifeline.js";
import { circle } from "../game/simulation.js";
import { elapsedMonths, heroMetrics, lifeScreen } from "../ui/life-view.js";

test("the live HUD reads the hero's current stats and averages bonds with living companions", () => {
  const s = startLife({ country: "IND", seed: 45 });
  const family = circle(s);
  assert.ok(family.length >= 2);
  for (const p of family) p.bond = 80;
  family[0].bond = 20;
  family[0].died = s.year;
  const view = () =>
    lifeScreen(s, {
      esc: String,
      portrait: () => "",
      log: () => "",
      tab: "log",
      pending: "",
      auto: false,
    });
  s.health = 64.6;
  const hud = view();
  assert.match(hud, /aria-label="Здоровье"[^>]*aria-valuenow="65"/);
  assert.match(hud, /aria-label="Отношения"[^>]*aria-valuenow="80"/);
  assert.equal((hud.match(/role="meter"/g) ?? []).length, 5);
  for (const p of circle(s)) p.died = s.year;
  assert.equal(heroMetrics(s).find((m) => m.label === "Отношения").value, null);
  assert.match(view(), /пока нет близких/);
});

test("the age in months follows the life clock between birthdays", () => {
  for (const [fraction, months] of [
    [0, 0],
    [7 / 12, 7],
    [0.999, 11],
  ]) {
    assert.equal(elapsedMonths({ clock: { fraction } }), months);
  }
});

test("the life screen keeps the timeline mounted and offers one entry to each secondary view", () => {
  const s = startLife({ country: "IND", seed: 81 });
  const screen = lifeScreen(s, {
    esc: String,
    portrait: () => "",
    log: () => "<article>timeline-marker</article>",
    pending: "",
    auto: false,
  });
  assert.match(screen, /timeline-marker/);
  for (const section of ["journal", "map", "survival", "peers", "dynasty"]) {
    assert.equal(
      screen.split(`data-do="page" data-value="${section}"`).length - 1,
      1,
    );
  }
  assert.doesNotMatch(
    screen,
    /data-peer-scene|id="residence-globe"|id="journal-search"/,
  );
  s.awaitingBirthStart = true;
  assert.match(
    lifeScreen(s, {
      esc: String,
      portrait: () => "",
      log: () => "",
      pending: "Начать жизнь",
      auto: false,
    }),
    /pending-moment" data-do="page" data-value="birth"/,
  );
});
