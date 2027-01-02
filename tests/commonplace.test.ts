import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { addDays, dueLines, keptReadings, localDay, reviewLine, searchKept, toMarkdown } from "../src/lib/commonplace";
import { seededReadings } from "../src/lib/readings";
import { addHighlight, defaultEntry, emptyShelf, parseShelf, serializeShelf, withEntry } from "../src/lib/shelf";
import type { Highlight } from "../src/lib/types";

const [one, two] = seededReadings as [(typeof seededReadings)[0], (typeof seededReadings)[0]];
function shelf(first: Highlight[], second: Highlight[] = [], notes = "") {
  const state = withEntry(emptyShelf(), one.id, { ...defaultEntry(one), highlights: first, notes });
  return withEntry(state, two.id, { ...defaultEntry(two), highlights: second });
}

describe("commonplace book", () => {
  it("counts days across months and leap years", () => {
    assert.equal(addDays("2026-12-31", 1), "2027-01-01");
    assert.equal(addDays("2028-02-28", 1), "2028-02-29");
    assert.equal(localDay(new Date(2027, 0, 2, 23, 59)), "2027-01-02");
  });

  it("holds a new line until tomorrow and shows the most overdue first", () => {
    const state = shelf(
      [{ id: "new", text: "n", added: "2027-01-02" }, { id: "later", text: "l", review: { step: 2, due: "2027-01-01" } }],
      [{ id: "old", text: "o" }],
    );
    assert.deepEqual(dueLines(state, "2027-01-02").map((l) => l.highlight.id), ["old", "later"]);
    assert.deepEqual(dueLines(state, "2027-01-03").map((l) => l.highlight.id), ["old", "later", "new"]);
  });

  it("spaces known lines out and resets the others", () => {
    let state = shelf([{ id: "a", text: "a" }]);
    let day = "2027-01-01";
    const gaps: number[] = [];
    for (let i = 0; i < 7; i++) {
      const line = dueLines(state, day)[0]!;
      state = reviewLine(state, line, "keep", day);
      const due = state.entries[one.id]!.highlights[0]!.review!.due;
      gaps.push((Date.parse(due) - Date.parse(day)) / 86400000);
      day = due;
    }
    assert.deepEqual(gaps, [3, 7, 21, 60, 180, 180, 180]);
    state = reviewLine(state, dueLines(state, day)[0]!, "soon", day);
    assert.deepEqual(state.entries[one.id]!.highlights[0]!.review, { step: 0, due: addDays(day, 1) });
  });

  it("keeps review dates in the shelf file, and drops broken ones", () => {
    const good = { id: "a", text: "a", added: "2027-01-01", review: { step: 1, due: "2027-01-04" } };
    const parsed = parseShelf(serializeShelf(shelf([good])));
    assert.ok(parsed.ok);
    assert.deepEqual(parsed.state.entries[one.id]!.highlights, [good]);
    const bad = JSON.stringify(shelf([{ ...good, added: "soon", review: { step: -1, due: "x" } }]));
    const cleaned = parseShelf(bad);
    assert.ok(cleaned.ok);
    assert.deepEqual(cleaned.state.entries[one.id]!.highlights, [{ id: "a", text: "a" }]);
  });

  it("searches lines, notes and authors", () => {
    const kept = keptReadings(shelf([{ id: "a", text: "A quiet harbor" }, { id: "b", text: "Loud" }], [{ id: "c", text: "Else" }], "my note"));
    assert.deepEqual(searchKept(kept, "harbor QUIET").map((k) => k.highlights.map((h) => h.id)), [["a"]]);
    assert.equal(searchKept(kept, "note")[0]?.highlights.length, 0);
    assert.equal(searchKept(kept, two.author)[0]?.highlights.length, two.author === one.author ? 2 : 1);
    assert.equal(searchKept(kept, "zebra").length, 0);
  });

  it("writes Markdown with every line quoted", () => {
    const entry = addHighlight(defaultEntry(one), "first\nsecond", "x", "2027-01-01").entry;
    const text = toMarkdown(keptReadings(withEntry(emptyShelf(), one.id, { ...entry, notes: "A note" })), "2027-01-02");
    assert.match(text, /> first\n> second\n\nA note/);
    assert.ok(text.includes(one.url));
  });
});
