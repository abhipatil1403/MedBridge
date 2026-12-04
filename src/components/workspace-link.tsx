"use client";
import NextLink, { useLinkStatus } from "next/link";
import { LoaderCircle } from "lucide-react";
import { usePathname } from "next/navigation";
import type { ComponentProps } from "react";
import { workspaceHref, localTabDestination } from "@/lib/workspace-navigation";

export default function WorkspaceLink(props: ComponentProps<typeof NextLink>) {
  const pathname = usePathname() || "/";
  const href =
    typeof props.href === "string"
      ? workspaceHref(pathname, props.href)
      : props.href;
  return (
    <NextLink
      {...props}
      href={href}
      prefetch={
        typeof href === "string" &&
        href.split("?")[0] === pathname &&
        href.includes("tab=")
          ? false
          : props.prefetch
      }
      onNavigate={(event) => {
        let prevented = false;
        props.onNavigate?.({
          preventDefault: () => {
            prevented = true;
            event.preventDefault();
          },
        });
        if (prevented || typeof href !== "string") return;
        const local = localTabDestination(window.location.href, href);
        if (local) {
          event.preventDefault();
          window.history.pushState(null, "", local);
        }
      }}
    >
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
