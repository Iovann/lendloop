import { AccountHeader } from "@/app/_components/account-header";
import { MyToolList } from "@/app/_components/my-tool-list";
import { ProfileGate } from "@/app/_components/profile-gate";

export default function MyToolsPage() {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-6">
      <AccountHeader current="my-tools" />

      <section className="border-y border-border py-10">
        <p className="font-mono text-xs uppercase tracking-[0.24em] text-muted-foreground">
          Your inventory
        </p>
        <h1 className="mt-4 font-heading text-5xl font-bold uppercase tracking-tight">
          My tools
        </h1>
        <p className="mt-3 max-w-xl text-muted-foreground">
          The tools you share with the street and their current availability.
        </p>
      </section>

      <section className="py-10">
        <ProfileGate>
          <MyToolList />
        </ProfileGate>
      </section>

      <footer className="mt-auto border-t border-border py-8 font-mono text-xs text-muted-foreground">
        LendLoop — borrow what you need, lend what you don&apos;t.
      </footer>
    </main>
  );
}
