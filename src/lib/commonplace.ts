import { catalog, entryFor, withEntry } from "@/lib/shelf";
import type { Highlight, Reading, ShelfState } from "@/lib/types";

/** Days until a line comes back, each time it is kept. After the last it returns twice a year. */
export const REVIEW_DAYS = [1, 3, 7, 21, 60, 180] as const;
/** A sitting is a few lines, so a long shelf never becomes a chore. */
export const SITTING = 5;

export type KeptLine = { reading: Reading; highlight: Highlight };
export type KeptReading = { reading: Reading; notes: string; highlights: Highlight[] };

/** The reader's own calendar day, as YYYY-MM-DD. */
export function localDay(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function addDays(day: string, days: number): string {
  const [year, month, date] = day.split("-").map(Number);
  return new Date(Date.UTC(year!, month! - 1, date! + days)).toISOString().slice(0, 10);
}

/** Every reading with a note or a highlight, in shelf order. */
export function keptReadings(state: ShelfState): KeptReading[] {
  return catalog(state).flatMap((reading) => {
    const { notes, highlights } = entryFor(reading, state);
    return notes.trim() || highlights.length ? [{ reading, notes: notes.trim(), highlights }] : [];
  });
}

/** Words can match anywhere on the page: the author, the note, or a line. Lines that match come alone. */
export function searchKept(kept: KeptReading[], query: string): KeptReading[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return kept;
  const has = (text: string) => words.every((word) => text.toLowerCase().includes(word));
  return kept.flatMap((item) => {
    if (has(`${item.reading.title} ${item.reading.author}`)) return [item];
    const highlights = item.highlights.filter((highlight) => has(highlight.text));
    const notes = has(item.notes) ? item.notes : "";
    return notes || highlights.length ? [{ ...item, notes, highlights }] : [];
  });
}

/** Lines ready to be seen again, longest overdue first. A new line waits until the day after it was added. */
export function dueLines(state: ShelfState, today: string): KeptLine[] {
  const when = (highlight: Highlight) =>
    highlight.review?.due ?? (highlight.added ? addDays(highlight.added, REVIEW_DAYS[0]) : "");
  return keptReadings(state)
    .flatMap(({ reading, highlights }) => highlights.map((highlight) => ({ reading, highlight })))
    .filter(({ highlight }) => when(highlight) <= today)
    .sort((a, b) => when(a.highlight).localeCompare(when(b.highlight)));
}

/** "Keep" pushes the line further out each time. "Soon" brings it back tomorrow and starts again. */
export function reviewLine(state: ShelfState, line: KeptLine, answer: "keep" | "soon", today: string): ShelfState {
  const entry = entryFor(line.reading, state);
  const highlights = entry.highlights.map((highlight) => {
    if (highlight.id !== line.highlight.id) return highlight;
    const step = answer === "soon" ? 0 : Math.min((highlight.review?.step ?? 0) + 1, REVIEW_DAYS.length - 1);
    return { ...highlight, review: { step, due: addDays(today, REVIEW_DAYS[step]!) } };
  });
  return withEntry(state, line.reading.id, { ...entry, highlights });
}

/** One Markdown file that reads well anywhere, such as Obsidian or a plain text editor. */
export function toMarkdown(kept: KeptReading[], today: string): string {
  const parts = [`# Commonplace book`, `From Kyle's Reading Room, ${today}.`];
  for (const { reading, notes, highlights } of kept) {
    parts.push(`## [${reading.title.replace(/[[\]]/g, "\\$&")}](<${reading.url}>)`);
    parts.push([reading.author, reading.year].filter(Boolean).join(", "));
    for (const highlight of highlights) parts.push(highlight.text.replace(/^/gm, "> "));
    if (notes) parts.push(notes);
  }
  return `${parts.join("\n\n")}\n`;
}
