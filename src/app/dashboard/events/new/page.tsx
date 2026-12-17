import Account from "@/components/account";
export default function NewEvent({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  return <Account creating searchParams={searchParams} />;
}
