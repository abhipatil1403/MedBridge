import {UiCopy} from "@/components/ui-copy";
import Link from "next/link";
export function PolicyPage({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="container-custom max-w-4xl py-10 sm:py-14">
      <Link href="/" className="text-sm text-[#0b5c4c]">
        <UiCopy value="Home"/>
      </Link>
      <h1 className="editorial-page-title mt-6">{title}</h1>
      <p className="mt-4 text-sm text-slate-500">
        <UiCopy value="Updated 6 December 2026 · Current portal operating policy"/>
      </p>
      <div className="mt-8 space-y-7 [&_h2]:text-xl [&_h2]:font-medium [&_p]:mt-3 [&_p]:leading-7 [&_p]:text-slate-600">
        {children}
      </div>
    </div>
  );
}
