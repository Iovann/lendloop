import { SignInLink } from "@/app/_components/sign-in-link";
import { Toolboard } from "@/app/_components/toolboard";
import { publicTools } from "@/app/(public)/catalog";
import { Separator } from "@/components/ui/separator";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-6">
      <header className="flex items-center justify-between py-6">
        <span className="font-heading text-xl font-bold uppercase tracking-[0.18em]">
          LendLoop
        </span>
        <SignInLink />
      </header>

      <section className="border-y border-border py-16 sm:py-24">
        <p className="font-mono text-xs uppercase tracking-[0.24em] text-muted-foreground">
          Neighbours lending tools
        </p>
        <span className="hero-rule mt-5 block h-px w-24 origin-left bg-signal" />
        <h1 className="mt-5 max-w-4xl font-heading text-6xl font-bold uppercase leading-[0.9] tracking-tight sm:text-8xl">
          Borrow what you need.
          <br />
          Lend what you don&apos;t.
        </h1>
        <p className="mt-6 max-w-xl text-lg text-muted-foreground">
          The tools are already in your street.
        </p>
        <div className="mt-8">
          <SignInLink prominent />
        </div>
      </section>

      <section className="py-12">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-heading text-2xl font-semibold uppercase tracking-tight">
            The toolboard
          </h2>
          <span className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
            Name · Category
          </span>
        </div>
        <Separator className="my-6" />
        <Toolboard tools={publicTools} />
      </section>

      <footer className="mt-auto border-t border-border py-8 font-mono text-xs text-muted-foreground">
        LendLoop — borrow what you need, lend what you don&apos;t.
      </footer>
    </main>
  );
}
