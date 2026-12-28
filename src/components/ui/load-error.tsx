import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";

/** For a list that failed to load, so it can't be mistaken for an empty one. */
export function LoadError({
  what,
  reason,
  onRetry,
}: {
  what: string;
  reason: string;
  onRetry: () => void;
}) {
  return (
    <div role="alert">
      <EmptyState
        title={`Couldn't load ${what}`}
        description={reason}
        action={
          <Button type="button" variant="secondary" className="h-11" onClick={onRetry}>
            Try again
          </Button>
        }
      />
    </div>
  );
}
