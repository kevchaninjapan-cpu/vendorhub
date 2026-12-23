import { permanentRedirect } from "next/navigation";

// The pre-launch waitlist has been replaced by sign-up. Old links still work.
export default function WaitlistPage() {
  permanentRedirect("/auth/sign-up");
}
