import type { ButtonHTMLAttributes } from "react";

type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
};

type ButtonSize = "sm" | "md" | "lg";

const variants: Record<ButtonVariant, string> = {
  primary: "bg-accent text-bg hover:brightness-95",
  secondary: "border border-border bg-surface-2 text-primary hover:border-secondary",
  ghost: "text-secondary hover:text-primary",
  danger: "bg-danger text-danger-foreground hover:brightness-95",
};

const sizes: Record<ButtonSize, string> = {
  sm: "h-10 px-3 text-sm after:absolute after:-inset-y-0.5 after:inset-x-0",
  md: "h-11 px-4 text-sm",
  lg: "h-12 px-5 text-[15px]",
};

export function buttonStyles(variant: ButtonVariant = "primary", size: ButtonSize = "md", className = "") {
  return `relative inline-flex shrink-0 items-center justify-center rounded-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bg active:brightness-90 disabled:pointer-events-none disabled:opacity-50 ${sizes[size]} ${variants[variant]} ${className}`.trim();
}

export default function Button({ className = "", variant = "primary", size = "md", type = "button", ...props }: ButtonProps) {
  return <button className={buttonStyles(variant, size, className)} type={type} {...props} />;
}
