import { age, actions, player, addLog } from "./simulation.js";

export const DIRECTIONS = [
  {
    id: "curiosity",
    age: 5,
    icon: "book",
    name: "Любознательность",
    effect: "Учёба и общение. Знания помогают попасть в науку.",
    plan: (s) => [s.edu < 100 && "study", "social", "rest"],
  },
  {
    id: "people",
    age: 5,
    icon: "people",
    name: "Общение",
    effect: "Новые друзья, крепкие связи и помощь соседям.",
    plan: (s) => [
      (player(s).friends ?? []).length < 3 && "friend",
      "social",
      "community",
    ],
  },
  {
    id: "health",
    age: 5,
    icon: "heart",
    name: "Активная жизнь",
    effect: "Отдых и забота о здоровье. Свободное время остаётся близким.",
    plan: (s) => [s.health < 100 && "rest", "social", "friend"],
  },
  {
    id: "craft",
    age: 10,
    icon: "tool",
    name: "Мастерство",
    effect:
      "Практика ремесла и учёба. Профессиональный навык помогает при найме.",
    plan: (s) => [
      s.career === "trade" && "master",
      "train:craft",
      "study",
      "rest",
    ],
  },
  {
    id: "art",
    age: 10,
    icon: "music",
    name: "Творчество",
    effect:
      "Герой занимается творчеством. Растут навык и шансы получить предложение работы в искусстве.",
    plan: (s) => [
      s.career === "arts" && "master",
      "train:arts",
      "community",
      "study",
    ],
  },
  {
    id: "science",
    age: 13,
    icon: "flask",
    name: "Исследования",
    effect: "Знания, работа в лаборатории с 18 лет и развитие научной карьеры.",
    plan: (s) => [
      s.career === "science" && "master",
      "train:science",
      "study",
      "community",
    ],
  },
  {
    id: "lead",
    age: 13,
    icon: "flag",
    name: "Общественная жизнь",
    effect:
      "Репутация, политическая карьера и участие в выборах при выполнении условий.",
    plan: (s) => ["community", "social"],
  },
  {
    id: "independence",
    age: 16,
    icon: "key",
    name: "Самостоятельность",
    effect:
      "Профессиональный опыт и учёба. Чаще появляются возможности заработка и переезда.",
    plan: (s) => ["master", "study"],
  },
  {
    id: "employment",
    age: 16,
    icon: "brief",
    name: "Работа по найму",
    effect:
      "В летописи появляются вакансии даже у владельца компании. Проекты развивают навык профессии, руководство командой — организацию. Опытный руководитель может возглавить своего работодателя.",
    plan: (s) => [s.contract && "master", "study", "social"],
  },
  {
    id: "company",
    age: 18,
    icon: "shop",
    name: "Предпринимательство",
    effect:
      "Учёба, работа и опыт для своего дела. Основать компанию можно отдельным решением.",
    plan: (s) => [s.career !== "none" && "master", "study", "community"],
  },
  {
    id: "kin",
    age: 18,
    icon: "tree",
    name: "Семья",
    effect:
      "Отношения, совместное время и семейный дом. Решение о детях принимается отдельно.",
    plan: (s) => [player(s).union === "dating" && "date", "social", "rest"],
  },
];
export function directionState(s) {
  s.directions ??= [];
  s.directionCursor ??= 0;
  s.lastTraining ??= null;
  return s.directions;
}
export function setDirection(s, id) {
  if (s.dead || age(s) < 5) return false;
  const active = directionState(s),
    d = DIRECTIONS.find((d) => d.id === id);
  if (id === "manual") {
    s.directions = [];
    s.directionCursor = 0;
    addLog(
      s,
      "Выбор занятий",
      "Герой пока развивается без предпочтений.",
      "choice",
    );
    if (s.gate === "direction") s.gate = null;
    return true;
  }
  if (!d || age(s) < d.age) return false;
  if (active.includes(id)) s.directions = active.filter((k) => k !== id);
  else active.push(id);
  addLog(
    s,
    "Вектор развития",
    d.name + (s.directions.includes(id) ? " · выбрано." : " · снято."),
    "choice",
  );
  if (s.gate === "direction") s.gate = null;
  return true;
}
export function trainYear(s, perform) {
  const selected = directionState(s);
  if (!selected.length || s.dead) return;
  const active = selected
    .map((id) => DIRECTIONS.find((d) => d.id === id && age(s) >= d.age))
    .filter(Boolean);
  if (!active.length) return;
  const performed = [];
  let next = s.directionCursor % active.length,
    misses = 0;
  while (s.actionsLeft > 0 && misses < active.length) {
    const direction = active[next],
      catalog = actions(s);
    next = (next + 1) % active.length;
    const id = direction
      .plan(s)
      .find((id) => id && catalog.some((a) => a.id === id && !a.reason));
    if (!id || !perform(s, id)) {
      misses++;
      continue;
    }
    misses = 0;
    performed.push({
      direction: direction.name,
      action: catalog.find((a) => a.id === id).title,
    });
  }
  s.directionCursor = next;
  s.lastTraining = { year: s.year, age: age(s), performed };
}
