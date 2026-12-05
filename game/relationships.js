export function partnerOf(s, p = s.people[s.active]) {
  const partner = s.people[p.partner];
  return partner?.died === null ? partner : null;
}
export const sharesHome = (p) => p.union !== "dating";
export const married = (p) => p.union === "married";
export function couple(p, q, stage, year) {
  p.partner = q.id;
  q.partner = p.id;
  p.union = q.union = stage;
  if (stage === "married" && year != null) p.weddingYear = q.weddingYear = year;
}
export function partnerRole(me, other) {
  if (married(me)) return other.gender === "f" ? "Жена" : "Муж";
  return other.gender === "f" ? "Партнёрша" : "Партнёр";
}
export function maritalStatus(s, p = s.people[s.active]) {
  const q = s.people[p.partner];
  if (!q) return p.separated ? "В разводе" : "Без пары";
  if (q.died !== null)
    return married(p)
      ? p.gender === "f"
        ? "Вдова"
        : "Вдовец"
      : "Партнёр ушёл из жизни";
  if (married(p)) return "В браке";
  return p.union === "dating" ? "Встречается" : "Живёт с партнёром";
}
export function proposalChance(partner) {
  return Math.max(0.2, Math.min(0.97, (partner.bond - 30) / 65));
}
export function separate(p, q) {
  const spouse = married(p);
  for (const person of [p, q]) {
    const other = person === p ? q : p;
    person.formerPartners ??= [];
    if (!person.formerPartners.includes(other.id))
      person.formerPartners.push(other.id);
    person.partner = null;
    person.union = null;
    delete person.weddingYear;
    person.separated = spouse;
  }
}
