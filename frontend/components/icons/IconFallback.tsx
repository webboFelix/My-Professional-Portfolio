import { Layers3 } from "lucide-react";

interface IconFallbackProps {
  size?: number;
  className?: string;
  label?: string;
  decorative?: boolean;
}

export function IconFallback({
  size = 18,
  className,
  label = "Unmapped icon",
  decorative = true,
}: IconFallbackProps) {
  return (
    <Layers3
      size={size}
      className={className}
      color="#A78BFA"
      aria-hidden={decorative ? true : undefined}
      aria-label={decorative ? undefined : label}
      role={decorative ? undefined : "img"}
      focusable="false"
    />
  );
}
