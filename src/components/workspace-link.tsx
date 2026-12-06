"use client";
import NextLink from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { ComponentProps } from "react";
import { workspaceHref, localTabDestination } from "@/lib/workspace-navigation";

export default function WorkspaceLink(props: ComponentProps<typeof NextLink>) {
  const pathname = usePathname() || "/";
  const router = useRouter();
  const href =
    typeof props.href === "string"
      ? workspaceHref(pathname, props.href)
      : props.href;
  return (
    <NextLink
      {...props}
      href={href}
      onMouseEnter={(event) => {
        props.onMouseEnter?.(event);
        if (
          typeof href === "string" &&
          /^\/(?:workspace|profile|patient|ops|provider|admin|partner|compliance)(?:\/|\?|$)/.test(
            href,
          ) &&
          href.split("?")[0] !== pathname
        )
          router.prefetch(href);
      }}
      onFocus={(event) => {
        props.onFocus?.(event);
        if (
          typeof href === "string" &&
          href.startsWith("/") &&
          !href.startsWith("//") &&
          href.split("?")[0] !== pathname
        )
          router.prefetch(href);
      }}
      prefetch={
        typeof href === "string" &&
        href.split("?")[0] === pathname &&
        href.includes("tab=")
          ? false
          : props.prefetch !== undefined
            ? props.prefetch
            : typeof href === "string" &&
                /^\/(?:hospitals?|doctors?|treatments|city|cost-comparison|search)(?:\/|\?|$)/.test(
                  href,
                )
              ? true
              : undefined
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
    </NextLink>
  );
}
