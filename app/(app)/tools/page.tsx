import { AccountHeader } from "@/app/_components/account-header";
import { ProfileGate } from "@/app/_components/profile-gate";
import { ToolList } from "@/app/_components/tool-list";

export default function ToolsPage() {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-6">
      <AccountHeader current="tools" />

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
