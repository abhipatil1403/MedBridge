"use client";
import NextLink from "next/link";
import { usePathname } from "next/navigation";
import type { ComponentProps } from "react";
import { workspaceHref } from "@/lib/workspace-navigation";

export default function WorkspaceLink(props: ComponentProps<typeof NextLink>) {
  const pathname = usePathname() || "/";
  const href =
    typeof props.href === "string"
      ? workspaceHref(pathname, props.href)
      : props.href;
  return <NextLink {...props} href={href} />;
}
