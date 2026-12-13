// Keep a short sequence so two milestones in one simulation tick can both play.
export function cue(s, type, major = true, guest) {
  s.visualMoment = type;
  s.sceneSerial = (s.sceneSerial ?? 0) + 1;
  s.sceneCues ??= [];
  const hero = s.people[s.active];
  const look = (p) => ({
    seed: p.seed,
    gender: p.gender,
    age: s.year - p.born,
  });
  const event = {
    id: s.sceneSerial,
    type,
    major,
    year: s.year,
    actor: look(hero),
  };
  if (guest) event.guest = { ...look(guest), id: guest.id, name: guest.name };
  if (type === "wedding" && s.people[hero.partner])
    event.partner = look(s.people[hero.partner]);
  s.sceneCues.push(event);
  if (s.sceneCues.length > 12) s.sceneCues.shift();
  return event;
}
