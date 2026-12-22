// Base pay as the posting states it: { min, max, currency, period }, with period hour, week, month or year. Nothing is
// converted for display; only sorting puts US dollar figures on one yearly scale.
const PER_YEAR = { hour: 2080, week: 52, month: 12, year: 1 };
const SYMBOL = { USD: "$", EUR: "€", GBP: "£" };

const rounded = (value) => String(Math.round(value * 10) / 10);
const amount = (value) => {
  if (value >= 5_000_000) return `${rounded(value / 1_000_000)}m`;
  if (value >= 10_000) return `${rounded(value / 1000)}k`;
  return value.toLocaleString("en-US", { minimumFractionDigits: Number.isInteger(value) ? 0 : 2 });
};

/** "$150k to $200k", "$65 an hour", "DKK 475k to 650k"; an empty string when the posting states no pay. */
export function payText(pay) {
  if (!pay) return "";
  const symbol = SYMBOL[pay.currency];
  const one = (value) => `${symbol ?? ""}${amount(value)}`;
  const range = pay.min === pay.max ? one(pay.min) : `${one(pay.min)} to ${one(pay.max)}`;
  const per = { hour: " an hour", week: " a week", month: " a month", year: "" }[pay.period];
  return `${symbol ? "" : `${pay.currency} `}${range}${per}`;
}

/** The midpoint per year in US dollars, for sorting; null for other currencies. */
export const yearlyUsd = (pay) => (pay?.currency === "USD" ? ((pay.min + pay.max) / 2) * PER_YEAR[pay.period] : null);

/** The posting with the highest pay per firm, best first: `rows` are { name, pay }. */
export function highestPay(jobs) {
  const best = new Map();
  for (const { firmName, pay } of jobs) {
    const value = yearlyUsd(pay);
    if (value !== null && value > (yearlyUsd(best.get(firmName)) ?? 0)) best.set(firmName, pay);
  }
  return [...best]
    .map(([name, pay]) => ({ name, pay }))
    .sort((a, b) => yearlyUsd(b.pay) - yearlyUsd(a.pay) || a.name.localeCompare(b.name));
}
