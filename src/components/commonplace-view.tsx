"use client";

import Link from "next/link";
import { useState } from "react";
import { NotesBody } from "@/components/notes-body";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useShelf } from "@/hooks/use-shelf";
import {
  REVIEW_DAYS,
  SITTING,
  dueLines,
  keptReadings,
  localDay,
  reviewLine,
  searchKept,
  toMarkdown,
} from "@/lib/commonplace";

const wrap = "mx-auto w-full max-w-2xl px-4 py-8 sm:px-6 sm:py-12";

export function CommonplaceView() {
  const shelf = useShelf();
  // Notes live in the browser, so the day is only needed, and only read, once the shelf is ready.
  if (!shelf.ready) return <div className="min-h-screen" aria-hidden="true" />;
  return <Book today={localDay(new Date())} shelf={shelf} />;
}

function Book({ today, shelf }: { today: string; shelf: ReturnType<typeof useShelf> }) {
  const [query, setQuery] = useState("");
  const [seen, setSeen] = useState(0);
  const kept = keptReadings(shelf.state);
  const shown = searchKept(kept, query);
  const lineCount = kept.reduce((total, item) => total + item.highlights.length, 0);
  const due = dueLines(shelf.state, today);
  const line = seen < SITTING ? due[0] : undefined;

  function answer(choice: "keep" | "soon") {
    if (!line) return;
    shelf.commit((current) => reviewLine(current, line, choice, today));
    setSeen((n) => n + 1);
  }

  function download() {
    const url = URL.createObjectURL(new Blob([toMarkdown(kept, today)], { type: "text/markdown" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "commonplace-book.md";
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className={wrap}>
      <h1 className="font-display text-4xl tracking-tight sm:text-5xl">Commonplace book</h1>
      <p className="mt-4 font-serif text-lg leading-8 text-muted-foreground">
        Every line and note you have kept, in one place. A few lines come back each day, and the ones you know
        come back less often.
      </p>
      {shelf.error ? (
        <p className="mt-6 rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm" role="alert">
          {shelf.error}
        </p>
      ) : null}

      {kept.length === 0 ? (
        <p className="mt-10 font-serif text-lg leading-8">
          Nothing kept yet. Open a reading, add a line under Highlights, and it will appear here.{" "}
          <Link href="/" className="underline underline-offset-4">
            Go to the shelf
          </Link>
        </p>
      ) : (
        <>
          <section className="mt-10 rounded-2xl border border-primary/40 bg-accent p-5 sm:p-6" aria-labelledby="today">
            <h2 id="today" className="text-xs tracking-[0.18em] text-muted-foreground uppercase">
              {line ? `Worth seeing again · ${Math.min(due.length, SITTING - seen)} today` : "Worth seeing again"}
            </h2>
            <div aria-live="polite">
              {line ? (
                <>
                  <blockquote className="mt-4 font-serif text-2xl leading-snug wrap-break-word italic">
                    {line.highlight.text}
                  </blockquote>
                  <p className="mt-3 text-sm text-muted-foreground">
                    <Link href={`/reading/${line.reading.slug}`} className="underline underline-offset-4">
                      {line.reading.title}
                    </Link>{" "}
                    · {line.reading.author}
                  </p>
                </>
              ) : (
                <p className="mt-3 font-serif text-lg">
                  {seen > 0
                    ? "That’s today’s lines. More will come back tomorrow."
                    : lineCount > 0
                      ? "Nothing is due today. New lines first come back the day after you add them."
                      : "Add a line to any reading and it will come back here."}
                </p>
              )}
            </div>
            {line ? (
              <div className="mt-5 flex flex-wrap gap-2">
                <Button type="button" className="h-11 px-4" onClick={() => answer("keep")}>
                  I know this one
                </Button>
                <Button type="button" variant="outline" className="h-11 px-4" onClick={() => answer("soon")}>
                  Show me tomorrow
                </Button>
              </div>
            ) : null}
          </section>

          <div className="mt-10 flex flex-wrap items-end gap-3">
            <div className="min-w-52 flex-1 space-y-2">
              <Label htmlFor="find">Search what you kept</Label>
              <Input id="find" type="search" className="h-11 md:text-base" value={query} onChange={(event) => setQuery(event.target.value)} />
            </div>
            <Button type="button" variant="outline" className="h-11" onClick={download}>
              Save as Markdown
            </Button>
          </div>
          <p className="mt-3 text-sm text-muted-foreground" role="status">
            {query.trim()
              ? `${shown.length} ${shown.length === 1 ? "reading matches" : "readings match"}`
              : `${lineCount} ${lineCount === 1 ? "line" : "lines"} from ${kept.length} ${kept.length === 1 ? "reading" : "readings"}`}
          </p>

          {shown.map(({ reading, notes, highlights }) => (
            <section key={reading.id} className="mt-10 border-t border-border pt-6">
              <h2 className="font-display text-2xl tracking-tight">
                <Link href={`/reading/${reading.slug}`} className="hover:underline">
                  {reading.title}
                </Link>
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">{reading.author}</p>
              {highlights.map((highlight) => (
                <blockquote
                  key={highlight.id}
                  className="mt-4 border-l-2 border-primary/50 pl-4 font-serif text-lg leading-8 wrap-break-word italic"
                >
                  {highlight.text}
                </blockquote>
              ))}
              {notes ? (
                <div className="mt-4 wrap-break-word">
                  <NotesBody source={notes} />
                </div>
              ) : null}
            </section>
          ))}
          <p className="mt-12 text-sm text-muted-foreground">
            Lines return after {REVIEW_DAYS.slice(0, -1).join(", ")} and {REVIEW_DAYS.at(-1)} days, as long as you
            know them. All of it stays in this browser.
          </p>
        </>
      )}
    </div>
  );
}
