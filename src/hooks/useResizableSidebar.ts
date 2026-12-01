import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";

type ResizableSidebarOptions = {
  storageKey: string;
  initialWidth?: number;
  minWidth?: number;
  maxWidth?: number;
};

function clamp(value: number, minimum: number, maximum: number) {
  return Math.min(maximum, Math.max(minimum, value));
}

export function useResizableSidebar({
  storageKey,
  initialWidth = 280,
  minWidth = 240,
  maxWidth = 420,
}: ResizableSidebarOptions) {
  const [width, setWidth] = useState(() => {
    if (typeof window === "undefined") return initialWidth;
    const stored = Number(window.localStorage.getItem(storageKey));
    return Number.isFinite(stored) && stored > 0
      ? clamp(stored, minWidth, maxWidth)
      : initialWidth;
  });
  const [isResizing, setIsResizing] = useState(false);
  const dragStart = useRef({ x: 0, width: initialWidth });

  const beginResize = useCallback(
    (event: ReactPointerEvent<HTMLElement>) => {
      if (event.button !== 0) return;
      event.preventDefault();
      dragStart.current = { x: event.clientX, width };
      setIsResizing(true);
    },
    [width],
  );

  useEffect(() => {
    if (!isResizing) return;

    const move = (event: PointerEvent) => {
      setWidth(clamp(dragStart.current.width + event.clientX - dragStart.current.x, minWidth, maxWidth));
    };
    const stop = () => setIsResizing(false);

    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", stop, { once: true });
    window.addEventListener("pointercancel", stop, { once: true });
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", stop);
      window.removeEventListener("pointercancel", stop);
    };
  }, [isResizing, minWidth, maxWidth]);

  useEffect(() => {
    if (isResizing || typeof window === "undefined") return;
    window.localStorage.setItem(storageKey, String(Math.round(width)));
  }, [isResizing, storageKey, width]);

  const resetWidth = useCallback(() => setWidth(initialWidth), [initialWidth]);

  return { width, isResizing, beginResize, resetWidth };
}
