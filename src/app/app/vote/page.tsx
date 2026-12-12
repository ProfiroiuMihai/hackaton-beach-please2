import { redirect } from "next/navigation";

// Promos are measured from the feed now (🔥 and views on their clips), so there is no separate vote.
export default function VotePage() {
  redirect("/app/quests/feed");
}
