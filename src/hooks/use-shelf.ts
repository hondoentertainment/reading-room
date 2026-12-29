"use client";

import { useCallback, useSyncExternalStore } from "react";
import { emptyShelf } from "@/lib/shelf";
import { SHELF_KEY, loadShelf, saveShelf } from "@/lib/storage";
import type { ShelfState } from "@/lib/types";

type ShelfSnapshot = {
  state: ShelfState;
  ready: boolean;
  error: string | null;
};

const serverSnapshot: ShelfSnapshot = {
  state: emptyShelf(),
  ready: false,
  error: null,
};

let snapshot: ShelfSnapshot = serverSnapshot;
const listeners = new Set<() => void>();

function emit() {
  for (const listener of listeners) listener();
}

function readClientSnapshot(): ShelfSnapshot {
  if (snapshot.ready) return snapshot;
  const loaded = loadShelf();
  snapshot = {
    state: loaded.state,
    ready: true,
    error: loaded.ok ? null : loaded.error,
  };
  return snapshot;
}

/** Another tab saved the shelf. Read it again so this tab does not write old notes over new ones. */
function onStorage(event: StorageEvent) {
  if (event.key !== SHELF_KEY && event.key !== null) return;
  snapshot = serverSnapshot;
  emit();
}

function subscribe(listener: () => void) {
  if (listeners.size === 0) window.addEventListener("storage", onStorage);
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) window.removeEventListener("storage", onStorage);
  };
}

function getSnapshot() {
  return readClientSnapshot();
}

export function useShelf() {
  const current = useSyncExternalStore(subscribe, getSnapshot, () => serverSnapshot);

  const commit = useCallback((updater: (current: ShelfState) => ShelfState) => {
    const base = readClientSnapshot().state;
    const next = updater(base);
    const saved = saveShelf(next);
    snapshot = saved.ok
      ? { state: next, ready: true, error: null }
      : { state: base, ready: true, error: saved.error };
    emit();
  }, []);

  const replace = useCallback(
    (next: ShelfState) => {
      commit(() => next);
    },
    [commit],
  );

  return {
    state: current.state,
    ready: current.ready,
    error: current.error,
    commit,
    replace,
  };
}
