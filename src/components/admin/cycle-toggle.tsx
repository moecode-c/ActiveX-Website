"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { DoorClosed, DoorOpen } from "lucide-react";
import { Button, Field, Input } from "@/components/ui";
import { Modal, useToast } from "@/components/ui/overlays";
import { setApplicationsOpen } from "@/app/actions/applications";

export function CycleToggle({ open, cycle }: { open: boolean; cycle: string }) {
  const router = useRouter();
  const { toast } = useToast();
  const [modal, setModal] = React.useState(false);
  const [name, setName] = React.useState(cycle);
  const [pending, startTransition] = React.useTransition();

  const apply = (next: boolean) =>
    startTransition(async () => {
      const res = await setApplicationsOpen(next, next ? name : undefined);
      if (res.ok) {
        toast(res.message ?? "Saved.", "success");
        setModal(false);
        router.refresh();
      } else {
        toast(res.error, "error");
      }
    });

  return (
    <>
      <Button
        variant={open ? "outline" : "spark"}
        icon={open ? <DoorClosed className="size-4" /> : <DoorOpen className="size-4" />}
        onClick={() => (open ? apply(false) : setModal(true))}
        loading={pending}
      >
        {open ? "Close applications" : "Open applications"}
      </Button>

      <Modal
        open={modal}
        onClose={() => setModal(false)}
        title="Open a recruitment cycle"
        description="Name the cycle so applications are grouped by semester."
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setModal(false)}>
              Cancel
            </Button>
            <Button variant="spark" loading={pending} onClick={() => apply(true)}>
              Open applications
            </Button>
          </>
        }
      >
        <Field label="Cycle name" hint="e.g. Fall 2026 recruitment">
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Fall 2026 recruitment"
          />
        </Field>
      </Modal>
    </>
  );
}
