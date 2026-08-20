import { LoadingState } from "@/components/shared/status";

export default function Loading() {
  return (
    <div className="mx-auto w-full max-w-2xl">
      <LoadingState label="Loading account" />
    </div>
  );
}
