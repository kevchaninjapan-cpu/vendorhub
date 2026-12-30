import { permanentRedirect } from "next/navigation";

// The old "start selling" page has been replaced by the pricing page.
// Old links and bookmarks still work.
export default function SellNewPage() {
  permanentRedirect("/pricing#packs");
}
