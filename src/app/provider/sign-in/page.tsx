import SignInPage from "@/app/sign-in/page";

export default async function ProviderSignInPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const params = await searchParams;
  return (
    <SignInPage
      searchParams={Promise.resolve({ next: params.next ?? "/provider" })}
    />
  );
}
