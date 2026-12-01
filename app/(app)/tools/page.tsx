import { ProfileGate } from "@/app/_components/profile-gate";
import { SignOutButton } from "@/app/_components/sign-out-button";
import { ToolList } from "@/app/_components/tool-list";

export default function ToolsPage() {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-6">
      <header className="flex flex-wrap items-center justify-between gap-4 py-6">
        <span className="font-heading text-xl font-bold uppercase tracking-[0.18em]">
          LendLoop
        </span>
        <nav
          aria-label="Account sections"
          className="flex items-center gap-4 font-mono text-xs uppercase tracking-widest text-muted-foreground"
        >
          <span className="text-foreground">All tools</span>
          <span>My tools</span>
          <span>Requests</span>
        </nav>
        <SignOutButton />
      </header>

      <section className="border-y border-border py-10">
        <p className="font-mono text-xs uppercase tracking-[0.24em] text-muted-foreground">
          Shared by neighbours
        </p>
        <h1 className="mt-4 font-heading text-5xl font-bold uppercase tracking-tight">
          All tools
        </h1>
        <p className="mt-3 max-w-xl text-muted-foreground">
          Open a card to see who lends it and ask for the dates you need.
        </p>
      </section>

      <section className="py-10">
        <ProfileGate>
          <ToolList />
        </ProfileGate>
      </section>

      <footer className="mt-auto border-t border-border py-8 font-mono text-xs text-muted-foreground">
        LendLoop — borrow what you need, lend what you don&apos;t.
      </footer>
    </main>
  );
}
