import { countrySocial } from "./social.js";
import { COUNTRIES } from "./countries.js";
// Editorial notes are attached to specific events. Dates describe our world in every era.
export function worldFact(id) {
  if (typeof id !== "string") return null;
  if (!id.startsWith("school:"))
    return Object.hasOwn(WORLD_FACTS, id) ? WORLD_FACTS[id] : null;
  const [, code, era] = id.split(":"),
    c = COUNTRIES.find((x) => x.code === code);
  if (!c) return null;
  const d = countrySocial(code, era);
  if (!Number.isFinite(d.school)) return null;
  return {
    text:
      c.name +
      ", " +
      d.years.school +
      " год. Валовой охват средним образованием составлял " +
      d.school.toLocaleString("ru", { maximumFractionDigits: 1 }) +
      "%. Учитываются ученики любого возраста, поэтому показатель может превышать 100%.",
    source: "Всемирный банк · Охват средним образованием",
    url: "https://data.worldbank.org/indicator/SE.SEC.ENRR?locations=" + c.iso2,
  };
}
export const WORLD_FACTS = {
  gambling: {
    text: "ВОЗ относит добровольное самоисключение и заранее установленные ограничения к мерам снижения вреда от азартных игр.",
    source: "ВОЗ · Азартные игры",
    url: "https://www.who.int/news-room/fact-sheets/detail/gambling",
  },
  play: {
    text: "ЮНИСЕФ рассказывает, как в первые годы жизни ребёнок осваивает общение через простые игры со взрослым, например через обмен звуками и жестами.",
    source: "ЮНИСЕФ · Игра и развитие",
    url: "https://www.unicef.org/parenting/child-care/science-of-play",
  },
  stories: {
    text: "ЮНЕСКО относит к устным традициям даже загадки, колыбельные и считалки. Через них люди передают общие воспоминания и знания.",
    source: "ЮНЕСКО · Устные традиции",
    url: "https://ich.unesco.org/en/intangible-cultural-heritage-00053",
  },
  craft: {
    text: "Когда ЮНЕСКО говорит о сохранении ремесла, в центре внимания оказываются знания и умения мастера. Поэтому обучение следующего поколения входит в охрану наследия.",
    source: "ЮНЕСКО · Традиционные ремёсла",
    url: "https://ich.unesco.org/en/traditional-craftsmanship-00057",
  },
  library: {
    text: "В манифесте ИФЛА и ЮНЕСКО 2022 года среди задач публичных библиотек названы обучение в любом возрасте и свободный доступ к информации.",
    source: "ИФЛА и ЮНЕСКО · Манифест 2022 года",
    url: "https://www.ifla.org/public-library-manifesto/",
  },
  care: {
    text: "В докладе МОТ 2018 года по данным из 64 стран ежедневный объём неоплачиваемого домашнего труда и ухода оценивался в 16,4 млрд часов.",
    source: "МОТ · Доклад о труде по уходу, 2018",
    url: "https://www.ilo.org/sites/default/files/wcmsp5/groups/public/%40dgreports/%40dcomm/%40publ/documents/publication/wcms_633135.pdf",
  },
  connection: {
    text: "По мировой оценке ВОЗ, опубликованной в 2025 году, одиночество испытывал примерно каждый шестой человек. Оно встречается у людей разных возрастов.",
    source: "ВОЗ · Социальные связи",
    url: "https://www.who.int/teams/social-determinants-of-health/demographic-change-and-healthy-ageing/social-isolation-and-loneliness",
  },
};
