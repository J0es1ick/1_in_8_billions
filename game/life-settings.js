import { age, player, relationship } from "./simulation.js";
import { currentJob } from "./employment.js";
import { closePeople } from "./close-circle.js";

export const PLACE_LABELS = {
  nursery: "Детская",
  yard: "Игровой двор",
  classroom: "Школьный класс",
  library: "Читальный зал",
  workshop: "Мастерская",
  studio: "Ателье",
  office: "Рабочий кабинет",
  lab: "Лаборатория",
  bakery: "Пекарня",
  field: "Опытный участок",
  kitchen: "Домашняя кухня",
  garden: "Сад для прогулок",
  shelter: "Под навесом",
  street: "Улица",
};
const workplace = (job, firm) => {
  if (job?.grade >= 4) return "office";
  const id = job?.profession;
  if (id === "baker") return "bakery";
  if (id === "agronomist") return "field";
  if (["chemist", "researcher", "orbital"].includes(id)) return "lab";
  if (
    ["machinist", "tailor"].includes(id) ||
    (!job && firm?.sector === "service")
  )
    return "workshop";
  if (job?.career === "arts" || (!job && firm?.sector === "studio"))
    return "studio";
  if (!job && firm?.sector === "engineering") return "lab";
  return "office";
};
export function routine(s) {
  const me = player(s),
    a = age(s),
    job = currentJob(s),
    track = me.education?.track;
  const quarter = Math.min(3, Math.floor((s.clock?.fraction ?? 0) * 4));
  if (s.housing === "street") return quarter % 2 ? "street" : "shelter";
  const outing = quarter === 3;
  if (a < 3) return outing ? "street" : quarter === 2 ? "yard" : "nursery";
  if (a < 6) return outing ? "street" : quarter === 1 ? "kitchen" : "yard";
  const formal = [
    "primary",
    "tutor",
    "upper",
    "mixed",
    "evening",
    "university",
    "parttime",
    "bridge",
  ].includes(track);
  if (outing) return "street";
  if (job || (s.company?.level > 0 && a >= 18) || s.career === "politics")
    return quarter === 2
      ? "kitchen"
      : !job && s.company?.hq && s.company.hq !== s.country
        ? "office"
        : workplace(job, s.company);
  if (
    a < 18 ||
    (a < 27 &&
      (me.education?.since ?? 0) >= me.born + 16 &&
      !["graduate", "work"].includes(track))
  ) {
    if (quarter === 2) return a < 13 ? "yard" : "library";
    if (track === "trade" || track === "work") return "workshop";
    if (formal)
      return ["university", "parttime", "bridge"].includes(track)
        ? "library"
        : "classroom";
    return track === "home" ? "kitchen" : a < 12 ? "yard" : "library";
  }
  if (a >= 63) return quarter === 1 ? "kitchen" : "garden";
  if (quarter === 2) return "garden";
  if (s.directions?.includes("art")) return "studio";
  if (s.directions?.includes("craft")) return "workshop";
  return quarter === 1 ? "library" : "kitchen";
}
export function routineCast(s, place) {
  const me = player(s),
    a = age(s),
    g = closePeople(s),
    contacts = me.studyContacts ?? {};
  const alive = (ids) =>
    ids.map((id) => s.people[id]).filter((p) => p?.died === null);
  const sameTown = (p) =>
    (!p.birthplace || p.birthplace === s.country) &&
    (!p.birthCity || p.birthCity === s.city?.name);
  const teachers = alive([contacts.mentor]),
    classmates = alive([contacts.class, contacts.evening, contacts.campus])
      .reverse()
      .filter(sameTown);
  const homeParents = a < 18 || s.housing === "family" ? g.parents : [],
    mate = me.union === "dating" ? [] : g.partner;
  const homeKids = g.kids.filter((p) => age(s, p) < 18);
  let group;
  if (place === "nursery" || (place === "yard" && a < 6))
    group = [...homeParents, ...g.siblings, ...g.grandparents.filter(sameTown)];
  else if (place === "classroom" || place === "library")
    group = [
      ...classmates,
      ...g.friends.filter(sameTown).filter((p) => age(s, p) < a + 12),
    ];
  else if (
    ["office", "lab", "bakery", "studio", "workshop", "field"].includes(place)
  ) {
    const job = currentJob(s);
    if (!job && s.company?.level && s.company.hq && s.company.hq !== s.country)
      return [];
    if (job || s.company?.level || s.career === "politics") {
      const team = job?.employer ?? s.company?.name ?? "Совет",
        from = job?.hiredYear ?? s.company?.opened ?? s.year;
      let seed = 7;
      for (const c of team)
        seed = (Math.imul(seed, 31) + c.charCodeAt(0)) >>> 0;
      const tenure = Math.max(0, s.year - from);
      const cohort = Math.floor(tenure / 18);
      return [0, 1].map((i) => ({
        seed: seed + i * 279 + cohort * 1877,
        age: 25 + ((seed + i * 11) % 19) + (tenure % 18),
        gender: (seed + i) % 2 ? "m" : "f",
        role: "Коллега",
      }));
    }
    group = [...teachers.filter(sameTown), ...g.friends.filter(sameTown)];
  } else if (place === "shelter")
    group = g.friends.filter(sameTown).slice(0, 1);
  else if (a < 18)
    group = [
      ...g.siblings,
      ...g.friends.filter(sameTown),
      ...homeParents,
      ...g.grandparents.filter(sameTown),
    ];
  else if (a >= 63)
    group =
      place === "garden"
        ? [
            ...g.grandkids.filter(sameTown),
            ...g.partner,
            ...g.friends.filter(sameTown),
            ...g.kids.filter(sameTown),
          ]
        : [
            ...mate,
            ...homeKids,
            ...g.grandkids.filter(sameTown),
            ...homeParents,
          ];
  else
    group =
      place === "kitchen"
        ? [...mate, ...homeKids, ...homeParents]
        : [
            ...homeKids,
            ...g.partner,
            ...g.friends.filter(sameTown),
            ...homeParents,
          ];
  const size = place === "street" || place === "yard" ? 3 : 2;
  const cast = [...new Set(group)].slice(0, size).map((p) => ({
    id: p.id,
    name: p.name,
    seed: p.seed,
    age: age(s, p),
    gender: p.gender,
    role: relationship(s, p),
  }));
  if (place === "classroom" && cast.length < 2) {
    const seed = (me.seed ^ (me.education?.since ?? me.born)) >>> 0;
    cast.push({
      seed,
      age: 32 + (seed % 20),
      gender: seed % 2 ? "m" : "f",
      role: "Преподаватель",
    });
  }
  return cast;
}
