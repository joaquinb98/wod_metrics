import { PendingSignOutButton } from "@/components/auth/pending-sign-out-button";

export default function PendingApprovalPage() {
  return (
    <div className="mx-auto flex min-h-[50vh] max-w-md flex-col items-center justify-center px-4">
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-8 dark:border-amber-800 dark:bg-amber-950/30">
        <h1 className="text-xl font-semibold text-amber-900 dark:text-amber-100">Waiting for admin approval</h1>
        <p className="mt-3 text-sm text-amber-800 dark:text-amber-200">
          Your account has been created and is awaiting approval by an administrator. You will be able to create
          exercises, log sessions, and access the dashboard once approved.
        </p>
        <p className="mt-4 text-sm text-amber-700 dark:text-amber-300">
          Please contact your administrator if you have any questions.
        </p>
        <PendingSignOutButton />
      </div>
    </div>
  );
}
