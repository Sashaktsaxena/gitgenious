import { redirect } from "next/navigation";

export default function MeetingRedirectPage() {
  redirect("/meetings");
}
