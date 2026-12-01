import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export function AuthShell({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow: string;
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-6">
      <header className="flex items-center justify-between gap-4 py-6">
        <Link
          href="/"
          className="font-heading text-xl font-bold uppercase tracking-[0.18em] focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          LendLoop
        </Link>
        <span className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
          Neighbourhood tool library
        </span>
      </header>

      <div className="grid flex-1 gap-10 border-y border-border py-12 lg:grid-cols-[1fr_auto] lg:items-center">
        <section className="flex flex-col justify-center">
          <p className="font-mono text-xs uppercase tracking-[0.24em] text-muted-foreground">
            {eyebrow}
          </p>
          <span className="hero-rule mt-5 block h-px w-24 origin-left bg-signal" />
          <h1 className="mt-6 font-heading text-6xl font-bold uppercase leading-[0.92] tracking-tight">
            {title}
          </h1>
          <p className="mt-5 max-w-md text-muted-foreground">{description}</p>
        </section>

        <section className="w-full lg:w-[26rem]">
          <div className="border border-border bg-card p-2">{children}</div>
          <p className="mt-4 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
            Your identity stays with Clerk.
          </p>
        </section>
      </div>

      <footer className="py-8">
        <Link
          href="/"
          className="inline-flex min-h-11 items-center gap-2 font-mono text-xs uppercase tracking-widest text-muted-foreground transition-colors duration-200 ease-apple hover:text-foreground focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          Back to the catalogue
        </Link>
      </footer>
    </main>
  );
}
