import type { InputHTMLAttributes } from "react";

export const inputStyles =
  "mt-2 min-h-11 w-full rounded-xl border border-border bg-bg px-4 text-base text-primary outline-none transition placeholder:text-muted focus:border-accent focus:ring-2 focus:ring-accent";

export default function Input({ className = "", ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={`${inputStyles} ${className}`.trim()} {...props} />;
}
