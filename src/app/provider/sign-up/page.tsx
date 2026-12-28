import { businessTarget } from "@/modules/auth/redirects";
import SignUpPage from "@/app/sign-up/page";

export default async function ProviderSignUpPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const params = await searchParams;
  return (
    <SignUpPage
      searchParams={Promise.resolve({ next: businessTarget(params.next) })}
    />
  );
}
