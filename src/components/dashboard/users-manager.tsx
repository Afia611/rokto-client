"use client";

import { useEffect, useState } from "react";
import {
  AlertCircle,
  Ban,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  EllipsisVertical,
  HeartHandshake,
  Loader2,
  RefreshCw,
  Search,
  ShieldCheck,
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
import { SessionExpiredState } from "@/components/dashboard/request-states";
import { StatusPill } from "@/components/dashboard/status-pill";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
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
  type AccountStatus,
  type UserRole,
} from "@/lib/blood";
import { getInitials } from "@/lib/format";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 10;
const HEAD_CLASSES =
  "h-11 text-[0.68rem] font-bold tracking-[0.14em] text-muted-foreground uppercase";
const SELECT_TRIGGER_CLASSES =
  "h-10 w-full rounded-lg border-input bg-background/60 text-sm sm:w-[10.5rem]";

type StatusFilter = AccountStatus | "all";
type AvailabilityFilter = "all" | "available";

type UserAction =
  | { kind: "status"; user: ApiUser; nextStatus: AccountStatus }
  | { kind: "role"; user: ApiUser; nextRole: UserRole };

type LoadedResult =
  | { key: string; kind: "success"; data: UsersListResponse }
  | { key: string; kind: "error"; message: string; status: number };

