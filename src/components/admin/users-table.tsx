"use client";

import { useState } from "react";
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
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { UserPlus, Ban, ShieldCheck, ShieldPlus, ShieldMinus } from "lucide-react";
import type { UserWithGrant } from "@/types";

interface Props {
  users: UserWithGrant[];
  adminId: string;
  isSuperAdmin: boolean;
}

export function UsersTable({ users, adminId, isSuperAdmin }: Props) {
  const router = useRouter();
  const [grantDialog, setGrantDialog] = useState<UserWithGrant | null>(null);
  const [expiresAt, setExpiresAt] = useState("");
  const [reason, setReason] = useState("");
  const [processing, setProcessing] = useState(false);

  const handleRoleChange = async (email: string, role: "ADMIN" | "VIEWER") => {
    await fetch("/api/admin/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "SET_ROLE", email, role }),
    });
    router.refresh();
  };

  const hasActiveGrant = (user: UserWithGrant) => user.accessGrants.length > 0;

  const handleGrant = async () => {
    if (!grantDialog) return;
    setProcessing(true);
    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "GRANT",
          email: grantDialog.email,
          expiresAt: expiresAt || null,
          reason,
        }),
      });
      if (res.ok) {
        router.refresh();
        setGrantDialog(null);
        setExpiresAt("");
        setReason("");
      }
    } finally {
      setProcessing(false);
    }
  };

  const handleRevoke = async (email: string) => {
    const res = await fetch("/api/admin/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "REVOKE_BY_EMAIL", email }),
    });
    if (res.ok) router.refresh();
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <p className="text-sm text-muted-foreground">
          {users.length} user{users.length !== 1 ? "s" : ""} have signed in.
        </p>
      </div>

      <div className="border rounded-lg bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>User</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Joined</TableHead>
              <TableHead>Directory Access</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {users.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                  No users have signed in yet.
                </TableCell>
              </TableRow>
            ) : (
              users.map((user) => (
                <TableRow key={user.id}>
                  <TableCell>
                    <div>
                      <p className="font-medium">{user.name || "—"}</p>
                      <p className="text-sm text-muted-foreground">{user.email}</p>
                    </div>
                  </TableCell>
                  <TableCell>
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                      user.role === "ADMIN"
                        ? "bg-accent text-accent-foreground"
                        : "bg-gray-100 text-gray-800"
                    }`}>
                      {user.role}
                    </span>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {new Date(user.createdAt).toLocaleDateString()}
                  </TableCell>
                  <TableCell>
                    {user.role === "ADMIN" ? (
                      <span className="flex items-center gap-1 text-xs text-primary">
                        <ShieldCheck className="w-3 h-3" /> Admin (always)
                      </span>
                    ) : hasActiveGrant(user) ? (
                      <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                        Granted
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
                        No Access
                      </span>
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-1 flex-wrap">
                      {user.role !== "SUPER_ADMIN" && user.id !== adminId && (
                        <>
                          {hasActiveGrant(user) ? (
                            <Button variant="ghost" size="sm" className="text-red-600" onClick={() => handleRevoke(user.email)}>
                              <Ban className="w-4 h-4 mr-1" />Revoke
                            </Button>
                          ) : user.role === "VIEWER" && (
                            <Button variant="ghost" size="sm" className="text-green-600" onClick={() => setGrantDialog(user)}>
                              <UserPlus className="w-4 h-4 mr-1" />Grant
                            </Button>
                          )}
                          {isSuperAdmin && user.role === "VIEWER" && (
                            <Button variant="ghost" size="sm" className="text-primary" onClick={() => handleRoleChange(user.email, "ADMIN")}>
                              <ShieldPlus className="w-4 h-4 mr-1" />Make Admin
                            </Button>
                          )}
                          {isSuperAdmin && user.role === "ADMIN" && (
                            <Button variant="ghost" size="sm" className="text-muted-foreground" onClick={() => handleRoleChange(user.email, "VIEWER")}>
                              <ShieldMinus className="w-4 h-4 mr-1" />Remove Admin
                            </Button>
                          )}
                        </>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Grant Dialog */}
      <Dialog open={!!grantDialog} onOpenChange={() => setGrantDialog(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Grant Access to {grantDialog?.email}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <Label htmlFor="expires">Expiry Date (optional)</Label>
              <Input
                id="expires"
                type="date"
                value={expiresAt}
                onChange={(e) => setExpiresAt(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="reason">Reason (optional)</Label>
              <Textarea
                id="reason"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Why is access being granted?"
                rows={2}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setGrantDialog(null)}>
              Cancel
            </Button>
            <Button
              onClick={handleGrant}
              disabled={processing}
              className="bg-primary hover:bg-primary/90"
            >
              {processing ? "Granting..." : "Grant Access"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
