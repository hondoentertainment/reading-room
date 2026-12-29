"use client";

import { buttonVariants } from "@/components/ui/button";
import { bookmarklet } from "@/lib/quick-save";

export function QuickSave() {
  return (
    <details className="mt-10 rounded-2xl border border-border bg-card/70 px-4 py-3">
      <summary className="cursor-pointer text-sm font-medium">Save from any page</summary>
      <p className="mt-3 max-w-prose text-sm leading-6 text-muted-foreground">
        Drag this button to your bookmarks bar. On an essay you want to keep, choose the bookmark, and
        this form opens with the link, title and author the page gives. Check them, then save.
      </p>
      <a
        // React blocks javascript: links in props, so the address is set on the element.
        ref={(link) => link?.setAttribute("href", bookmarklet(window.location.origin))}
        onClick={(event) => event.preventDefault()}
        className={`${buttonVariants({ variant: "outline" })} mt-3 cursor-grab`}
      >
        Save to Reading Room
      </a>
    </details>
  );
}
