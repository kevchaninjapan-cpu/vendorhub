// src/components/listings/viewings/AddToCalendarLink.tsx
//
// "Add to calendar" link for one viewing booking. Downloads an .ics file
// that opens in Outlook, Google Calendar or Apple Calendar.
// Works in both server and client components.

export default function AddToCalendarLink({
  viewingId,
  className = "text-sm font-medium text-slate-700 underline underline-offset-2 hover:text-slate-900",
}: {
  viewingId: string;
  className?: string;
}) {
  return (
    <a href={`/api/viewings/${viewingId}/calendar`} download className={className}>
      Add to calendar
    </a>
  );
}