import { connection } from "next/server";
import { config } from "@/lib/supabase/config";
import { dashboardData } from "@/components/dashboard/data";
import Workspace from "@/components/dashboard/workspace";
import "./dashboard.css";
export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await connection();
  const preview = !config();
  const data = preview
    ? {
        identity: {
          name: "Your organizer",
          fullName: "",
          email: "you@example.com",
          bio: "",
          logo: null,
        },
        records: [],
      }
    : await dashboardData();
  return (
    <Workspace preview={preview} {...data}>
      {children}
    </Workspace>
  );
}
