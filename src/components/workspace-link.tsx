"use client";
import NextLink, { useLinkStatus } from "next/link";
import { LoaderCircle } from "lucide-react";
import { usePathname } from "next/navigation";
import type { ComponentProps } from "react";
import { workspaceHref } from "@/lib/workspace-navigation";

export default function WorkspaceLink(props: ComponentProps<typeof NextLink>) {
  const pathname = usePathname() || "/";
  const href =
    typeof props.href === "string"
      ? workspaceHref(pathname, props.href)
      : props.href;
  return (
    <NextLink {...props} href={href}>
      {props.children}
      <LinkPending />
    </NextLink>
  );
}

function LinkPending() {
  const { pending } = useLinkStatus();
  return pending ? (
    <LoaderCircle
      className="link-pending-indicator motion-safe:animate-spin"
      aria-label="Loading destination"
      role="status"
    />
  ) : null;
}
