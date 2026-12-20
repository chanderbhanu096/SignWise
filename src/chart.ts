import type { Analysis, MoneyItemSchema } from "./types";
import type { z } from "zod";

type MoneyItem = z.infer<typeof MoneyItemSchema>;

export const CHART_MONTHS = 12;

/** Which bar a one-off payment is drawn on, and what the caption may claim. */
export type ChartPlan = {
  /** Per-month extra on top of the recurring amount; CHART_MONTHS entries. */
  bump: number[];
  /**
   * The caption the chart has earned. "deposit" names the month it actually
   * falls in, because a deposit is not always due at the start.
   */
  note: { kind: "bonus" } | { kind: "deposit"; month: number } | null;
  /**
   * Payments with an amount but no stated month. These are NOT drawn: putting
   * them on a bar would be a claim about timing the contract never made. They
   * are disclosed under the chart instead, and stay in the list above it.
   */
  unplaced: MoneyItem[];
};

const MONTH_NAMES = [
  "Januar|January|Jan", "Februar|February|Feb", "März|March|Mär|Mar", "April|Apr", "Mai|May", "Juni|June|Jun",
  "Juli|July|Jul", "August|Aug", "September|Sept|Sep", "Oktober|October|Okt|Oct", "November|Nov", "Dezember|December|Dez|Dec",
];

/** The one calendar month (0-11) a text names after `before`; null when it names none or several. */
function onlyMonth(text: string, before = ""): number | null {
  // Case-sensitive, so the verb in "the employer may pay" is not the month of May.
  const hits = MONTH_NAMES.flatMap((names, i) =>
    new RegExp(`(?<!\\p{L})${before}(?:${names})(?=gehalt|lohn|abrechnung|s?(?!\\p{L}))`, "u").test(text) ? [i] : []);
  return hits.length === 1 ? hits[0] : null;
}

/**
 * First day of the month the contract starts in, read from the start date the
 * page already shows. Null when there is none, or when two entries disagree:
 * the chart then counts months instead of naming them.
 */
export function contractStart(glance: Analysis["glance"]): Date | null {
  const starts = new Set<number>();
  for (const { key, value } of glance) {
    if (!/beginn|start|commence|eintritt/i.test(key)) continue;
    const iso = value.match(/\b(\d{4})-(\d{2})-\d{2}\b/);
    const dotted = value.match(/\b\d{1,2}\.\s?(\d{1,2})\.\s?(\d{4})\b/);
    const month = iso ? Number(iso[2]) - 1 : dotted ? Number(dotted[1]) - 1 : onlyMonth(value);
    const year = Number(iso?.[1] ?? dotted?.[2] ?? value.match(/\b20\d{2}\b/)?.[0]);
    if (year && month != null && month >= 0 && month < 12) starts.add(Date.UTC(year, month, 1));
  }
  return starts.size === 1 ? new Date([...starts][0]) : null;
}

/**
 * The contract month a payment is due in. Counting from the start date to "im
 * Juni" is arithmetic, so when the clause names its one month the count is done
 * here and not taken from the model. Without a start date it cannot be done.
 */
export function dueMonth(it: MoneyItem, quote: string | undefined, start: Date | null): number | null {
  if (it.timingMonth == null) return null;
  const named = onlyMonth(quote ?? "", "(?:[Ii][mn]|[Mm]it de[mr]|[Ww]ith the|Anfang|Mitte|Ende|[Ee]nd of)\\s+(?:Monat\\s+)?");
  if (named == null) return it.timingMonth;
  return start ? (named - start.getUTCMonth() + CHART_MONTHS) % CHART_MONTHS : null;
}

export function chartPlan(
  items: MoneyItem[],
  income: boolean,
  due: (it: MoneyItem) => number | null = (it) => it.timingMonth ?? null,
): ChartPlan {
  const withAmount = items.filter((it): it is MoneyItem & { amount: number } => it.amount != null);
  const placed = withAmount.flatMap((it) => {
    if (it.installments) {
      const total = it.installments.reduce((sum, payment) => sum + payment.amount, 0);
      if (Math.abs(total - it.amount) > 0.000001 ||
          new Set(it.installments.map((payment) => payment.month)).size !== it.installments.length) return [];
      return it.installments.map(({ month, amount }) => ({ it, month, amount }));
    }
    const month = due(it);
    return month == null ? [] : [{ it, month, amount: it.amount }];
  });

  const bump = Array(CHART_MONTHS).fill(0);
  for (const o of placed) bump[o.month] += o.amount;

  const deposits = placed.filter((o) => o.it.kind === "deposit");
  const note: ChartPlan["note"] = income && placed.some(({ it }) => it.kind === "bonus" || it.kind === "holiday_pay")
    ? { kind: "bonus" }
    : deposits.length === 1
      ? { kind: "deposit", month: deposits[0].month }
      : null;

  const plotted = new Set(placed.map(({ it }) => it));
  return { bump, note, unplaced: withAmount.filter((it) => !plotted.has(it)) };
}
