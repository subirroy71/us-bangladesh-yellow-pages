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
import { UserPlus, Ban } from "lucide-react";
import type { AccessGrantWithUsers } from "@/types";

interface Props {
  grants: AccessGrantWithUsers[];
}

export function UsersTable({ grants }: Props) {
  const router = useRouter();
  const [grantDialog, setGrantDialog] = useState(false);
  const [selectedEmail, setSelectedEmail] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [reason, setReason] = useState("");
  const [processing, setProcessing] = useState(false);

  const handleGrant = async () => {
    if (!selectedEmail) return;
    setProcessing(true);

    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "GRANT",
          email: selectedEmail,
          expiresAt: expiresAt || null,
          reason,
        }),
      });

      if (res.ok) {
        router.refresh();
        setGrantDialog(false);
        setSelectedEmail("");
        setExpiresAt("");
        setReason("");
      }
    } finally {
      setProcessing(false);
    }
  };

  const handleRevoke = async (grantId: string) => {
    const res = await fetch("/api/admin/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "REVOKE",
        grantId,
      }),
    });

    if (res.ok) {
      router.refresh();
    }
  };

  const isActive = (grant: AccessGrantWithUsers) => {
    if (grant.revokedAt) return false;
    if (grant.expiresAt && new Date(grant.expiresAt) < new Date()) return false;
    return true;
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <p className="text-sm text-gray-500">
          Manage which users can view the directory.
        </p>
        <Button
          onClick={() => setGrantDialog(true)}
          className="bg-amber-600 hover:bg-amber-700"
        >
          <UserPlus className="w-4 h-4 mr-2" />
          Grant Access
        </Button>
      </div>

      <div className="border rounded-lg bg-white">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>User</TableHead>
              <TableHead>Granted By</TableHead>
              <TableHead>Granted On</TableHead>
              <TableHead>Expires</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {grants.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={6}
                  className="text-center py-8 text-gray-500"
                >
                  No access grants yet.
                </TableCell>
              </TableRow>
            ) : (
              grants.map((grant) => (
                <TableRow key={grant.id}>
                  <TableCell>
                    <div>
                      <p className="font-medium">
                        {grant.grantedTo.name || "—"}
                      </p>
                      <p className="text-sm text-gray-500">
                        {grant.grantedTo.email}
                      </p>
                    </div>
                  </TableCell>
                  <TableCell className="text-sm text-gray-500">
                    {grant.grantedBy.email}
                  </TableCell>
                  <TableCell className="text-sm text-gray-500">
                    {new Date(grant.createdAt).toLocaleDateString()}
                  </TableCell>
                  <TableCell className="text-sm text-gray-500">
                    {grant.expiresAt
                      ? new Date(grant.expiresAt).toLocaleDateString()
                      : "Never"}
                  </TableCell>
                  <TableCell>
                    {isActive(grant) ? (
                      <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                        Active
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                        {grant.revokedAt ? "Revoked" : "Expired"}
                      </span>
                    )}
                  </TableCell>
                  <TableCell>
                    {isActive(grant) && (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-red-600"
                        onClick={() => handleRevoke(grant.id)}
                      >
                        <Ban className="w-4 h-4 mr-1" />
                        Revoke
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Grant Dialog */}
      <Dialog open={grantDialog} onOpenChange={setGrantDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Grant Directory Access</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <Label htmlFor="email">User Email</Label>
              <Input
                id="email"
                type="email"
                value={selectedEmail}
                onChange={(e) => setSelectedEmail(e.target.value)}
                placeholder="user@example.com"
              />
              <p className="text-xs text-gray-500 mt-1">
                The user must have signed in at least once with Google.
              </p>
            </div>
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
            <Button variant="outline" onClick={() => setGrantDialog(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleGrant}
              disabled={processing || !selectedEmail}
              className="bg-amber-600 hover:bg-amber-700"
            >
              {processing ? "Granting..." : "Grant Access"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
