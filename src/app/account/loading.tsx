import { LoadingState } from "@/components/shared/status";
import { getRequestMessages } from "@/lib/i18n/server";

export default async function Loading() {
  const { messages } = await getRequestMessages();
  return (
    <div className="mx-auto w-full max-w-2xl">
      <LoadingState label={messages.loadingAccount} messages={messages} />
    </div>
  );
}
