import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export function EmptyState({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <Card className="text-center">
      <h2 className="text-lg font-semibold">{title}</h2>
      <p className="text-muted mt-2">{description}</p>
    </Card>
  );
}

export function ErrorState({
  title = "Something went wrong.",
  onRetry,
}: {
  title?: string;
  onRetry?: () => void;
}) {
  return (
    <Card role="alert" className="text-center">
      <h2 className="text-lg font-semibold">{title}</h2>
      {onRetry ? (
        <Button className="mt-4" onClick={onRetry}>
          Try again
        </Button>
      ) : null}
    </Card>
  );
}

export function LoadingState({ label = "Loading" }: { label?: string }) {
  return (
    <div aria-busy="true" aria-label={label} className="space-y-3">
      <div className="bg-surface-muted h-8 w-2/3 animate-pulse rounded" />
      <div className="bg-surface-muted h-4 w-full animate-pulse rounded" />
      <div className="bg-surface-muted h-4 w-5/6 animate-pulse rounded" />
    </div>
  );
}
