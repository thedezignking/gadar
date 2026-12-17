import Workspace from "@/components/dashboard/workspace";
import "../../dashboard/dashboard.css";
export const metadata = {
  title: "Workspace preview · Gadar",
  robots: { index: false },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <Workspace
      preview
      identity={{
        name: "Your organizer",
        fullName: "",
        email: "you@example.com",
        bio: "",
        logo: null,
      }}
      records={[]}
    >
      {children}
    </Workspace>
  );
}
