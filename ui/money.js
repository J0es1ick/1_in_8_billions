import { CURRENCIES, FX_DATE } from "../data/currencies.js";

const quotes = new Map(CURRENCIES.map((q) => [q.code, q]));
const formats = new Map();
const key = "vetvi.currency.v1";
let selected = "USD";
try {
  const saved = globalThis.localStorage?.getItem(key);
  if (quotes.has(saved)) selected = saved;
} catch {}
export function setCurrency(code) {
  if (!quotes.has(code)) return false;
  selected = code;
  try {
    globalThis.localStorage?.setItem(key, code);
  } catch {}
  return true;
}
export function money(value, code = selected) {
  const quote = quotes.get(code) ?? quotes.get("USD"),
    amount = (value ?? 0) * quote.perUSD;
  const compact = Math.abs(amount) >= 1e7,
    formatKey = quote.code + compact;
  if (!formats.has(formatKey))
    formats.set(
      formatKey,
      new Intl.NumberFormat("ru-RU", {
        style: "currency",
        currency: quote.code,
        currencyDisplay: "narrowSymbol",
        notation: compact ? "compact" : "standard",
        maximumFractionDigits: compact ? 2 : 0,
      }),
    );
  return formats.get(formatKey).format(amount);
}
export function salaryMoney(amount, country) {
  return country === "USA" && selected !== "USD"
    ? money(amount) + " (" + Math.round(amount).toLocaleString("ru") + " USD)"
    : money(amount);
}
export function moneyText(text = "") {
  return text.replace(/(-?\d+(?:[\u00a0\u202f ]\d{3})*)\s*\$/g, (_, v) =>
    money(Number(v.replace(/\s/g, ""))),
  );
}
export function currencyField() {
  const first = ["USD", "RUB", "EUR", "GBP", "CNY", "INR", "JPY"];
  const order = (q) =>
    first.includes(q.code) ? first.indexOf(q.code) : first.length;
  const options = [...CURRENCIES].sort(
    (a, b) => order(a) - order(b) || a.name.localeCompare(b.name, "ru"),
  );
  return (
    '<label class="select-field currency-field">Валюта отображения<select data-change="currency">' +
    options
      .map(
        (q) =>
          '<option value="' +
          q.code +
          '" ' +
          (q.code === selected ? "selected" : "") +
          ">" +
          q.code +
          " · " +
          q.name +
          "</option>",
      )
      .join("") +
    "</select></label>"
  );
}
export const rateNote =
  "Курс Банка России на " +
  FX_DATE.split("-").reverse().join(".") +
  ". Один курс для всех игровых эпох.";
