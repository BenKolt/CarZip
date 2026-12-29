import { useLayoutEffect, useRef } from "react";
import { fmt } from "../domain/garage";

// Roll only changed positions, keeping the grouping and the exact reading in the DOM.
export function Mileage({ km }: { km: number }) {
  const value = fmt(km);
  const number = useRef<HTMLSpanElement>(null);
  const prior = useRef(km);
  useLayoutEffect(() => {
    const old = prior.current;
    prior.current = km;
    if (km === old || matchMedia("(prefers-reduced-motion: reduce)").matches)
      return;
    const before = fmt(old).padStart(value.length).slice(-value.length);
    const digits = number.current!.children;
    for (let i = 0; i < digits.length; i++) {
      if (value[i] === before[i] || !/\d/.test(value[i])) continue;
      const digit = digits[i] as HTMLElement;
      digit.dataset.prior = before[i];
      digit.classList.toggle("reverse", old > km);
      digit.animate(
        [
          { transform: "translateY(" + (old > km ? "-" : "") + "100%)" },
          { transform: "translateY(0)" },
        ],
        {
          duration: 310,
          delay: Math.min(5, value.length - 1 - i) * 26 + 100,
          easing: "cubic-bezier(.2,.8,.24,1)",
          fill: "backwards",
        },
      );
    }
  }, [km, value]);
  return (
    <span ref={number} className="odometer">
      {Array.from(value, (character, i) => (
        <span key={value.length - i}>{character}</span>
      ))}
    </span>
  );
}
