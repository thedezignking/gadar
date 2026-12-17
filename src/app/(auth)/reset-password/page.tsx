import AuthScreen, { type Params } from "@/components/auth-screen";
export const metadata = { title: "Reset password · Gadar" };
export default function Page({ searchParams }: { searchParams: Params }) {
  return <AuthScreen mode="reset" searchParams={searchParams} />;
}
