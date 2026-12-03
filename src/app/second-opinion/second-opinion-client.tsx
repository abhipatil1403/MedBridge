"use client";
import { ConsultDirectory } from "@/components/consult-directory";
import type { Doctor } from "@/types/database";
export function SecondOpinionClient({ doctors }: { doctors: Doctor[] }) {
  return <ConsultDirectory doctors={doctors} written />;
}
