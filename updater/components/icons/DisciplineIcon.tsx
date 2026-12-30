import { IconFallback } from "./IconFallback";
import { resolveDisciplineIcon } from "./IconRegistry";

interface DisciplineIconProps {
  name?: string | null;
  slug?: string;
  size?: number;
  className?: string;
  label?: string;
  decorative?: boolean;
}

export function DisciplineIcon({
  name,
  slug,
  size = 24,
  className,
  label,
  decorative = true,
}: DisciplineIconProps) {
  const iconName = name ?? "";
  const resolved = resolveDisciplineIcon(iconName, slug);
  if (resolved.isFallback) {
    return (
      <IconFallback
        size={size}
        className={className}
        label={label ?? (iconName || "Discipline icon")}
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
