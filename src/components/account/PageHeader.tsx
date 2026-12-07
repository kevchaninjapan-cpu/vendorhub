// Shared page heading for the account area: optional back link, small label, title and actions.
import Link from "next/link";

export default function PageHeader({
  back,
  eyebrow,
  title,
  description,
  actions,
}: {
  back?: { href: string; label: string };
  eyebrow?: string;
  title: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <header className="mb-8">
      {back ? (
        <Link
          href={back.href}
          className="text-sm font-semibold text-slate-500 transition-colors hover:text-sunday-purple"
        >
          ← {back.label}
        </Link>
      ) : null}
      <div className={(back ? "mt-3 " : "") + "flex flex-wrap items-end justify-between gap-4"}>
        <div className="min-w-0">
          {eyebrow ? (
            <p className="text-xs font-bold tracking-widest text-sunday-purple">{eyebrow.toUpperCase()}</p>
          ) : null}
          <h1 className="mt-1 text-3xl">{title}</h1>
          {description ? <div className="mt-2 text-slate-600">{description}</div> : null}
        </div>
        {actions ? <div className="flex flex-wrap gap-3">{actions}</div> : null}
      </div>
    </header>
  );
}
