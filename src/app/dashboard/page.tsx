import Account from "@/components/account";
export default function Dashboard({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  return <Account searchParams={searchParams} />;
}
