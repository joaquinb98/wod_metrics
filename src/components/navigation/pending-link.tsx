"use client";

import Link, { useLinkStatus } from "next/link";
import { type ReactNode, type ComponentProps } from "react";

type PendingLinkProps = ComponentProps<typeof Link> & {
  children: ReactNode;
  /** Class on the inner wrapper (e.g. `w-full items-start` for block links). */
  contentClassName?: string;
  /** Default `center` for a single line of text; `start` for multi-line / card links. */
  contentAlign?: "center" | "start";
};

/**
 * Visually shows activity while a client-side app navigation to `href` is in flight
 * (uses Next.js `useLinkStatus` — must stay a child of our {@link Link}).
 */
function PendingLinkInner({
  children,
  contentClassName,
  contentAlign
}: {
  children: ReactNode;
  contentClassName?: string;
  contentAlign: "center" | "start";
}) {
  const { pending } = useLinkStatus();
  const align = contentAlign === "start" ? "items-start" : "items-center";
  return (
    <span className={`inline-flex min-h-[1.1em] min-w-0 ${align} gap-1.5 ${contentClassName ?? ""}`}>
      {pending ? (
        <span
          className="inline-block h-3.5 w-3.5 shrink-0 animate-spin rounded-full border-2 border-slate-200 border-t-blue-500 dark:border-slate-600 dark:border-t-blue-400"
          aria-hidden
        />
      ) : null}
      <span className="min-w-0 flex-1">{children}</span>
    </span>
  );
}

export function PendingLink({ children, className, contentClassName, contentAlign = "center", ...rest }: PendingLinkProps) {
  return (
    <Link className={className} {...rest}>
      <PendingLinkInner contentClassName={contentClassName} contentAlign={contentAlign}>
        {children}
      </PendingLinkInner>
    </Link>
  );
}
