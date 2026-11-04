import type { ButtonHTMLAttributes } from "react";

type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
};

const variants: Record<ButtonVariant, string> = {
  primary: "bg-accent text-bg hover:opacity-90",
  secondary: "border border-border bg-surface text-primary hover:border-secondary hover:bg-surface-2",
  ghost: "text-secondary hover:bg-surface-2 hover:text-primary",
  danger: "border border-border text-muted hover:border-warning hover:text-warning",
};

export function buttonStyles(variant: ButtonVariant = "primary", className = "") {
  return `inline-flex min-h-11 items-center justify-center rounded-xl px-4 py-2 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bg disabled:cursor-not-allowed disabled:opacity-60 ${variants[variant]} ${className}`.trim();
}

export default function Button({ className = "", variant = "primary", type = "button", ...props }: ButtonProps) {
  return <button className={buttonStyles(variant, className)} type={type} {...props} />;
}
