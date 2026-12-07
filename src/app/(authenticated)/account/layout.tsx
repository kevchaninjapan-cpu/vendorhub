// app/(authenticated)/account/layout.tsx
// Gives every account page the same side menu and page frame.
import AccountShell from "@/components/account/AccountShell";

export default function AccountLayout({ children }: { children: React.ReactNode }) {
  return <AccountShell>{children}</AccountShell>;
}
