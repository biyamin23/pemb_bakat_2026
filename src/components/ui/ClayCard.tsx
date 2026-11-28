import type { ComponentPropsWithoutRef, ElementType } from "react";
import { cn } from "@/lib/utils/cn";

type ClayCardProps<T extends ElementType> = {
  as?: T;
  padded?: boolean;
} & Omit<ComponentPropsWithoutRef<T>, "as">;

/** Raised clay surface. Use `as="section"` or `as="article"` for semantic wrappers. */
export function ClayCard<T extends ElementType = "div">({
  as,
  padded = true,
  className,
  ...props
}: ClayCardProps<T>) {
  const Component = as ?? "div";
  return <Component className={cn("clay-card", padded && "p-5", className)} {...props} />;
}
