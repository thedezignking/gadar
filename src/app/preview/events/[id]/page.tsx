import LocalPublished from "@/components/event/local-published";
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return <LocalPublished id={(await params).id} />;
}
