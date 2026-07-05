import { Circle, CheckCircle2 } from "lucide-react";
import { cx } from "../lib/utils";

interface StatusIconProps {
  completed: boolean;
  className?: string;
}

/**
 * Round icon showing task status — empty (active) or a green checkmark (completed).
 * Used in both the group header and each task row for consistent coloring.
 */
export function StatusIcon({ completed, className }: StatusIconProps) {
  if (completed) {
    return <CheckCircle2 className={cx("text-[var(--color-success)]", className)} />;
  }
  return <Circle className={cx("text-[var(--color-text-tertiary)]", className)} />;
}
