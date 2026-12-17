import AuthScreen, { type Params } from "@/components/auth-screen";
export const metadata = { title: "Forgot password · Gadar" };
export default function Page({ searchParams }: { searchParams: Params }) {
  return <AuthScreen mode="forgot" searchParams={searchParams} />;
}
