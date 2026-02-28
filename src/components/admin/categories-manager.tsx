"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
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
import {
  ChevronUp,
  ChevronDown,
  Plus,
  Pencil,
  Layers,
} from "lucide-react";
import { cn } from "@/lib/utils";

type CategoryRow = {
  id: string;
  name: string;
  groupId: string;
  sortOrder: number;
  isActive: boolean;
  _count: { listings: number };
};

type GroupRow = {
  id: string;
  name: string;
  sortOrder: number;
  isActive: boolean;
  categories: CategoryRow[];
};

interface Props {
  groups: GroupRow[];
}

type DialogState =
  | { type: "add-group" }
  | { type: "edit-group"; group: GroupRow }
  | { type: "disable-group"; group: GroupRow }
  | { type: "add-category"; groupId: string }
  | { type: "edit-category"; category: CategoryRow }
  | { type: "disable-category"; category: CategoryRow }
  | null;

export function CategoriesManager({ groups }: Props) {
  const router = useRouter();
  const [selectedGroupId, setSelectedGroupId] = useState<string | null>(
    groups[0]?.id ?? null
  );
  const [dialog, setDialog] = useState<DialogState>(null);
  const [nameInput, setNameInput] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const selectedGroup = groups.find((g) => g.id === selectedGroupId) ?? null;

  const callApi = async (body: Record<string, unknown>) => {
    const res = await fetch("/api/admin/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error ?? "Request failed");
    return data;
  };

  const openDialog = (d: DialogState) => {
    setError("");
    if (d?.type === "edit-group") setNameInput(d.group.name);
    else if (d?.type === "edit-category") setNameInput(d.category.name);
    else setNameInput("");
    setDialog(d);
  };

  const handleSave = async () => {
    if (!dialog) return;
    setSaving(true);
    setError("");
    try {
      switch (dialog.type) {
        case "add-group":
          await callApi({ action: "CREATE_GROUP", name: nameInput });
          break;
        case "edit-group":
          await callApi({
            action: "UPDATE_GROUP",
            groupId: dialog.group.id,
            name: nameInput,
          });
          break;
        case "disable-group":
          await callApi({
            action: "UPDATE_GROUP",
            groupId: dialog.group.id,
            isActive: dialog.group.isActive ? false : true,
          });
          break;
        case "add-category":
          await callApi({
            action: "CREATE_CATEGORY",
            groupId: dialog.groupId,
            name: nameInput,
          });
          break;
        case "edit-category":
          await callApi({
            action: "UPDATE_CATEGORY",
            categoryId: dialog.category.id,
            name: nameInput,
          });
          break;
        case "disable-category":
          await callApi({
            action: "UPDATE_CATEGORY",
            categoryId: dialog.category.id,
            isActive: dialog.category.isActive ? false : true,
          });
          break;
      }
      setDialog(null);
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "An error occurred");
    } finally {
      setSaving(false);
    }
  };

  const handleReorder = async (
    type: "group" | "category",
    id: string,
    direction: "up" | "down"
  ) => {
    try {
      if (type === "group") {
        await callApi({ action: "REORDER_GROUP", groupId: id, direction });
      } else {
        await callApi({
          action: "REORDER_CATEGORY",
          categoryId: id,
          direction,
        });
      }
      router.refresh();
    } catch {
      // ignore reorder errors silently
    }
  };

  const isNameDialog =
    dialog?.type === "add-group" ||
    dialog?.type === "edit-group" ||
    dialog?.type === "add-category" ||
    dialog?.type === "edit-category";

  const isDisableDialog =
    dialog?.type === "disable-group" || dialog?.type === "disable-category";

  const dialogTitle = () => {
    if (!dialog) return "";
    if (dialog.type === "add-group") return "Add Category Group";
    if (dialog.type === "edit-group") return "Rename Group";
    if (dialog.type === "add-category") return "Add Category";
    if (dialog.type === "edit-category") return "Rename Category";
    if (dialog.type === "disable-group")
      return dialog.group.isActive ? "Disable Group" : "Enable Group";
    if (dialog.type === "disable-category")
      return dialog.category.isActive ? "Disable Category" : "Enable Category";
    return "";
  };

  const confirmLabel = () => {
    if (saving) return "Saving…";
    if (dialog?.type === "disable-group")
      return dialog.group.isActive ? "Disable" : "Enable";
    if (dialog?.type === "disable-category")
      return dialog.category.isActive ? "Disable" : "Enable";
    return "Save";
  };

  const confirmVariant = () => {
    if (
      dialog?.type === "disable-group" &&
      dialog.group.isActive
    )
      return "destructive" as const;
    if (
      dialog?.type === "disable-category" &&
      dialog.category.isActive
    )
      return "destructive" as const;
    return "default" as const;
  };

  return (
    <div className="flex gap-6 items-start">
      {/* Left Panel: Groups */}
      <div className="w-72 shrink-0 bg-card border rounded-lg overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b bg-muted">
          <h2 className="text-sm font-semibold text-foreground flex items-center gap-2">
            <Layers className="w-4 h-4" /> Groups
          </h2>
          <Button
            size="sm"
            variant="outline"
            className="h-7 text-xs"
            onClick={() => openDialog({ type: "add-group" })}
          >
            <Plus className="w-3 h-3 mr-1" /> Add
          </Button>
        </div>

        <ul className="divide-y">
          {groups.length === 0 && (
            <li className="px-4 py-6 text-center text-sm text-muted-foreground">
              No groups yet
            </li>
          )}
          {groups.map((group, idx) => (
            <li
              key={group.id}
              onClick={() => setSelectedGroupId(group.id)}
              className={cn(
                "flex items-center gap-2 px-3 py-2.5 cursor-pointer transition-colors",
                selectedGroupId === group.id
                  ? "bg-brand-muted border-l-2 border-primary"
                  : "hover:bg-muted border-l-2 border-transparent"
              )}
            >
              <div className="flex flex-col gap-0.5 mr-auto min-w-0">
                <span
                  className={cn(
                    "text-sm font-medium truncate",
                    !group.isActive && "text-muted-foreground"
                  )}
                >
                  {group.name}
                </span>
                <span className="text-xs text-muted-foreground">
                  {group.categories.length} categor
                  {group.categories.length !== 1 ? "ies" : "y"}
                  {!group.isActive && (
                    <span className="ml-1 inline-flex items-center rounded-full bg-red-100 px-1.5 py-0.5 text-xs font-medium text-red-700">
                      Inactive
                    </span>
                  )}
                </span>
              </div>

              <div
                className="flex flex-col gap-0.5"
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  disabled={idx === 0}
                  className="p-0.5 rounded hover:bg-muted disabled:opacity-30"
                  onClick={() => handleReorder("group", group.id, "up")}
                >
                  <ChevronUp className="w-3.5 h-3.5" />
                </button>
                <button
                  disabled={idx === groups.length - 1}
                  className="p-0.5 rounded hover:bg-muted disabled:opacity-30"
                  onClick={() => handleReorder("group", group.id, "down")}
                >
                  <ChevronDown className="w-3.5 h-3.5" />
                </button>
              </div>

              <div
                className="flex flex-col gap-0.5"
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  className="p-1 rounded hover:bg-muted text-muted-foreground"
                  title="Rename"
                  onClick={() => openDialog({ type: "edit-group", group })}
                >
                  <Pencil className="w-3 h-3" />
                </button>
                <button
                  className={cn(
                    "px-1.5 py-0.5 rounded text-xs font-medium",
                    group.isActive
                      ? "bg-red-50 text-red-600 hover:bg-red-100"
                      : "bg-green-50 text-green-600 hover:bg-green-100"
                  )}
                  onClick={() =>
                    openDialog({ type: "disable-group", group })
                  }
                >
                  {group.isActive ? "Off" : "On"}
                </button>
              </div>
            </li>
          ))}
        </ul>
      </div>

      {/* Right Panel: Categories */}
      <div className="flex-1 bg-card border rounded-lg overflow-hidden">
        {!selectedGroup ? (
          <div className="flex items-center justify-center h-48 text-muted-foreground text-sm">
            Select a group to manage its categories
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between px-4 py-3 border-b bg-muted">
              <h2 className="text-sm font-semibold text-foreground">
                {selectedGroup.name}
                {!selectedGroup.isActive && (
                  <span className="ml-2 inline-flex items-center rounded-full bg-red-100 px-2 py-0.5 text-xs font-medium text-red-700">
                    Inactive
                  </span>
                )}
              </h2>
              <Button
                size="sm"
                variant="outline"
                className="h-7 text-xs"
                onClick={() =>
                  openDialog({
                    type: "add-category",
                    groupId: selectedGroup.id,
                  })
                }
              >
                <Plus className="w-3 h-3 mr-1" /> Add Category
              </Button>
            </div>

            <ul className="divide-y">
              {selectedGroup.categories.length === 0 && (
                <li className="px-4 py-8 text-center text-sm text-muted-foreground">
                  No categories yet. Add one above.
                </li>
              )}
              {selectedGroup.categories.map((cat, idx) => (
                <li
                  key={cat.id}
                  className="flex items-center gap-3 px-4 py-3"
                >
                  <div className="flex flex-col gap-0.5">
                    <button
                      disabled={idx === 0}
                      className="p-0.5 rounded hover:bg-muted disabled:opacity-30"
                      onClick={() => handleReorder("category", cat.id, "up")}
                    >
                      <ChevronUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      disabled={idx === selectedGroup.categories.length - 1}
                      className="p-0.5 rounded hover:bg-muted disabled:opacity-30"
                      onClick={() =>
                        handleReorder("category", cat.id, "down")
                      }
                    >
                      <ChevronDown className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="flex-1 min-w-0">
                    <span
                      className={cn(
                        "text-sm font-medium",
                        !cat.isActive && "text-muted-foreground"
                      )}
                    >
                      {cat.name}
                    </span>
                    {!cat.isActive && (
                      <span className="ml-2 inline-flex items-center rounded-full bg-red-100 px-1.5 py-0.5 text-xs font-medium text-red-700">
                        Inactive
                      </span>
                    )}
                    <p className="text-xs text-muted-foreground">
                      {cat._count.listings} listing
                      {cat._count.listings !== 1 ? "s" : ""}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-7 text-xs text-muted-foreground"
                      onClick={() =>
                        openDialog({ type: "edit-category", category: cat })
                      }
                    >
                      <Pencil className="w-3 h-3 mr-1" /> Rename
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className={cn(
                        "h-7 text-xs",
                        cat.isActive
                          ? "text-red-600 hover:text-red-700"
                          : "text-green-600 hover:text-green-700"
                      )}
                      onClick={() =>
                        openDialog({ type: "disable-category", category: cat })
                      }
                    >
                      {cat.isActive ? "Disable" : "Enable"}
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>

      {/* Name Dialog (Add / Edit) */}
      <Dialog
        open={!!dialog && isNameDialog}
        onOpenChange={(open) => !open && setDialog(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{dialogTitle()}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div>
              <Label htmlFor="cat-name">Name</Label>
              <Input
                id="cat-name"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSave()}
                placeholder="Enter name…"
                className="mt-1"
                autoFocus
              />
            </div>
            {error && <p className="text-sm text-red-600">{error}</p>}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialog(null)}>
              Cancel
            </Button>
            <Button
              onClick={handleSave}
              disabled={saving || !nameInput.trim()}
              className="bg-primary hover:bg-primary/90"
            >
              {saving ? "Saving…" : "Save"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Disable / Enable Confirmation Dialog */}
      <Dialog
        open={!!dialog && isDisableDialog}
        onOpenChange={(open) => !open && setDialog(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{dialogTitle()}</DialogTitle>
          </DialogHeader>
          <div className="py-2">
            {dialog?.type === "disable-group" && dialog.group.isActive && (
              <p className="text-sm text-muted-foreground">
                Disabling{" "}
                <strong>{dialog.group.name}</strong> will hide all its
                categories from the submission form. Existing listings are
                unaffected.
              </p>
            )}
            {dialog?.type === "disable-group" && !dialog.group.isActive && (
              <p className="text-sm text-muted-foreground">
                Re-enable <strong>{dialog.group.name}</strong>? Its active
                categories will reappear in the submission form.
              </p>
            )}
            {dialog?.type === "disable-category" &&
              dialog.category.isActive && (
                <p className="text-sm text-muted-foreground">
                  Disabling{" "}
                  <strong>{dialog.category.name}</strong> will hide it from
                  the submission form. Existing listings using this category
                  are unaffected.
                </p>
              )}
            {dialog?.type === "disable-category" &&
              !dialog.category.isActive && (
                <p className="text-sm text-muted-foreground">
                  Re-enable <strong>{dialog.category.name}</strong>? It will
                  reappear in the submission form.
                </p>
              )}
            {error && (
              <p className="mt-2 text-sm text-red-600">{error}</p>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialog(null)}>
              Cancel
            </Button>
            <Button
              variant={confirmVariant()}
              onClick={handleSave}
              disabled={saving}
            >
              {confirmLabel()}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
