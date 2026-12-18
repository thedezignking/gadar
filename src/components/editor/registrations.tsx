"use client";
import AttendeeList from "@/components/check-in/attendee-list";
export default function Registrations({ id }: { id: string }) {
  return <AttendeeList id={id} />;
}
