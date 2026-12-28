import { redirect } from "next/navigation";

export default async function ClaimPage({
  searchParams,
}: {
  searchParams: Promise<{ provider?: string }>;
}) {
  const provider = (await searchParams).provider;
  const valid =
    typeof provider === "string" && /^[0-9a-f-]{36}$/iu.test(provider);
  redirect(
    valid
      ? `/provider/claims?provider=${encodeURIComponent(provider)}`
      : "/provider/claims",
  );
}
