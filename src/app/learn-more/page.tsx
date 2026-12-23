import { permanentRedirect } from "next/navigation";

// The old "Learn more" page has been replaced by the "How it works" section on
// the home page. Old links still work.
export default function LearnMorePage() {
  permanentRedirect("/#how-it-works");
}
