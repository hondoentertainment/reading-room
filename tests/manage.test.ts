import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { bookmarklet, fieldsFromLink } from "../src/lib/quick-save";
import { addReading, defaultEntry, editReading, emptyShelf, parseShelf, readingInput, removeReading, withEntry } from "../src/lib/shelf";
import { seededReadings } from "../src/lib/readings";
import type { ShelfState } from "../src/lib/types";

function shelfWith(...titles: string[]): ShelfState {
  return titles.reduce<ShelfState>((state, title) => {
    const input = { ...fieldsFromLink(new URLSearchParams()), title, author: "Someone", url: `https://example.com/${title}` };
    const result = addReading(state, input, `id-${title}`);
    assert.ok(result.ok);
    return result.state;
  }, emptyShelf());
}

describe("managing added readings", () => {
  it("edits in place, keeping the address and position", () => {
    const state = shelfWith("One", "Two");
    const first = state.customReadings[0]!;
    const result = editReading(state, first.id, { ...readingInput(first), title: "Better title", minutes: "12" });
    assert.ok(result.ok);
    assert.deepEqual(result.state.customReadings.map((r) => r.title), ["Better title", "Two"]);
    assert.equal(result.state.customReadings[0]?.slug, "one");
    assert.equal(result.state.customReadings[0]?.minutes, 12);
  });

  it("refuses an edit that repeats another link", () => {
    const state = shelfWith("One", "Two");
    const first = state.customReadings[0]!;
    const result = editReading(state, first.id, { ...readingInput(first), url: "https://example.com/Two" });
    assert.ok(!result.ok && result.field === "url");
  });

  it("removes a reading with its notes and leaves the rest", () => {
    let state = shelfWith("One", "Two");
    for (const r of state.customReadings) state = withEntry(state, r.id, { ...defaultEntry(r), notes: r.title });
    const next = removeReading(state, "id-One");
    assert.deepEqual(next.customReadings.map((r) => r.title), ["Two"]);
    assert.deepEqual(Object.keys(next.entries), ["id-Two"]);
  });

  it("still opens a shelf when the app later gains an essay at the same address", () => {
    const state = shelfWith("One");
    const slug = seededReadings[0]!.slug;
    const parsed = parseShelf(JSON.stringify({ ...state, customReadings: [{ ...state.customReadings[0], slug }] }));
    assert.ok(parsed.ok);
    assert.equal(parsed.state.customReadings[0]?.slug, `${slug}-2`);
  });
});

describe("quick save", () => {
  it("fills in only what the link gives, cut to size", () => {
    const fields = fieldsFromLink(new URLSearchParams({ url: " https://a.com/x ", title: "T".repeat(500) }));
    assert.equal(fields.url, "https://a.com/x");
    assert.equal(fields.title.length, 180);
    assert.equal(fields.author, "");
  });

  it("makes a bookmark that is valid code", () => {
    const code = decodeURIComponent(bookmarklet("https://room.example").replace(/^javascript:/, ""));
    assert.doesNotThrow(() => new Function(code));
    assert.match(code, /https:\/\/room\.example\/add\?/);
  });
});