export function UsersManager({ currentUserId }: { currentUserId: string }) {
  const [searchInput, setSearchInput] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [availabilityFilter, setAvailabilityFilter] =
    useState<AvailabilityFilter>("all");
  const [page, setPage] = useState(1);
  const [reloadToken, setReloadToken] = useState(0);
  const debouncedSearch = useDebouncedValue(searchInput, 350);

  const [result, setResult] = useState<LoadedResult | null>(null);
  const [pendingAction, setPendingAction] = useState<UserAction | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [isMutating, setIsMutating] = useState(false);

  const normalizedSearch = debouncedSearch.trim();
  const requestKey = `${normalizedSearch.toLowerCase()}|${statusFilter}|${availabilityFilter}|${page}|${reloadToken}`;

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({
      page: String(page),
      limit: String(PAGE_SIZE),
    });
    if (normalizedSearch) params.set("search", normalizedSearch);
    if (statusFilter !== "all") params.set("status", statusFilter);
    // Server narrows to active donors who are available AND have explicitly
    // consented to be listed. Self-reported, never a medical eligibility claim.
    if (availabilityFilter === "available") params.set("available", "true");

    apiFetch<UsersListResponse>(`/api/users?${params.toString()}`, {
      signal: controller.signal,
    })
      .then((response) => {
        if (controller.signal.aborted) return;
        setResult({ key: requestKey, kind: "success", data: response });
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted || isAbortError(error)) return;
        setResult({
          key: requestKey,
          kind: "error",
          message: getErrorMessage(error),
          status: error instanceof ApiError ? error.status : 0,
        });
      });

    return () => controller.abort();
  }, [availabilityFilter, normalizedSearch, page, requestKey, statusFilter]);

  const isFetching = result?.key !== requestKey;
  const current = result?.key === requestKey ? result : null;
  const data = current?.kind === "success" ? current.data : null;
  const errorState = current?.kind === "error" ? current : null;
  const isInitialLoading = isFetching && !data;

  const hasFilters =
    searchInput.trim().length > 0 ||
    statusFilter !== "all" ||
    availabilityFilter !== "all";

  function clearFilters() {
    setSearchInput("");
    setStatusFilter("all");
    setAvailabilityFilter("all");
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

  function requestAction(action: UserAction) {
    setActionError(null);
    setPendingAction(action);
  }

  function closeActionDialog() {
    if (isMutating) return;
    setPendingAction(null);
    setActionError(null);
  }

  async function confirmAction() {
    if (!pendingAction || isMutating) return;
    const { user: target } = pendingAction;
    setIsMutating(true);
    setActionError(null);

    try {
      if (pendingAction.kind === "status") {
        const nextStatus = pendingAction.nextStatus;
        const { user: updated } = await apiFetch<MeResponse>(
          `/api/users/${encodeURIComponent(target.id)}/status`,
          { method: "PATCH", body: { status: nextStatus } },
        );
        applyUpdatedUser(updated);
        setPendingAction(null);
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
      } else {
        const nextRole = pendingAction.nextRole;
        const { user: updated } = await apiFetch<MeResponse>(
          `/api/users/${encodeURIComponent(target.id)}/role`,
          { method: "PATCH", body: { role: nextRole } },
        );
        applyUpdatedUser(updated);
        setPendingAction(null);
        reload();
        toast.success("Role updated", {
          description: `${updated.name} is now ${
            nextRole === "admin" ? "an administrator" : "a volunteer"
          }.`,
        });
      }
    } catch (error) {
      setActionError(getErrorMessage(error));
      if (
        error instanceof ApiError &&
        [401, 403, 404, 409].includes(error.status)
      ) {
        reload();
      }
    } finally {
      setIsMutating(false);
    }
  }

  if (errorState?.status === 403) {
    return (
      <ForbiddenState description="Your account no longer has administrator access. Refresh the page if your role was just changed, or contact another administrator." />
    );
  }

  if (errorState?.status === 401) {
    return (
      <SessionExpiredState description="For your security, sign in again to continue managing users." />
    );
  }

  const currentPage = data?.pagination.page ?? page;
  const totalPages = data?.pagination.totalPages ?? 1;
  const total = data?.pagination.total ?? 0;
  const start =
    total === 0 ? 0 : Math.min((currentPage - 1) * PAGE_SIZE + 1, total);
  const end = Math.min(currentPage * PAGE_SIZE, total);

  return (
    <div className="space-y-5">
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

          <Select
            value={statusFilter}
            onValueChange={(value) => {
              setStatusFilter(value as StatusFilter);
              setPage(1);
            }}
          >
            <SelectTrigger
              aria-label="Filter by account status"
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

          <Select
            value={availabilityFilter}
            onValueChange={(value) => {
              setAvailabilityFilter(value as AvailabilityFilter);
              setPage(1);
            }}
          >
            <SelectTrigger
              aria-label="Filter by donor availability"
              className="h-10 w-full rounded-lg border-input bg-background/60 text-sm sm:w-[12.5rem]"
            >
              <SelectValue placeholder="All accounts" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All accounts</SelectItem>
              <SelectItem value="available">Available donors only</SelectItem>
            </SelectContent>
          </Select>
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
              ? "Try a different name, email, status or availability filter. Resetting the filters shows every account."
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
            <Table className="min-w-[1020px]">
              <TableHeader>
                <TableRow className="border-border bg-muted/45 hover:bg-muted/45">
                  <TableHead className={`${HEAD_CLASSES} w-16 pl-5`}>
                    Avatar
                  </TableHead>
                  <TableHead className={HEAD_CLASSES}>Email</TableHead>
                  <TableHead className={HEAD_CLASSES}>Name</TableHead>
                  <TableHead className={HEAD_CLASSES}>Role</TableHead>
                  <TableHead className={HEAD_CLASSES}>Status</TableHead>
                  <TableHead className={HEAD_CLASSES}>
                    Donor availability
                  </TableHead>
                  <TableHead className={`${HEAD_CLASSES} pr-5 text-right`}>
                    Actions
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.users.map((member) => {
                  const isSelf = member.id === currentUserId;
                  const canPromote =
                    member.role === "donor" || member.role === "volunteer";

                  return (
                    <TableRow
                      key={member.id}
                      className="border-border/70 hover:bg-muted/25"
                    >
                      <TableCell className="py-3.5 pl-5">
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
                      </TableCell>

                      <TableCell className="py-3.5">
                        <span
                          className="block max-w-[15rem] truncate text-sm text-foreground"
                          title={member.email}
                        >
                          {member.email}
                        </span>
                      </TableCell>

                      <TableCell className="py-3.5">
                        <div className="flex items-center gap-2">
                          <span className="max-w-[11rem] truncate text-sm font-semibold text-foreground">
                            {member.name}
                          </span>
                          {isSelf ? (
                            <span className="rounded-md bg-muted px-1.5 py-0.5 text-[0.6rem] font-bold tracking-[0.1em] text-muted-foreground uppercase">
                              You
                            </span>
                          ) : null}
                        </div>
                      </TableCell>

                      <TableCell className="py-3.5">
                        <span className="text-sm font-medium text-foreground">
                          {ROLE_LABELS[member.role]}
                        </span>
                      </TableCell>

                      <TableCell className="py-3.5">
                        <StatusPill status={member.status} />
                      </TableCell>

                      <TableCell className="py-3.5">
                        {member.role === "donor" ? (
                          <div>
                            <span
                              className={cn(
                                "text-xs font-semibold",
                                member.availableForDonation
                                  ? "text-success"
                                  : "text-muted-foreground",
                              )}
                            >
                              {member.availableForDonation
                                ? "Available"
                                : "Unavailable"}
                            </span>
                            <p className="mt-0.5 text-[0.68rem] text-muted-foreground">
                              {member.directoryConsent
                                ? "Listed in directory"
                                : "Not listed"}
                            </p>
                          </div>
                        ) : (
                          <span className="text-xs text-muted-foreground">
                            —
                          </span>
                        )}
                      </TableCell>

                      <TableCell className="py-3.5 pr-5 text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              aria-label={`Actions for ${member.name}`}
                              className="size-8 rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground data-[state=open]:bg-muted data-[state=open]:text-foreground"
                            >
                              <EllipsisVertical className="size-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent
                            align="end"
                            className="w-52 rounded-xl p-1.5"
                          >
                            <DropdownMenuLabel className="px-2 py-1.5 text-[0.65rem] font-bold tracking-[0.14em] text-muted-foreground uppercase">
                              Account actions
                            </DropdownMenuLabel>

                            {member.status === "active" ? (
                              <DropdownMenuItem
                                variant="destructive"
                                disabled={isSelf}
                                onSelect={() =>
                                  requestAction({
                                    kind: "status",
                                    user: member,
                                    nextStatus: "blocked",
                                  })
                                }
                                className="gap-2 rounded-lg px-2 py-2 text-sm font-medium"
                              >
                                <Ban className="size-4" />
                                Block account
                              </DropdownMenuItem>
                            ) : (
                              <DropdownMenuItem
                                onSelect={() =>
                                  requestAction({
                                    kind: "status",
                                    user: member,
                                    nextStatus: "active",
                                  })
                                }
                                className="gap-2 rounded-lg px-2 py-2 text-sm font-medium"
                              >
                                <CircleCheck className="size-4 text-success" />
                                Unblock account
                              </DropdownMenuItem>
                            )}

                            {canPromote ? (
                              <>
                                <DropdownMenuSeparator className="-mx-1 my-1" />
                                {member.role === "donor" ? (
                                  <DropdownMenuItem
                                    disabled={isSelf}
                                    onSelect={() =>
                                      requestAction({
                                        kind: "role",
                                        user: member,
                                        nextRole: "volunteer",
                                      })
                                    }
                                    className="gap-2 rounded-lg px-2 py-2 text-sm font-medium"
                                  >
                                    <HeartHandshake className="size-4 text-primary" />
                                    Make Volunteer
                                  </DropdownMenuItem>
                                ) : null}
                                <DropdownMenuItem
                                  disabled={isSelf}
                                  onSelect={() =>
                                    requestAction({
                                      kind: "role",
                                      user: member,
                                      nextRole: "admin",
                                    })
                                  }
                                  className="gap-2 rounded-lg px-2 py-2 text-sm font-medium"
                                >
                                  <ShieldCheck className="size-4 text-primary" />
                                  Make Admin
                                </DropdownMenuItem>
                              </>
                            ) : null}

                            {isSelf ? (
                              <p className="mt-1 border-t border-border/80 px-2 pt-2 text-[0.68rem] leading-relaxed text-muted-foreground">
                                You can&apos;t change your own role or block your
                                own account.
                              </p>
                            ) : null}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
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

      <UserActionDialog
        action={pendingAction}
        error={actionError}
        pending={isMutating}
        onClose={closeActionDialog}
        onConfirm={() => void confirmAction()}
      />
    </div>
  );
}

function UserActionDialog({
  action,
  error,
  pending,
  onClose,
  onConfirm,
}: {
  action: UserAction | null;
  error: string | null;
  pending: boolean;
  onClose: () => void;
  onConfirm: () => void;
}) {
  const copy = action ? describeAction(action) : null;
  const Icon = copy?.icon;

  return (
    <AlertDialog
      open={action !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <AlertDialogContent className="rounded-2xl p-5 sm:max-w-md">
        <AlertDialogHeader>
          <AlertDialogMedia className={cn("rounded-xl", copy?.mediaClass)}>
            {Icon ? <Icon className="size-5" /> : null}
          </AlertDialogMedia>
          <AlertDialogTitle className="font-display text-xl font-medium text-foreground">
            {copy?.title ?? "Update account"}
          </AlertDialogTitle>
          <AlertDialogDescription className="leading-relaxed">
            {copy?.description}
          </AlertDialogDescription>
        </AlertDialogHeader>

        {action ? (
          <div className="flex items-center gap-3 rounded-xl border border-border/80 bg-background/60 p-3">
            <Avatar className="size-9">
              {action.user.avatarUrl ? (
                <AvatarImage
                  src={action.user.avatarUrl}
                  alt=""
                  referrerPolicy="no-referrer"
                />
              ) : null}
              <AvatarFallback className="bg-primary/[0.08] text-xs font-bold text-primary">
                {getInitials(action.user.name)}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-foreground">
                {action.user.name}
              </p>
              <p className="truncate text-xs text-muted-foreground">
                {action.user.email} · {ROLE_LABELS[action.user.role]} ·{" "}
                {STATUS_LABELS[action.user.status]}
              </p>
            </div>
          </div>
        ) : null}

        {error ? (
          <Alert
            variant="destructive"
            className="rounded-xl border-destructive/25 bg-destructive/5 px-3.5 py-2.5"
          >
            <AlertCircle />
            <AlertDescription className="text-xs text-foreground/75">
              {error}
            </AlertDescription>
          </Alert>
        ) : null}

        <AlertDialogFooter className="rounded-b-2xl">
          <AlertDialogCancel
            disabled={pending}
            className="h-10 rounded-lg border-border bg-card px-4 text-sm font-semibold text-foreground"
          >
            Cancel
          </AlertDialogCancel>
          <AlertDialogAction
            variant={copy?.destructive ? "destructive" : "default"}
            disabled={pending}
            onClick={(event) => {
              event.preventDefault();
              onConfirm();
            }}
            className={cn(
              "h-10 rounded-lg px-4 text-sm font-semibold",
              copy?.destructive
                ? "bg-destructive text-white hover:bg-[#981d16]"
                : "bg-primary text-primary-foreground hover:bg-crimson-deep",
            )}
          >
            {pending ? <Loader2 className="size-4 animate-spin" /> : null}
            {pending ? copy?.pendingLabel : copy?.confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

function describeAction(action: UserAction): {
  title: string;
  description: string;
  confirmLabel: string;
  pendingLabel: string;
  destructive: boolean;
  mediaClass: string;
  icon: typeof Ban;
} {
  if (action.kind === "status") {
    if (action.nextStatus === "blocked") {
      return {
        title: `Block ${action.user.name}?`,
        description:
          "They will be signed out immediately and won't be able to sign in or use the API until unblocked. Their profile details are kept.",
        confirmLabel: "Block account",
        pendingLabel: "Blocking…",
        destructive: true,
        mediaClass: "bg-destructive/10 text-destructive",
        icon: Ban,
      };
    }
    return {
      title: `Unblock ${action.user.name}?`,
      description:
        "They will be able to sign in and use their account again with their existing role.",
      confirmLabel: "Unblock account",
      pendingLabel: "Unblocking…",
      destructive: false,
      mediaClass: "bg-success-soft text-success",
      icon: CircleCheck,
    };
  }

  if (action.nextRole === "admin") {
    return {
      title: `Make ${action.user.name} an administrator?`,
      description:
        "Administrators can manage users, review, edit and delete every donation request, and update statuses. They still cannot change their own role or block their own account.",
      confirmLabel: "Make administrator",
      pendingLabel: "Updating role…",
      destructive: false,
      mediaClass: "bg-primary/[0.08] text-primary",
      icon: ShieldCheck,
    };
  }

  return {
    title: `Make ${action.user.name} a volunteer?`,
    description:
      "Volunteers can review every blood donation request, filter the queue and update donation statuses. They cannot edit or delete requests or manage users.",
    confirmLabel: "Make volunteer",
    pendingLabel: "Updating role…",
    destructive: false,
    mediaClass: "bg-success-soft text-success",
    icon: HeartHandshake,
  };
}

function UsersTableSkeleton() {
  return (
    <div
      aria-label="Loading users"
      role="status"
      className="overflow-hidden rounded-2xl border border-border bg-card"
    >
      <div className="flex h-11 items-center gap-6 border-b border-border bg-muted/45 px-5">
        <Skeleton className="h-2.5 w-12" />
        <Skeleton className="h-2.5 w-20" />
        <Skeleton className="h-2.5 w-16" />
        <Skeleton className="h-2.5 w-14" />
        <Skeleton className="h-2.5 w-24" />
        <Skeleton className="ml-auto h-2.5 w-12" />
      </div>
      <div className="divide-y divide-border/70">
        {Array.from({ length: 6 }).map((_, index) => (
          <div key={index} className="flex items-center gap-5 px-5 py-4">
            <Skeleton className="size-9 shrink-0 rounded-full" />
            <Skeleton className="h-3.5 w-40" />
            <Skeleton className="h-3.5 w-28" />
            <Skeleton className="h-3.5 w-20" />
            <Skeleton className="h-6 w-16 rounded-full" />
            <Skeleton className="h-3.5 w-24" />
            <Skeleton className="ml-auto size-8 rounded-lg" />
          </div>
        ))}
      </div>
      <span className="sr-only">Loading user accounts…</span>
    </div>
  );
}
