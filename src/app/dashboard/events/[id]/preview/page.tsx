import Editor from "@/components/editor/editor";
export const metadata = {
  title: "Private draft preview · Gadar",
  robots: { index: false },
};
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return <Editor previewOnly id={(await params).id} />;
}
