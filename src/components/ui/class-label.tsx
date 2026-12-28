import { classColor } from "@/lib/class-colors";
import { cn } from "@/lib/utils";

/** Class name with a dot in that class's colour. */
export function ClassLabel({ name, className }: { name: string; className?: string }) {
  const color = classColor(name);
  return (
    <span className={cn("inline-flex items-center gap-1.5 font-medium", color.text, className)}>
      <span className={cn("h-2.5 w-2.5 shrink-0 rounded-full", color.bg)} aria-hidden />
      {name}
    </span>
  );
}
