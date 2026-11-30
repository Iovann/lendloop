import { ToolCard } from "@/app/_components/tool-card";
import { tools } from "./catalog";

export default function ToolsPage() {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-6">
      <header className="flex items-center justify-between gap-4 py-6">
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
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {tools.map((tool) => (
            <ToolCard key={tool.name} tool={tool} canBorrow={false} />
          ))}
        </div>
      </section>

      <footer className="mt-auto border-t border-border py-8 font-mono text-xs text-muted-foreground">
        LendLoop — borrow what you need, lend what you don&apos;t.
      </footer>
    </main>
  );
}
