import Editor from "@/components/editor/editor";
export const metadata = { title: "Edit draft · Gadar" };
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return <Editor id={(await params).id} />;
}
