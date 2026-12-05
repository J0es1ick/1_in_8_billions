// Source: Bank of Russia official daily rates. See CURRENCIES.md.
export const FX_DATE = "2026-11-28";

// Code, published nominal, RUB value for that nominal.
const quotations = [
  ["AED", 1, 22.4025],
  ["AMD", 100, 22.8461],
  ["AUD", 1, 54.8022],
  ["AZN", 1, 48.396],
  ["BDT", 100, 65.8026],
  ["BHD", 1, 218.7644],
  ["BOB", 10, 69.4289],
  ["BRL", 1, 14.3226],
  ["BYN", 1, 27.3651],
  ["CAD", 1, 57.764],
  ["CHF", 1, 98.46],
  ["CNY", 1, 12.327],
  ["CUP", 10, 34.2805],
  ["CZK", 10, 36.922],
  ["DKK", 1, 12.0818],
  ["DZD", 100, 60.032],
  ["EGP", 10, 15.0023],
  ["ETB", 100, 50.9575],
  ["EUR", 1, 90.2948],
  ["GBP", 1, 107.8602],
  ["GEL", 1, 31.7449],
  ["HKD", 1, 10.5088],
  ["HUF", 100, 24.3946],
  ["IDR", 10000, 44.738],
  ["INR", 100, 88.5478],
  ["IRR", 1000000, 42.1727],
  ["JPY", 100, 51.6337],
  ["KGS", 100, 94.0803],
  ["KRW", 1000, 61.2744],
  ["KZT", 100, 17.9303],
  ["MDL", 10, 44.8267],
  ["MMK", 1000, 39.1777],
  ["MNT", 1000, 22.7948],
  ["NGN", 1000, 59.2794],
  ["NOK", 10, 84.2462],
  ["NZD", 1, 44.9417],
  ["OMR", 1, 213.9745],
  ["PLN", 1, 20.1878],
  ["QAR", 1, 22.6025],
  ["RON", 1, 16.879],
  ["RSD", 100, 76.7885],
  ["SAR", 1, 21.9395],
  ["SEK", 10, 80.6024],
  ["SGD", 1, 63.8024],
  ["THB", 10, 24.2158],
  ["TJS", 10, 88.7483],
  ["TMT", 1, 23.5066],
  ["TRY", 10, 16.2492],
  ["UAH", 10, 18.2398],
  ["USD", 1, 82.2732],
  ["UZS", 10000, 68.46],
  ["VND", 10000, 32.0291],
  ["ZAR", 10, 47.4077],
  ["RUB", 1, 1],
];

const usd = quotations.find(([code]) => code === "USD");
const rublesPerDollar = usd[2] / usd[1];
const names = new Intl.DisplayNames("ru", { type: "currency" });
export const CURRENCIES = quotations.map(([code, nominal, rubles]) => {
  const label = names.of(code) ?? code;
  return {
    code,
    name: label.charAt(0).toLocaleUpperCase("ru") + label.slice(1),
    perUSD: (rublesPerDollar * nominal) / rubles,
  };
});
