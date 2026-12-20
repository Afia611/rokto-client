"use client";

import { useEffect, useState } from "react";
import {
  AlertCircle,
  Ban,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  Loader2,
  RefreshCw,
  Search,
  UserRoundX,
  X,
} from "lucide-react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ForbiddenState } from "@/components/dashboard/forbidden-state";
import { StatusPill } from "@/components/dashboard/status-pill";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useSignOut } from "@/hooks/use-sign-out";
import {
  apiFetch,
  ApiError,
  getErrorMessage,
  isAbortError,
  type ApiUser,
  type MeResponse,
  type UsersListResponse,
} from "@/lib/api";
import {
  ROLE_LABELS,
  STATUS_LABELS,
  USER_ROLES,
  type AccountStatus,
  type UserRole,
} from "@/lib/blood";
import { formatDate, getInitials } from "@/lib/format";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 10;

type RoleFilter = UserRole | "all";
type StatusFilter = AccountStatus | "all";

type LoadedResult =
  | { key: string; kind: "success"; data: UsersListResponse }
  | {
      key: string;
      kind: "error";
      message: string;
      forbidden?: boolean;
      unauthorized?: boolean;
    };

const SELECT_TRIGGER_CLASSES =
  "h-10 w-full rounded-lg border-input bg-background/60 text-sm sm:w-[9.5rem]";

