import { useRef, useState, type PointerEvent } from "react";

type Drag = {
  x: number;
  y: number;
  width: number;
  offset: number;
  pointer: number;
};
const motionAllowed = () =>
  !matchMedia("(prefers-reduced-motion: reduce)").matches;

// The active photo and its neighbour move as one strip, including at the wrap-around.
// Dragging writes one transform per pointer event and never re-renders the garage.
export function useCarSwipe(count: number, tap: () => void) {
  const [angle, turn] = useState(0);
  const index = angle % count;
  const strip = useRef<HTMLDivElement>(null);
  const drag = useRef<Drag | null>(null);
  const snap = useRef<Animation | undefined>(undefined);

  function neighbour(i: number, side: number) {
    const row = strip.current!;
    row.querySelector("[data-side]")?.removeAttribute("data-side");
    row.children[i].setAttribute("data-side", side > 0 ? "right" : "left");
  }
  function step(direction = 1) {
    const row = strip.current!;
    const offset = drag.current?.offset ?? 0;
    drag.current = null;
    snap.current?.cancel();
    row.style.transform = "";
    if (direction) {
      neighbour(index, -direction);
      turn((index + direction + count) % count);
    }
    const distance = direction + offset;
    if (!distance || !motionAllowed()) return;
    snap.current = row.animate(
      [
        { transform: "translateX(" + distance * 100 + "%)" },
        { transform: "translateX(0)" },
      ],
      {
        duration: direction ? 240 + 100 * Math.abs(distance) : 180,
        easing: "cubic-bezier(.2,.82,.22,1)",
      },
    );
  }
  function onPointerDown(e: PointerEvent<HTMLDivElement>) {
    if (!e.isPrimary || e.button !== 0) return;
    drag.current = {
      x: e.clientX,
      y: e.clientY,
      width: e.currentTarget.clientWidth,
      offset: 0,
      pointer: e.pointerId,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function onPointerMove(e: PointerEvent<HTMLDivElement>) {
    const g = drag.current;
    if (!g || g.pointer !== e.pointerId) return;
    const dx = e.clientX - g.x;
    if (
      !g.offset &&
      (Math.abs(dx) < 6 ||
        Math.abs(dx) < Math.abs(e.clientY - g.y) ||
        !motionAllowed())
    )
      return;
    if (!g.offset || dx * g.offset <= 0) {
      snap.current?.cancel();
      const direction = dx < 0 ? 1 : -1;
      neighbour((index + direction + count) % count, direction);
    }
    g.offset = Math.max(-1, Math.min(1, dx / g.width));
    strip.current!.style.transform = "translateX(" + g.offset * 100 + "%)";
  }
  function onPointerUp(e: PointerEvent<HTMLDivElement>) {
    const g = drag.current;
    if (!g || g.pointer !== e.pointerId) return;
    const dx = e.clientX - g.x,
      dy = Math.abs(e.clientY - g.y);
    if (Math.abs(dx) > Math.max(32, dy)) step(dx < 0 ? 1 : -1);
    else if (g.offset) step(0);
    else {
      drag.current = null;
      if (Math.abs(dx) < 9 && dy < 9) tap();
    }
  }
  function cancel(e: PointerEvent<HTMLDivElement>) {
    if (drag.current?.pointer === e.pointerId) step(0);
  }
  return {
    index,
    step,
    strip,
    gestures: {
      onPointerDown,
      onPointerMove,
      onPointerUp,
      onPointerCancel: cancel,
      onLostPointerCapture: cancel,
    },
  };
}
