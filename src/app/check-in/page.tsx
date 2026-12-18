import { assignments } from "./actions";
import Assignments from "@/components/helpers/assignments";
export default async function Page() {
  const result = await assignments();
  return (
    <div className="space-y-6">
      <h1 className="text-page">Your check-in events</h1>
      <p>
        Accept invitations with your verified email. You don’t need an organizer
        profile.
      </p>
      {"error" in result ? (
        <p role="alert">{result.error}</p>
      ) : (
        <Assignments initial={result} />
      )}
    </div>
  );
}
