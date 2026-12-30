import { IconFallback } from "./IconFallback";
import { resolveIcon } from "./IconRegistry";

interface TechnologyIconProps {
  name: string;
  size?: number;
  className?: string;
  label?: string;
  decorative?: boolean;
}

export function TechnologyIcon({
  name,
  size = 18,
  className,
  label,
  decorative = true,
}: TechnologyIconProps) {
  const resolved = resolveIcon(name);
  if (resolved.isFallback) {
    return (
      <IconFallback
        size={size}
        className={className}
        label={label ?? name}
        decorative={decorative}
      />
    );
  }

  const Icon = resolved.Component;
  const darkBrand = ["#000000", "#181717", "#293239"].includes(
    resolved.definition.color.toUpperCase(),
  );

  return (
    <Icon
      size={size}
      color={resolved.definition.color}
      className={className}
      style={
        darkBrand
          ? {
              backgroundColor: "#FFFFFF",
              borderRadius: "0.18em",
              padding: Math.max(1, size * 0.08),
            }
          : undefined
      }
      aria-hidden={decorative ? true : undefined}
      aria-label={decorative ? undefined : label ?? resolved.definition.label}
      role={decorative ? undefined : "img"}
      focusable="false"
    />
  );
}
