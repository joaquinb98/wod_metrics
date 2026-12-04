"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { deleteRunAction } from "@/app/actions/run-actions";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";

type RunDeleteButtonProps = {
  runId: string;
  redirectTo?: string;
};

export function RunDeleteButton({ runId, redirectTo = "/runs" }: RunDeleteButtonProps) {
  const router = useRouter();
  const [showConfirm, setShowConfirm] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleDelete() {
    setErrorMessage(null);
    startTransition(async () => {
      const result = await deleteRunAction({ runId });
      if (!result.ok) {
        setErrorMessage(result.error.message);
        return;
      }
      setShowConfirm(false);
      router.push(redirectTo);
      router.refresh();
    });
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setShowConfirm(true)}
        className="rounded-xl bg-rose-600 px-3 py-2 text-sm font-medium text-white hover:bg-rose-500"
      >
        Delete run
      </button>
      {errorMessage ? <p className="text-sm text-rose-600">{errorMessage}</p> : null}
      <ConfirmDialog
        open={showConfirm}
        title="Delete run?"
        description="This will permanently remove the run and its splits."
        confirmLabel="Delete"
        onCancel={() => setShowConfirm(false)}
        onConfirm={handleDelete}
        isLoading={isPending}
      />
    </>
  );
}
