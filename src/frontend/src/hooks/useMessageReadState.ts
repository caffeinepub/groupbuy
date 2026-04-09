import { useCallback, useEffect, useState } from "react";

const LS_KEY = "groupbuy_message_read_state";

function loadFromStorage(): Record<string, boolean> {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, boolean>;
  } catch {
    return {};
  }
}

// Module-level listeners so all hook instances stay in sync
const listeners = new Set<() => void>();

function notifyAll() {
  for (const fn of listeners) fn();
}

export function useMessageReadState() {
  const [readState, setReadState] =
    useState<Record<string, boolean>>(loadFromStorage);

  // Subscribe to cross-instance updates
  useEffect(() => {
    const refresh = () => setReadState(loadFromStorage());
    listeners.add(refresh);
    return () => {
      listeners.delete(refresh);
    };
  }, []);

  const persist = useCallback((next: Record<string, boolean>) => {
    localStorage.setItem(LS_KEY, JSON.stringify(next));
    setReadState(next);
    notifyAll();
  }, []);

  const isRead = useCallback(
    (messageId: string): boolean => {
      return readState[messageId] === true;
    },
    [readState],
  );

  const markAsRead = useCallback(
    (messageId: string) => {
      if (readState[messageId]) return; // already read — no-op
      persist({ ...readState, [messageId]: true });
    },
    [readState, persist],
  );

  const markAllAsRead = useCallback(
    (messageIds: string[]) => {
      const updates: Record<string, boolean> = {};
      for (const id of messageIds) updates[id] = true;
      persist({ ...readState, ...updates });
    },
    [readState, persist],
  );

  const unreadCount = useCallback(
    (messageIds: string[]): number => {
      return messageIds.filter((id) => !readState[id]).length;
    },
    [readState],
  );

  return { isRead, markAsRead, markAllAsRead, unreadCount };
}
