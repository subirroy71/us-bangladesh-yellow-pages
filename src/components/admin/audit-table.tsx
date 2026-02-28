"use client";

import { useRouter } from "next/navigation";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useState } from "react";
import type { AuditLog } from "@/types";

interface Props {
  logs: AuditLog[];
  total: number;
  page: number;
  pageSize: number;
  currentAction: string;
  currentEmail: string;
  actions: string[];
}

const actionColors: Record<string, string> = {
  SUBMIT_LISTING: "bg-blue-100 text-blue-800",
  EDIT_LISTING: "bg-indigo-100 text-indigo-800",
  VIEW_DIRECTORY: "bg-purple-100 text-purple-800",
  VIEW_LISTING_DETAIL: "bg-purple-100 text-purple-800",
  SEARCH: "bg-cyan-100 text-cyan-800",
  APPROVE_LISTING: "bg-green-100 text-green-800",
  REJECT_LISTING: "bg-red-100 text-red-800",
  ARCHIVE_LISTING: "bg-gray-100 text-gray-800",
  GRANT_ACCESS: "bg-emerald-100 text-emerald-800",
  REVOKE_ACCESS: "bg-orange-100 text-orange-800",
  LOGIN: "bg-teal-100 text-teal-800",
  LOGOUT: "bg-slate-100 text-slate-800",
  VIEW_ADMIN_DASHBOARD: "bg-amber-100 text-amber-800",
  VIEW_AUDIT_LOG: "bg-amber-100 text-amber-800",
  UPLOAD_LOGO: "bg-pink-100 text-pink-800",
  DELETE_LISTING: "bg-red-100 text-red-800",
};

export function AuditTable({
  logs,
  total,
  page,
  pageSize,
  currentAction,
  currentEmail,
  actions,
}: Props) {
  const router = useRouter();
  const [emailFilter, setEmailFilter] = useState(currentEmail);
  const totalPages = Math.ceil(total / pageSize);

  const buildUrl = (params: Record<string, string>) => {
    const searchParams = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) {
      if (value && value !== "ALL") searchParams.set(key, value);
    }
    return `/admin/audit?${searchParams.toString()}`;
  };

  const handleFilter = (action: string) => {
    router.push(buildUrl({ action, email: emailFilter }));
  };

  const handleEmailSearch = () => {
    router.push(buildUrl({ action: currentAction, email: emailFilter }));
  };

  return (
    <div>
      {/* Filters */}
      <div className="space-y-3 mb-4">
        <div className="flex gap-2 flex-wrap">
          <Button
            variant={currentAction === "ALL" ? "default" : "outline"}
            size="sm"
            onClick={() => handleFilter("ALL")}
            className={currentAction === "ALL" ? "bg-primary hover:bg-primary/90" : ""}
          >
            All
          </Button>
          {actions.map((action) => (
            <Button
              key={action}
              variant={currentAction === action ? "default" : "outline"}
              size="sm"
              onClick={() => handleFilter(action)}
              className={currentAction === action ? "bg-primary hover:bg-primary/90" : ""}
            >
              {action.replace(/_/g, " ")}
            </Button>
          ))}
        </div>
        <div className="flex gap-2 max-w-md">
          <Input
            value={emailFilter}
            onChange={(e) => setEmailFilter(e.target.value)}
            placeholder="Filter by email..."
            onKeyDown={(e) => e.key === "Enter" && handleEmailSearch()}
          />
          <Button variant="outline" onClick={handleEmailSearch}>
            Filter
          </Button>
        </div>
      </div>

      {/* Table */}
      <div className="border rounded-lg bg-card overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Timestamp</TableHead>
              <TableHead>Action</TableHead>
              <TableHead>Actor</TableHead>
              <TableHead>Resource</TableHead>
              <TableHead>IP</TableHead>
              <TableHead>Details</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {logs.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                  No audit logs found.
                </TableCell>
              </TableRow>
            ) : (
              logs.map((log) => (
                <TableRow key={log.id}>
                  <TableCell className="text-sm text-muted-foreground whitespace-nowrap">
                    {new Date(log.createdAt).toLocaleString()}
                  </TableCell>
                  <TableCell>
                    <span
                      className={`px-2 py-0.5 rounded-full text-xs font-medium whitespace-nowrap ${
                        actionColors[log.action] || "bg-gray-100 text-gray-800"
                      }`}
                    >
                      {log.action.replace(/_/g, " ")}
                    </span>
                  </TableCell>
                  <TableCell className="text-sm">
                    {log.actorEmail || "System"}
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {log.resource}
                    {log.resourceId && (
                      <span className="text-xs text-muted-foreground block truncate max-w-[120px]">
                        {log.resourceId}
                      </span>
                    )}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground font-mono">
                    {log.ipAddress || "—"}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground max-w-[200px] truncate">
                    {log.metadata
                      ? JSON.stringify(log.metadata).slice(0, 80)
                      : "—"}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex justify-between items-center mt-4">
          <p className="text-sm text-muted-foreground">
            Showing {(page - 1) * pageSize + 1}-
            {Math.min(page * pageSize, total)} of {total}
          </p>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1}
              onClick={() =>
                router.push(
                  buildUrl({
                    action: currentAction,
                    email: emailFilter,
                    page: String(page - 1),
                  })
                )
              }
            >
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= totalPages}
              onClick={() =>
                router.push(
                  buildUrl({
                    action: currentAction,
                    email: emailFilter,
                    page: String(page + 1),
                  })
                )
              }
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
