import { useRef } from 'react';
import type { MouseEvent, PointerEvent } from 'react';

const holdMs = 500;
// A finger drifts a little while holding still; more than this is a scroll or a swipe.
const slopPx = 10;

// iOS Safari fires no contextmenu event on a long press, so a timer stands in for it; contextmenu
// still covers a right click and Android. The click that ends a long press must not also edit.
export function useLongPress(onLongPress: () => void) {
  const timer = useRef<number | undefined>(undefined);
  const start = useRef<{ x: number; y: number } | undefined>(undefined);
  const fired = useRef(false);

  function cancel() {
    window.clearTimeout(timer.current);
    start.current = undefined;
  }

  function fire() {
    cancel();
    if (!fired.current) {
      fired.current = true;
      onLongPress();
    }
  }

  return {
    handlers: {
      onPointerDown: (event: PointerEvent) => {
        fired.current = false;
        if (event.pointerType === 'mouse') {
          return;
        }
        start.current = { x: event.clientX, y: event.clientY };
        timer.current = window.setTimeout(fire, holdMs);
      },
      onPointerMove: (event: PointerEvent) => {
        if (
          start.current &&
          Math.hypot(event.clientX - start.current.x, event.clientY - start.current.y) > slopPx
        ) {
          cancel();
        }
      },
      onPointerUp: cancel,
      onPointerCancel: cancel,
      onContextMenu: (event: MouseEvent) => {
        event.preventDefault();
        fire();
      },
    },
    // True once for the click that ends a long press.
    consumeClick: () => {
      const wasLongPress = fired.current;
      fired.current = false;
      return wasLongPress;
    },
  };
}