export function UsersManager({ currentUserId }: { currentUserId: string }) {
  const { signOut, isPending: isSigningOut } = useSignOut();

  const [searchInput, setSearchInput] = useState("");
  const [roleFilter, setRoleFilter] = useState<RoleFilter>("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [page, setPage] = useState(1);
  const [reloadToken, setReloadToken] = useState(0);
  const debouncedSearch = useDebouncedValue(searchInput, 350);

  const [result, setResult] = useState<LoadedResult | null>(null);
  const [pendingRoleId, setPendingRoleId] = useState<string | null>(null);
  const [pendingStatusId, setPendingStatusId] = useState<string | null>(null);
  const [statusTarget, setStatusTarget] = useState<{
    user: ApiUser;
    nextStatus: AccountStatus;
  } | null>(null);
  const [statusError, setStatusError] = useState<string | null>(null);

  const normalizedSearch = debouncedSearch.trim();
  const requestKey = `${normalizedSearch.toLowerCase()}|${roleFilter}|${statusFilter}|${page}|${reloadToken}`;

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({
      page: String(page),
      limit: String(PAGE_SIZE),
    });
    if (normalizedSearch) params.set("search", normalizedSearch);
    if (roleFilter !== "all") params.set("role", roleFilter);
    if (statusFilter !== "all") params.set("status", statusFilter);

    apiFetch<UsersListResponse>(`/api/users?${params.toString()}`, {
      signal: controller.signal,
    })
      .then((response) => {
        if (controller.signal.aborted) return;
        setResult({ key: requestKey, kind: "success", data: response });
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted || isAbortError(error)) return;
        const apiError = error instanceof ApiError ? error : null;
        setResult({
          key: requestKey,
          kind: "error",
          message: getErrorMessage(error),
          forbidden: apiError?.status === 403,
          unauthorized: apiError?.status === 401,
        });
      });

    return () => controller.abort();
  }, [requestKey, normalizedSearch, roleFilter, statusFilter, page]);

  const isFetching = result?.key !== requestKey;
  const current = result?.key === requestKey ? result : null;
  const data = result?.kind === "success" ? result.data : null;
  const errorState = current?.kind === "error" ? current : null;
  const isInitialLoading = isFetching && !data;

  const hasFilters =
    searchInput.trim().length > 0 ||
    roleFilter !== "all" ||
    statusFilter !== "all";

  function clearFilters() {
    setSearchInput("");
    setRoleFilter("all");
    setStatusFilter("all");
    setPage(1);
  }

  function applyUpdatedUser(updated: ApiUser) {
    setResult((previous) => {
      if (!previous || previous.kind !== "success") return previous;
      return {
        ...previous,
        data: {
          ...previous.data,
          users: previous.data.users.map((member) =>
            member.id === updated.id ? updated : member,
          ),
        },
      };
    });
  }

  function reload() {
    setReloadToken((value) => value + 1);
  }

  async function handleRoleChange(target: ApiUser, nextRole: UserRole) {
    if (nextRole === target.role) return;
    setPendingRoleId(target.id);
    try {
      const { user: updated } = await apiFetch<MeResponse>(
        `/api/users/${encodeURIComponent(target.id)}/role`,
        { method: "PATCH", body: { role: nextRole } },
      );
      applyUpdatedUser(updated);
      reload();
      const label = ROLE_LABELS[updated.role].toLowerCase();
      toast.success("Role updated", {
        description: `${updated.name} is now ${label === "administrator" ? "an" : "a"} ${label}.`,
      });
    } catch (error) {
      toast.error("Couldn't update role", {
        description: getErrorMessage(error),
      });
      if (
        error instanceof ApiError &&
        [401, 403, 404, 409].includes(error.status)
      ) {
        reload();
      }
    } finally {
      setPendingRoleId(null);
    }
  }

  function requestStatusChange(member: ApiUser) {
    setStatusError(null);
    setStatusTarget({
      user: member,
      nextStatus: member.status === "active" ? "blocked" : "active",
    });
  }

  function closeStatusDialog() {
    if (pendingStatusId) return;
    setStatusTarget(null);
    setStatusError(null);
  }

  async function confirmStatusChange() {
    if (!statusTarget) return;
    const { user: target, nextStatus } = statusTarget;
    setPendingStatusId(target.id);
    setStatusError(null);

    try {
      const { user: updated } = await apiFetch<MeResponse>(
        `/api/users/${encodeURIComponent(target.id)}/status`,
        { method: "PATCH", body: { status: nextStatus } },
      );
      applyUpdatedUser(updated);
      setStatusTarget(null);
      reload();
      toast.success(
        nextStatus === "blocked" ? "Account blocked" : "Account unblocked",
        {
          description:
            nextStatus === "blocked"
              ? `${updated.name} has been signed out and can no longer sign in.`
              : `${updated.name} can sign in and use their account again.`,
        },
      );
    } catch (error) {
      setStatusError(getErrorMessage(error));
      if (
        error instanceof ApiError &&
        [401, 403, 404, 409].includes(error.status)
      ) {
        reload();
      }
    } finally {
      setPendingStatusId(null);
    }
  }

  if (errorState?.forbidden) {
    return (
      <ForbiddenState description="Your account no longer has administrator access. Refresh the page if your role was just changed, or contact another administrator." />
    );
  }

  if (errorState?.unauthorized) {
    return (
      <div className="mx-auto flex w-full max-w-xl flex-col items-center rounded-2xl border border-border bg-card px-6 py-14 text-center">
        <div className="flex size-12 items-center justify-center rounded-xl bg-warning-soft text-warning">
          <AlertCircle className="size-6" strokeWidth={1.8} />
        </div>
        <h2 className="mt-5 font-display text-2xl font-medium tracking-tight text-foreground">
          Your session has ended
        </h2>
        <p className="mt-2.5 max-w-md text-sm leading-relaxed text-muted-foreground">
          For your security, sign in again to continue managing users.
        </p>
        <Button
          type="button"
          onClick={() => void signOut()}
          disabled={isSigningOut}
          className="mt-6 h-10 rounded-lg bg-primary px-5 text-sm font-semibold text-primary-foreground hover:bg-crimson-deep"
        >
          {isSigningOut ? <Loader2 className="size-4 animate-spin" /> : null}
          {isSigningOut ? "Redirecting…" : "Sign in again"}
        </Button>
      </div>
    );
  }

  const currentPage = data?.pagination.page ?? page;
  const totalPages = data?.pagination.totalPages ?? 1;
  const total = data?.pagination.total ?? 0;
  const start = total === 0 ? 0 : Math.min((currentPage - 1) * PAGE_SIZE + 1, total);
  const end = Math.min(currentPage * PAGE_SIZE, total);

  return (
    <div className="space-y-5">
      {/* Filters */}
      <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative w-full sm:max-w-xs">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              value={searchInput}
              onChange={(event) => {
                setSearchInput(event.target.value);
                setPage(1);
              }}
              placeholder="Search by name or email"
              aria-label="Search users"
              className="h-10 w-full rounded-lg border-input bg-background/60 pr-9 pl-9 text-sm"
            />
            {searchInput ? (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => {
                  setSearchInput("");
                  setPage(1);
                }}
                className="absolute top-1/2 right-2 flex size-6 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <X className="size-3.5" />
              </button>
            ) : null}
          </div>

          <div className="grid grid-cols-2 gap-3 sm:flex sm:items-center">
            <Select
              value={roleFilter}
              onValueChange={(value) => {
                setRoleFilter(value as RoleFilter);
                setPage(1);
              }}
            >
              <SelectTrigger
                aria-label="Filter by role"
                className={SELECT_TRIGGER_CLASSES}
              >
                <SelectValue placeholder="All roles" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All roles</SelectItem>
                {USER_ROLES.map((role) => (
                  <SelectItem key={role} value={role}>
                    {ROLE_LABELS[role]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={statusFilter}
              onValueChange={(value) => {
                setStatusFilter(value as StatusFilter);
                setPage(1);
              }}
            >
              <SelectTrigger
                aria-label="Filter by status"
                className={SELECT_TRIGGER_CLASSES}
              >
                <SelectValue placeholder="All statuses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                <SelectItem value="active">{STATUS_LABELS.active}</SelectItem>
                <SelectItem value="blocked">{STATUS_LABELS.blocked}</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2">
          {hasFilters ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={clearFilters}
              className="h-9 rounded-lg px-3 text-xs font-semibold text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              Reset filters
            </Button>
          ) : null}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={reload}
            disabled={isFetching}
            className="h-9 rounded-lg border-border bg-card px-3 text-xs font-semibold text-foreground"
          >
            <RefreshCw
              className={cn("size-3.5", isFetching && "animate-spin")}
            />
            Refresh
          </Button>
        </div>
      </div>

      {errorState ? (
        <div
          role="alert"
          className="flex flex-col items-center rounded-2xl border border-border bg-card px-6 py-14 text-center"
        >
          <div className="flex size-12 items-center justify-center rounded-xl bg-destructive/10 text-destructive">
            <AlertCircle className="size-6" strokeWidth={1.8} />
          </div>
          <h2 className="mt-4 font-display text-xl font-medium text-foreground">
            We couldn&apos;t load users
          </h2>
          <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
            {errorState.message}
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={reload}
            className="mt-5 h-9 rounded-lg border-border bg-card px-4 text-xs font-semibold text-foreground"
          >
            <RefreshCw className="size-3.5" />
            Try again
          </Button>
        </div>
      ) : isInitialLoading || !data ? (
        <UsersTableSkeleton />
      ) : data.users.length === 0 ? (
        <div className="flex flex-col items-center rounded-2xl border border-border bg-card px-6 py-16 text-center">
          <div className="flex size-12 items-center justify-center rounded-xl bg-muted text-muted-foreground">
            <UserRoundX className="size-5" strokeWidth={1.8} />
          </div>
          <h2 className="mt-4 font-display text-xl font-medium text-foreground">
            {hasFilters ? "No users match these filters" : "No accounts yet"}
          </h2>
          <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">
            {hasFilters
              ? "Try a different name, email, role or status. Resetting the filters shows every account."
              : "When people register for Rokto they will appear here for review."}
          </p>
          {hasFilters ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={clearFilters}
              className="mt-5 h-9 rounded-lg border-border bg-card px-4 text-xs font-semibold text-foreground"
            >
              Reset filters
            </Button>
          ) : null}
        </div>
      ) : (
        <>
          <div
            className={cn(
              "overflow-hidden rounded-2xl border border-border bg-card transition-opacity",
              isFetching && "opacity-60",
            )}
            aria-busy={isFetching}
          >
            <div className="overflow-x-auto">
              <Table className="min-w-[680px]">
                <TableHeader>
                  <TableRow className="border-border bg-muted/45 hover:bg-muted/45">
                    <TableHead className="h-11 pl-5 text-[0.68rem] font-bold tracking-[0.14em] text-muted-foreground uppercase">
                      Account
                    </TableHead>
                    <TableHead className="h-11 text-[0.68rem] font-bold tracking-[0.14em] text-muted-foreground uppercase">
                      Blood
                    </TableHead>
                    <TableHead className="hidden h-11 text-[0.68rem] font-bold tracking-[0.14em] text-muted-foreground uppercase md:table-cell">
                      Location
                    </TableHead>
                    <TableHead className="h-11 text-[0.68rem] font-bold tracking-[0.14em] text-muted-foreground uppercase">
                      Role
                    </TableHead>
                    <TableHead className="h-11 text-[0.68rem] font-bold tracking-[0.14em] text-muted-foreground uppercase">
                      Status &amp; access
                    </TableHead>
                    <TableHead className="hidden h-11 pr-5 text-right text-[0.68rem] font-bold tracking-[0.14em] text-muted-foreground uppercase lg:table-cell">
                      Joined
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.users.map((member) => {
                    const isSelf = member.id === currentUserId;
                    const rolePending = pendingRoleId === member.id;
                    const statusPending = pendingStatusId === member.id;
                    const busy = rolePending || statusPending;

                    return (
                      <TableRow
                        key={member.id}
                        className="border-border/70 hover:bg-muted/25"
                      >
                        <TableCell className="py-3.5 pl-5">
                          <div className="flex items-center gap-3">
                            <Avatar className="size-9">
                              {member.avatarUrl ? (
                                <AvatarImage
                                  src={member.avatarUrl}
                                  alt=""
                                  referrerPolicy="no-referrer"
                                />
                              ) : null}
                              <AvatarFallback className="bg-primary/[0.08] text-xs font-bold text-primary">
                                {getInitials(member.name)}
                              </AvatarFallback>
                            </Avatar>
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <p className="max-w-[11rem] truncate text-sm font-semibold text-foreground">
                                  {member.name}
                                </p>
                                {isSelf ? (
                                  <span className="rounded-md bg-muted px-1.5 py-0.5 text-[0.6rem] font-bold tracking-[0.1em] text-muted-foreground uppercase">
                                    You
                                  </span>
                                ) : null}
                              </div>
                              <p className="max-w-[15rem] truncate text-xs text-muted-foreground">
                                {member.email}
                              </p>
                            </div>
                          </div>
                        </TableCell>

                        <TableCell className="py-3.5">
                          {member.bloodGroup ? (
                            <span className="inline-flex h-7 min-w-11 items-center justify-center rounded-lg bg-crimson-deep px-2 font-display text-[0.83rem] font-semibold text-cream">
                              {member.bloodGroup}
                            </span>
                          ) : (
                            <span className="text-xs text-muted-foreground">—</span>
                          )}
                        </TableCell>

                        <TableCell className="hidden py-3.5 md:table-cell">
                          <p className="text-sm text-foreground">
                            {member.upazila ?? "—"}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {member.district ?? "Not set"}
                          </p>
                        </TableCell>

                        <TableCell className="py-3.5">
                          <Select
                            value={member.role}
                            onValueChange={(value) =>
                              void handleRoleChange(member, value as UserRole)
                            }
                            disabled={isSelf || busy}
                          >
                            <SelectTrigger
                              size="sm"
                              aria-label={`Role for ${member.name}`}
                              title={
                                isSelf
                                  ? "You cannot change your own role"
                                  : undefined
                              }
                              className="h-8 w-[8.75rem] rounded-lg border-input bg-card text-[0.8rem] font-medium"
                            >
                              {rolePending ? (
                                <Loader2 className="size-3.5 animate-spin text-muted-foreground" />
                              ) : null}
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {USER_ROLES.map((role) => (
                                <SelectItem key={role} value={role}>
                                  {ROLE_LABELS[role]}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </TableCell>

                        <TableCell className="py-3.5">
                          <div className="flex items-center gap-2">
                            <StatusPill status={member.status} />
                            {isSelf ? (
                              <span className="text-[0.7rem] text-muted-foreground">
                                Current account
                              </span>
                            ) : (
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => requestStatusChange(member)}
                                disabled={busy}
                                className={cn(
                                  "h-8 rounded-lg px-2.5 text-xs font-semibold",
                                  member.status === "active"
                                    ? "border-border bg-card text-destructive hover:border-destructive/25 hover:bg-destructive/10 hover:text-destructive"
                                    : "border-success/25 bg-success-soft text-success hover:bg-success/15 hover:text-success",
                                )}
                              >
                                {statusPending ? (
                                  <Loader2 className="size-3.5 animate-spin" />
                                ) : member.status === "active" ? (
                                  <Ban className="size-3.5" />
                                ) : (
                                  <CircleCheck className="size-3.5" />
                                )}
                                {member.status === "active" ? "Block" : "Unblock"}
                              </Button>
                            )}
                          </div>
                        </TableCell>

                        <TableCell className="hidden py-3.5 pr-5 text-right text-xs whitespace-nowrap text-muted-foreground lg:table-cell">
                          {formatDate(member.createdAt)}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-muted-foreground">
              Showing{" "}
              <span className="font-semibold text-foreground">
                {start}–{end}
              </span>{" "}
              of{" "}
              <span className="font-semibold text-foreground">{total}</span>{" "}
              {total === 1 ? "account" : "accounts"}
            </p>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setPage(Math.max(1, currentPage - 1))}
                disabled={isFetching || currentPage <= 1}
                className="h-9 rounded-lg border-border bg-card px-3 text-xs font-semibold text-foreground"
              >
                <ChevronLeft className="size-4" />
                Previous
              </Button>
              <span className="px-2 text-xs font-medium text-muted-foreground">
                Page {currentPage} of {totalPages}
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setPage(currentPage + 1)}
                disabled={isFetching || currentPage >= totalPages}
                className="h-9 rounded-lg border-border bg-card px-3 text-xs font-semibold text-foreground"
              >
                Next
                <ChevronRight className="size-4" />
              </Button>
            </div>
          </div>
        </>
      )}

      {/* Confirm status change */}
      <AlertDialog
        open={statusTarget !== null}
        onOpenChange={(open) => {
          if (!open) closeStatusDialog();
        }}
      >
        <AlertDialogContent className="rounded-2xl p-5 sm:max-w-md">
          <AlertDialogHeader>
            <AlertDialogMedia
              className={cn(
                "rounded-xl",
                statusTarget?.nextStatus === "blocked"
                  ? "bg-destructive/10 text-destructive"
                  : "bg-success-soft text-success",
              )}
            >
              {statusTarget?.nextStatus === "blocked" ? (
                <Ban className="size-5" />
              ) : (
                <CircleCheck className="size-5" />
              )}
            </AlertDialogMedia>
            <AlertDialogTitle className="font-display text-xl font-medium text-foreground">
              {statusTarget?.nextStatus === "blocked"
                ? `Block ${statusTarget.user.name}?`
                : `Unblock ${statusTarget?.user.name ?? "this account"}?`}
            </AlertDialogTitle>
            <AlertDialogDescription className="leading-relaxed">
              {statusTarget?.nextStatus === "blocked"
                ? "They will be signed out immediately and won't be able to sign in again until unblocked. Their profile details are kept."
                : "They will be able to sign in and use their account again with their existing role."}
            </AlertDialogDescription>
          </AlertDialogHeader>

          {statusTarget ? (
            <div className="flex items-center gap-3 rounded-xl border border-border/80 bg-background/60 p-3">
              <Avatar className="size-9">
                {statusTarget.user.avatarUrl ? (
                  <AvatarImage
                    src={statusTarget.user.avatarUrl}
                    alt=""
                    referrerPolicy="no-referrer"
                  />
                ) : null}
                <AvatarFallback className="bg-primary/[0.08] text-xs font-bold text-primary">
                  {getInitials(statusTarget.user.name)}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-foreground">
                  {statusTarget.user.name}
                </p>
                <p className="truncate text-xs text-muted-foreground">
                  {statusTarget.user.email} ·{" "}
                  {ROLE_LABELS[statusTarget.user.role]}
                </p>
              </div>
            </div>
          ) : null}

          {statusError ? (
            <Alert
              variant="destructive"
              className="rounded-xl border-destructive/25 bg-destructive/5 px-3.5 py-2.5"
            >
              <AlertCircle />
              <AlertDescription className="text-xs text-foreground/75">
                {statusError}
              </AlertDescription>
            </Alert>
          ) : null}

          <AlertDialogFooter className="rounded-b-2xl">
            <AlertDialogCancel
              disabled={Boolean(pendingStatusId)}
              className="h-10 rounded-lg border-border bg-card px-4 text-sm font-semibold text-foreground"
            >
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              variant={
                statusTarget?.nextStatus === "blocked" ? "destructive" : "default"
              }
              disabled={Boolean(pendingStatusId)}
              onClick={(event) => {
                event.preventDefault();
                void confirmStatusChange();
              }}
              className={cn(
                "h-10 rounded-lg px-4 text-sm font-semibold",
                statusTarget?.nextStatus === "blocked"
                  ? "bg-destructive text-white hover:bg-[#981d16]"
                  : "bg-primary text-primary-foreground hover:bg-crimson-deep",
              )}
            >
              {pendingStatusId ? (
                <Loader2 className="size-4 animate-spin" />
              ) : null}
              {pendingStatusId
                ? statusTarget?.nextStatus === "blocked"
                  ? "Blocking…"
                  : "Unblocking…"
                : statusTarget?.nextStatus === "blocked"
                  ? "Block account"
                  : "Unblock account"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function UsersTableSkeleton() {
  return (
    <div
      aria-label="Loading users"
      role="status"
      className="overflow-hidden rounded-2xl border border-border bg-card"
    >
      <div className="flex h-11 items-center gap-6 border-b border-border bg-muted/45 px-5">
        <Skeleton className="h-2.5 w-20" />
        <Skeleton className="h-2.5 w-12" />
        <Skeleton className="hidden h-2.5 w-16 md:block" />
        <Skeleton className="h-2.5 w-12" />
        <Skeleton className="ml-auto h-2.5 w-24" />
      </div>
      <div className="divide-y divide-border/70">
        {Array.from({ length: 6 }).map((_, index) => (
          <div key={index} className="flex items-center gap-4 px-5 py-4">
            <Skeleton className="size-9 shrink-0 rounded-full" />
            <div className="min-w-0 flex-1 space-y-2">
              <Skeleton className="h-3.5 w-36" />
              <Skeleton className="h-3 w-48" />
            </div>
            <Skeleton className="hidden h-8 w-[8.75rem] rounded-lg sm:block" />
            <Skeleton className="h-6 w-20 rounded-full" />
          </div>
        ))}
      </div>
      <span className="sr-only">Loading user accounts…</span>
    </div>
  );
}
