"use client";

import { useDeferredValue, useState } from "react";
import { useMutation, usePaginatedQuery, useQuery } from "convex/react";

import { categoryMeta } from "@/app/_components/category";
import {
  ListSkeleton,
  LoadMoreButton,
} from "@/app/_components/pagination-controls";
import { SearchInput } from "@/app/_components/search-input";
import { StatusMark, TrustedMark } from "@/app/_components/status-mark";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty";
import { FieldError } from "@/components/ui/field";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";

function utcDate(timestamp: number): string {
  return new Date(timestamp).toISOString().slice(0, 10);
}

export function AdminPanel() {
  const me = useQuery(api.users.me);

  if (me === undefined) return <ListSkeleton count={3} />;
  if (!me || me.role !== "admin") {
    return (
      <Empty className="border">
        <EmptyHeader>
          <EmptyTitle>Admin access required</EmptyTitle>
          <EmptyDescription>
            Only administrators can manage trusted lenders, roles, and tool moderation.
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  return (
    <Tabs defaultValue="neighbours">
      <TabsList aria-label="Admin sections">
        <TabsTrigger value="neighbours">Neighbours</TabsTrigger>
        <TabsTrigger value="tools">Tools</TabsTrigger>
        <TabsTrigger value="loans">All loans</TabsTrigger>
      </TabsList>

      <TabsContent value="neighbours">
        <NeighboursTab currentUserId={me._id} />
      </TabsContent>

      <TabsContent value="tools">
        <ToolsModerationTab />
      </TabsContent>

      <TabsContent value="loans">
        <AllLoansTab />
      </TabsContent>
    </Tabs>
  );
}

function NeighboursTab({ currentUserId }: { currentUserId: Id<"users"> }) {
  const [search, setSearch] = useState("");
  const deferredSearch = useDeferredValue(search.trim());
  const [error, setError] = useState("");
  const users = usePaginatedQuery(
    api.users.listPaginated,
    { search: deferredSearch || undefined },
    { initialNumItems: 8 },
  );
  const setTrusted = useMutation(api.users.setTrusted);
  const setRole = useMutation(api.users.setRole);

  async function run(action: () => Promise<unknown>) {
    setError("");
    try {
      await action();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Action failed");
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SearchInput
          value={search}
          onChange={setSearch}
          label="Search neighbours"
          placeholder="Search neighbours by name..."
        />
      </div>
      <FieldError errors={[{ message: error }]} />

      {users.status === "LoadingFirstPage" ? (
        <ListSkeleton count={3} className="h-20" />
      ) : users.results.length === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyTitle>No matching neighbours</EmptyTitle>
            <EmptyDescription>
              Try a different name or clear the search filter.
            </EmptyDescription>
          </EmptyHeader>
          {deferredSearch && (
            <Button
              variant="outline"
              className="min-h-11"
              onClick={() => setSearch("")}
            >
              Clear search
            </Button>
          )}
        </Empty>
      ) : (
        <div className="flex flex-col gap-3">
          {users.results.map((member) => {
            const isSelf = member._id === currentUserId;
            return (
              <article
                key={member._id}
                className="flex flex-col gap-3 border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-3">
                    <p className="break-words font-heading text-xl font-bold uppercase tracking-wide">
                      {member.name}
                    </p>
                    {member.trusted && <TrustedMark />}
                  </div>
                  <p className="mt-1 font-mono text-xs uppercase tracking-widest text-muted-foreground">
                    Role: {member.role}
                    {isSelf ? " · You" : ""}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="min-h-11"
                    onClick={() =>
                      run(() =>
                        setTrusted({
                          userId: member._id,
                          trusted: !member.trusted,
                        }),
                      )
                    }
                  >
                    {member.trusted ? "Revoke trusted" : "Grant trusted"}
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="min-h-11"
                    disabled={isSelf}
                    title={
                      isSelf
                        ? "You cannot demote your own admin role."
                        : undefined
                    }
                    onClick={() =>
                      run(() =>
                        setRole({
                          userId: member._id,
                          role: member.role === "admin" ? "user" : "admin",
                        }),
                      )
                    }
                  >
                    {member.role === "admin" ? "Remove admin" : "Make admin"}
                  </Button>
                </div>
              </article>
            );
          })}
          <LoadMoreButton
            status={users.status}
            loadMore={users.loadMore}
            pageSize={8}
          />
        </div>
      )}
    </div>
  );
}

function ToolsModerationTab() {
  const [search, setSearch] = useState("");
  const deferredSearch = useDeferredValue(search.trim());
  const [error, setError] = useState("");
  const [removingTool, setRemovingTool] = useState<{
    id: Id<"tools">;
    name: string;
  } | null>(null);
  const tools = usePaginatedQuery(
    api.tools.listAll,
    { search: deferredSearch || undefined },
    { initialNumItems: 8 },
  );
  const removeByAdmin = useMutation(api.tools.removeByAdmin);

  async function run(action: () => Promise<unknown>) {
    setError("");
    try {
      await action();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Action failed");
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SearchInput
          value={search}
          onChange={setSearch}
          label="Search tools"
          placeholder="Search tools by name..."
        />
      </div>
      <FieldError errors={[{ message: error }]} />

      {tools.status === "LoadingFirstPage" ? (
        <ListSkeleton count={3} className="h-20" />
      ) : tools.results.length === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyTitle>
              {deferredSearch ? "No matching tools" : "No tools listed"}
            </EmptyTitle>
            <EmptyDescription>
              {deferredSearch
                ? "Try a different tool name or clear the search filter."
                : "Published tools appear here for moderation."}
            </EmptyDescription>
          </EmptyHeader>
          {deferredSearch && (
            <Button
              variant="outline"
              className="min-h-11"
              onClick={() => setSearch("")}
            >
              Clear search
            </Button>
          )}
        </Empty>
      ) : (
        <div className="flex flex-col gap-3">
          {tools.results.map((tool) => (
            <article
              key={tool._id}
              className="flex flex-col gap-3 border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-3">
                  <p className="break-words font-heading text-xl font-bold uppercase tracking-wide">
                    {tool.name}
                  </p>
                  {tool.ownerTrusted && <TrustedMark />}
                </div>
                <p className="mt-1 font-mono text-xs uppercase tracking-widest text-muted-foreground">
                  {categoryMeta[tool.category].label} · Owner: {tool.ownerName}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <StatusMark availability={tool.availability} />
                <Button
                  variant="ghost"
                  size="sm"
                  className="min-h-11 text-destructive hover:text-destructive"
                  onClick={() =>
                    setRemovingTool({ id: tool._id, name: tool.name })
                  }
                >
                  Remove
                </Button>
              </div>
            </article>
          ))}
          <LoadMoreButton
            status={tools.status}
            loadMore={tools.loadMore}
            pageSize={8}
          />
        </div>
      )}

      <Dialog
        open={removingTool !== null}
        onOpenChange={(open) => !open && setRemovingTool(null)}
      >
        <DialogContent
          showCloseButton={false}
          className="gap-0 rounded-sm border border-border bg-card p-0 sm:max-w-md"
        >
          <DialogHeader className="border-b border-border p-6">
            <DialogTitle className="font-heading text-2xl font-bold uppercase tracking-tight">
              Remove {removingTool?.name}?
            </DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground">
              This permanently removes the listing as an administrator.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="mx-0! mb-0! flex flex-col gap-2 rounded-none border-t border-border bg-muted/40 p-4 sm:flex-row sm:justify-end">
            <Button
              variant="destructive"
              className="min-h-11"
              onClick={() => {
                if (!removingTool) return;
                const target = removingTool.id;
                setRemovingTool(null);
                run(() => removeByAdmin({ toolId: target }));
              }}
            >
              Remove listing
            </Button>
            <DialogClose render={<Button variant="outline" className="min-h-11" />}>
              Cancel
            </DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function AllLoansTab() {
  const [search, setSearch] = useState("");
  const deferredSearch = useDeferredValue(search.trim());
  const loans = usePaginatedQuery(
    api.loans.allLoansPaginated,
    { search: deferredSearch || undefined },
    { initialNumItems: 8 },
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SearchInput
          value={search}
          onChange={setSearch}
          label="Search loans"
          placeholder="Search by tool or neighbour..."
        />
      </div>

      {loans.status === "LoadingFirstPage" ? (
        <ListSkeleton count={3} className="h-20" />
      ) : loans.results.length === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyTitle>
              {deferredSearch ? "No matching loans" : "No loans yet"}
            </EmptyTitle>
            <EmptyDescription>
              {deferredSearch
                ? "Try a different tool or neighbour name."
                : "Borrow requests and active loans appear here."}
            </EmptyDescription>
          </EmptyHeader>
          {deferredSearch && (
            <Button
              variant="outline"
              className="min-h-11"
              onClick={() => setSearch("")}
            >
              Clear search
            </Button>
          )}
        </Empty>
      ) : (
        <div className="flex flex-col gap-3">
          {loans.results.map((loan) => (
            <article
              key={loan._id}
              className="flex flex-col gap-3 border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <p className="break-words font-heading text-xl font-bold uppercase tracking-wide">
                  {loan.toolName}
                </p>
                <p className="mt-1 font-mono text-xs uppercase tracking-widest text-muted-foreground">
                  {loan.ownerName} → {loan.borrowerName}
                </p>
                <p className="mt-1 font-mono text-xs tabular-nums text-muted-foreground">
                  {utcDate(loan.startAt)} → {utcDate(loan.endAt)}
                </p>
              </div>
              <span
                className={
                  loan.isOverdue
                    ? "inline-flex border-b-2 border-dashed border-rust pb-1 font-mono text-xs font-medium uppercase tracking-[0.18em] text-rust"
                    : "inline-flex border-b-2 border-solid border-foreground pb-1 font-mono text-xs font-medium uppercase tracking-[0.18em] text-foreground"
                }
              >
                {loan.isOverdue ? "OVERDUE" : loan.status.toUpperCase()}
              </span>
            </article>
          ))}
          <LoadMoreButton
            status={loans.status}
            loadMore={loans.loadMore}
            pageSize={8}
          />
        </div>
      )}
    </div>
  );
}
