import AuthScreen, { type Params } from "@/components/auth-screen";
export const metadata = { title: "Sign up · Gadar" };
export default function Page({ searchParams }: { searchParams: Params }) {
  return <AuthScreen mode="signup" searchParams={searchParams} />;
}
