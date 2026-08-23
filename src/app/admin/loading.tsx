import { LoadingState } from "@/components/shared/status";
import { getRequestMessages } from "@/lib/i18n/server";

export default async function AdminLoading() {
  const { messages } = await getRequestMessages();
  return <LoadingState label={messages.loadingPage} messages={messages} />;
}
