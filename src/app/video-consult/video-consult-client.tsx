"use client";
import { ConsultDirectory } from "@/components/consult-directory";
import type { Doctor } from "@/types/database";
export function VideoConsultClient(props: {
  doctors: Doctor[];
  initialDoctorId?: string;
}) {
  return <ConsultDirectory {...props} />;
}
