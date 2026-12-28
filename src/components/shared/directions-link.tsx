import type { HomeAddress } from "@/modules/profiles/types";
export function DirectionsLink({
  address,
  label,
}: {
  address: HomeAddress;
  label: string;
}) {
  if (
    !address.address_line1?.trim() ||
    !(address.city?.trim() || address.postal_code?.trim())
  )
    return null;
  const destination = [
    address.address_line1,
    address.address_line2,
    address.city,
    address.region,
    address.postal_code,
    address.country,
  ]
    .filter(Boolean)
    .join(", ");
  return (
    <a
      href={
        "https://www.google.com/maps/dir/?api=1&destination=" +
        encodeURIComponent(destination)
      }
      className="text-accent inline-flex min-h-10 items-center gap-1 text-sm font-semibold underline"
      target="_blank"
      rel="noopener noreferrer"
    >
      {label} <span aria-hidden>↗</span>
    </a>
  );
}
