import type { HTMLAttributes } from "react";

type CardProps = HTMLAttributes<HTMLDivElement> & {
  as?: "article" | "div" | "section";
  surface?: "default" | "raised";
};

export default function Card({ as: Element = "div", className = "", surface = "default", ...props }: CardProps) {
  const surfaceClass = surface === "raised" ? "bg-surface-2" : "bg-surface";
  return <Element className={`rounded-2xl border border-border ${surfaceClass} p-4 ${className}`.trim()} {...props} />;
}
