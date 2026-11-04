import Image from "next/image";
import { initials } from "@/lib/initials";

type AvatarProps = {
  name: string;
  src?: string | null;
  size?: 28 | 40 | 64;
  className?: string;
};

const sizeStyles = {
  28: "h-7 w-7 text-[10px]",
  40: "h-10 w-10 text-sm",
  64: "h-16 w-16 text-xl",
} as const;

export default function Avatar({ name, src, size = 40, className = "" }: AvatarProps) {
  return (
    <div
      className={`relative flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-border bg-surface-2 font-bold text-primary ${sizeStyles[size]} ${className}`}
      aria-label={`${name} profile photo`}
    >
      {src ? <Image className="object-cover" src={src} alt="" fill sizes={`${size}px`} /> : initials(name)}
    </div>
  );
}
