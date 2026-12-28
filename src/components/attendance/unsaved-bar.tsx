import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { FailedSave } from "@/hooks/use-attendance-saves";
import { formatShortDate } from "@/lib/utils";

/** Stays on screen, because the child may have been scrolled or searched away. */
export function UnsavedBar({
  failed,
  today,
  onRetry,
  onDismiss,
}: {
  failed: FailedSave[];
  today: string;
  onRetry: () => void;
  onDismiss: () => void;
}) {
  if (failed.length === 0) return null;

  const names = failed.map(({ student, date }) =>
    date === today ? student.name : `${student.name} (${formatShortDate(date)})`,
  );

  return (
    <>
      <div className="h-24" aria-hidden />
      <div
        role="alert"
        className="fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-40 border-t border-red-200 bg-absent px-4 py-3 md:bottom-0"
      >
        <div className="mx-auto flex max-w-4xl items-center gap-2">
          <p className="line-clamp-3 min-w-0 flex-1 text-sm text-dark-red">
            <span className="font-semibold">Not saved:</span> {names.join(", ")}
          </p>
          <Button type="button" className="h-11 shrink-0" onClick={onRetry}>
            Try again
          </Button>
          <button
            type="button"
            aria-label="Dismiss"
            className="flex h-11 w-11 shrink-0 items-center justify-center text-dark-red"
            onClick={onDismiss}
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>
    </>
  );
}
