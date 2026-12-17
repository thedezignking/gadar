import AuthScreen, { type Params } from "@/components/auth-screen";
export const metadata = { title: "Log in · Gadar" };
export default function Page({ searchParams }: { searchParams: Params }) {
  return <AuthScreen mode="login" searchParams={searchParams} />;
}
