"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { deleteSessionAction } from "@/app/actions/session-delete-action";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";

type SessionDeleteButtonProps = {
  sessionId: string;
  redirectTo: string;
};

export function SessionDeleteButton({ sessionId, redirectTo }: SessionDeleteButtonProps) {
  const router = useRouter();
  const [showConfirm, setShowConfirm] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleDelete() {
    setErrorMessage(null);
    startTransition(async () => {
      const result = await deleteSessionAction({ sessionId });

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
        Delete session
      </button>

      {errorMessage ? <p className="text-sm text-rose-600">{errorMessage}</p> : null}

      <ConfirmDialog
        open={showConfirm}
        title="Delete session?"
        description="This will remove the session and trigger PR recalculation."
        confirmLabel="Delete"
        onCancel={() => setShowConfirm(false)}
        onConfirm={handleDelete}
        isLoading={isPending}
      />
    </>
  );
}
