import { Wrench } from "lucide-react";
import { fmt } from "../domain/garage";

// Smooth steps join the actual cumulative daily totals without overshooting between points.
export function ExpenseCurve({ days }: { days: number[] }) {
  const values = [0];
  for (const n of days) values.push(values[values.length - 1] + n);
  const total = values[values.length - 1];
  const height = (n: number) => 54 - (46 * n) / (total || 1);
  let path = "M0 54";
  for (let i = 1; i < values.length; i++) {
    const mid = ((i - 0.5) * 200) / days.length,
      y = height(values[i]);
    path +=
      " C" +
      mid +
      " " +
      height(values[i - 1]) +
      " " +
      mid +
      " " +
      y +
      " " +
      (i * 200) / days.length +
      " " +
      y;
  }
  return (
    <svg
      className="expenseCurve"
      viewBox="0 0 200 68"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="mist" x1="0" x2="0" y1="0" y2="1">
          <stop stopColor="#92acff" stopOpacity=".52" />
          <stop offset="1" stopColor="#92acff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={path + " V68 H0 Z"} fill="url(#mist)" />
      <path
        d={path}
        fill="none"
        stroke="#a1b9ff"
        strokeWidth="2.4"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}
export function ServiceRing({
  left,
  target,
  interval,
  open,
}: {
  left: number;
  target: number;
  interval: number;
  open: () => void;
}) {
  const ratio =
    interval > 0 ? Math.min(1, Math.max(0, 1 - left / interval)) : 0;
  const overdue = target > 0 && left <= 0;
  return (
    <button
      className={"serviceRing glassTile" + (overdue ? " due" : "")}
      onClick={open}
    >
      <span className="dial">
        <svg viewBox="0 0 136 136" className="serviceArc" aria-hidden="true">
          <circle cx="68" cy="68" r="63" stroke="#adc4ff2e" />
          {(ratio > 0 || overdue) && (
            <circle
              cx="68"
              cy="68"
              r="63"
              pathLength="100"
              stroke="currentColor"
              strokeDasharray={100 * (overdue ? 1 : ratio) + " 100"}
              strokeLinecap="round"
              transform="rotate(-90 68 68)"
            />
          )}
        </svg>
        <Wrench />
        <span>
          {target
            ? left < 0
              ? "Просрочено"
              : left === 0
                ? "Пора на ТО"
                : "До ТО"
            : "Карта ТО"}
        </span>
        <strong className={Math.abs(left) > 99999 ? "dense" : ""}>
          {target ? fmt(Math.abs(left)) + " км" : "Настроить"}
        </strong>
      </span>
    </button>
  );
}
