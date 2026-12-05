"use client";
import {
  createContext,
  useCallback,
  useContext,
  useLayoutEffect,
  useMemo,
  useState,
  isValidElement,
  type ReactNode,
} from "react";
import { usePathname } from "next/navigation";

const HeadingContext = createContext({
  title: "",
  publish: (_title: string) => {},
});
export const PortalHeadingContext = createContext(false);
function headingText(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(headingText).join("");
  if (isValidElement<{ children?: ReactNode; text?: string }>(node))
    return node.props.text || headingText(node.props.children);
  return "";
}
export function PageHeadingProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [heading, setHeading] = useState({ path: "", title: "" });
  const publish = useCallback(
    (title: string) =>
      setHeading((current) =>
        current.path === pathname && current.title === title
          ? current
          : { path: pathname, title },
      ),
    [pathname],
  );
  const value = useMemo(
    () => ({ title: heading.path === pathname ? heading.title : "", publish }),
    [heading, pathname, publish],
  );
  return (
    <HeadingContext.Provider value={value}>{children}</HeadingContext.Provider>
  );
}
export const usePageHeading = () => useContext(HeadingContext);
/** Keep one semantic heading while moving its visible label into the sticky header. */
export function PageHeading({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  const { publish } = usePageHeading();
  const inPortal = useContext(PortalHeadingContext);
  const title = headingText(children);
  useLayoutEffect(() => {
    publish(title);
  }, [publish, title]);
  return inPortal ? null : <h1 className={className}>{children}</h1>;
}
