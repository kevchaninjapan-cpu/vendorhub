import Link from "next/link";
import AuthShell from "@/components/auth/AuthShell";

export default function UnauthorizedPage() {
  return (
    <AuthShell
      eyebrow="Access restricted"
      title="You don't have access to this area"
      intro="You're signed in, but your account doesn't have access to this page. If you think this is a mistake, contact us."
    >
      <div className="mt-8 grid gap-3">
        <Link
          href="/account"
          className="inline-flex h-12 w-full items-center justify-center rounded-full bg-sunday-purple px-6 text-sm font-bold text-white shadow-xl transition hover:-translate-y-0.5 hover:bg-blue-700"
        >
          Go to your account
        </Link>
        <Link href="/contact" className="text-center text-sm font-bold text-sunday-purple hover:underline">
          Contact us
        </Link>
      </div>
    </AuthShell>
  );
}
