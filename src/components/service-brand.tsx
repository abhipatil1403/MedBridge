"use client";
import { useState } from "react";
const files: Record<string, string> = {
  Skyscanner: "skyscanner",
  Ixigo: "ixigo",
  MakeMyTrip: "makemytrip",
  Cleartrip: "cleartrip",
  Goibibo: "goibibo",
};
export function ServiceBrand({ name }: { name: string }) {
  const [failed, setFailed] = useState(false);
  return (
    <span className="service-brand">
      <span className="service-brand-image" aria-hidden="true">
        {!failed && files[name] ? (
          <img
            src={`/images/services/${files[name]}.webp`}
            alt=""
            width={36}
            height={36}
            onError={() => setFailed(true)}
          />
        ) : (
          <span>{name.slice(0, 2)}</span>
        )}
      </span>
      <span>{name}</span>
    </span>
  );
}
