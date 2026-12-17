import Management from "@/components/editor/management";
export const metadata = { title: "Manage event · Gadar" };
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return <Management id={(await params).id} />;
}
