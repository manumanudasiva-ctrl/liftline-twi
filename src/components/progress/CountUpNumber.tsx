"use client";

import { useEffect, useState } from "react";

type CountUpNumberProps = {
  value: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  className?: string;
};

export default function CountUpNumber({ value, decimals = 0, prefix = "", suffix = "", className }: CountUpNumberProps) {
  // Render the real value on the server so no-JS, screen readers and reduced-motion users never see 0.
  const [displayValue, setDisplayValue] = useState(value);

  useEffect(() => {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion || value === 0) {
      setDisplayValue(value);
      return;
    }

    setDisplayValue(0);
    const start = performance.now();
    let frame = 0;
    const duration = 700;

    const tick = (now: number) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - (1 - progress) ** 3;
      setDisplayValue(value * eased);
      if (progress < 1) frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value]);

  return <span className={`tabular-nums ${className ?? ""}`} data-testid="stat-countup">{prefix}{displayValue.toFixed(decimals)}{suffix}</span>;
}
