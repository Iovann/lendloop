import { AccountHeader } from "@/app/_components/account-header";
import { LoanList } from "@/app/_components/loan-list";
import { ProfileGate } from "@/app/_components/profile-gate";

export default function RequestsPage() {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-6">
      <AccountHeader current="requests" />

      <section className="border-y border-border py-10">
        <p className="font-mono text-xs uppercase tracking-[0.24em] text-muted-foreground">
          Activity
        </p>
        <h1 className="mt-4 font-heading text-5xl font-bold uppercase tracking-tight">
          Requests
        </h1>
        <p className="mt-3 max-w-xl text-muted-foreground">
          Approve what leaves your shelf, and follow what you borrowed.
        </p>
      </section>

      <div className="flex flex-col gap-10 py-10">
        <section className="flex flex-col gap-4">
          <h2 className="font-heading text-2xl font-bold uppercase tracking-wide">
            For my tools
          </h2>
          <ProfileGate>
            <LoanList mode="incoming" />
          </ProfileGate>
        </section>

        <section className="flex flex-col gap-4">
          <h2 className="font-heading text-2xl font-bold uppercase tracking-wide">
            My requests
          </h2>
          <ProfileGate>
            <LoanList mode="borrowed" />
          </ProfileGate>
        </section>
      </div>

      <footer className="mt-auto border-t border-border py-8 font-mono text-xs text-muted-foreground">
        LendLoop — borrow what you need, lend what you don&apos;t.
      </footer>
    </main>
  );
}
