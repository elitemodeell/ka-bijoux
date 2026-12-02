"use client";

import Link, { useLinkStatus } from "next/link";
import type { ComponentProps } from "react";

function Feedback() {
  const { pending } = useLinkStatus();
  return pending ? <span className="admin-link-progress" role="status"><span className="sr-only">Carregando…</span></span> : null;
}
export default function AdminLink({ children, ...props }: ComponentProps<typeof Link>) {
  return <Link prefetch={false} {...props}>{children}<Feedback /></Link>;
}
