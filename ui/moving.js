import { COUNTRIES } from "../data/countries.js";
import {
  PLACES,
  destinations,
  moveQuote,
  placeKind,
  rentFactor,
} from "../game/relocation.js";
import {
  age,
  baseIncome,
  demographics,
  countryOf,
} from "../game/simulation.js";
import { money } from "./money.js";
export function moving(s, draft, { row, esc, btn }) {
  const countries = COUNTRIES.filter(
    (c) => demographics(c, s.era, s.world).births > 0,
  ).sort((a, b) => a.name.localeCompare(b.name, "ru"));
  const country =
    countries.find((c) => c.code === draft.country) ?? countryOf(s);
  const choices = destinations(country.code, draft.type).sort(
    (a, b) => b.population - a.population,
  );
  const city =
    choices.find((c) => c.id === draft.cityId) ??
    choices.find(
      (c) => c.id !== s.city?.id || draft.type !== placeKind(s.city),
    ) ??
    choices[0];
  draft.cityId = city?.id ?? "";
  const quote = moveQuote(s, baseIncome(s), draft);
  const select = (id, label, entries, current) =>
    '<label class="select-field">' +
    label +
    '<select id="' +
    id +
    '">' +
    entries
      .map(
        ([k, v]) =>
          '<option value="' +
          esc(k) +
          '" ' +
          (k === current ? "selected" : "") +
          ">" +
          esc(v) +
          "</option>",
      )
      .join("") +
    "</select></label>";
  const reason =
    age(s) < 18
      ? "Самостоятельный переезд доступен с 18 лет."
      : s.adulthood?.pending
        ? "Сначала решите вопрос о самостоятельной жизни."
        : !quote
          ? "В каталоге страны нет мест этого типа."
          : quote.same
            ? "Вы уже живёте здесь."
            : s.used.includes("move") || s.actionsLeft <= 0
              ? "Для переезда понадобится свободное действие в следующем году."
              : !quote.canPay
                ? "Средств для переезда пока не хватает."
                : "";
  return (
    row(
      "Сейчас",
      esc(
        [s.city?.name, PLACES[placeKind(s.city)], countryOf(s).name].join(
          " · ",
        ),
      ),
    ) +
    select(
      "move-country",
      "Страна назначения",
      countries.map((c) => [c.code, c.name]),
      country.code,
    ) +
    select("move-type", "Тип места", Object.entries(PLACES), draft.type) +
    (draft.type === "metro"
      ? '<p class="field-note">Города с населением от миллиона человек по справочнику игры.</p>'
      : "") +
    (choices.length
      ? select(
          "move-city",
          draft.type === "rural" ? "Окрестности города" : "Город назначения",
          choices.map((c) => [c.id, c.name]),
          draft.cityId,
        )
      : "") +
    (quote
      ? row(
          "Тип переезда",
          quote.abroad ? "В другую страну" : "Внутри страны",
        ) +
        row("Стоимость переезда", money(quote.cost)) +
        row(
          "Ориентир аренды в год",
          money(
            Math.round(
              demographics(country, s.era, s.world).income *
                (s.era === "future" ? 1.65 : 1) *
                0.5 *
                rentFactor(quote.city),
            ),
          ),
        ) +
        (s.homeValue
          ? row("Недвижимость останется в собственности", money(s.homeValue))
          : "") +
        '<p class="field-note">После переезда семья будет снимать жильё.' +
        (quote.abroad && s.contract
          ? " Текущий трудовой договор закончится."
          : quote.abroad && s.career === "politics"
            ? " Политическая должность останется в прежней стране."
            : "") +
        (s.company.level ? " Доля в компании сохранится." : "") +
        "</p>"
      : "") +
    (reason
      ? '<p class="note">' + reason + "</p>"
      : btn("migrate", "", "globe", "Переехать", "primary"))
  );
}
