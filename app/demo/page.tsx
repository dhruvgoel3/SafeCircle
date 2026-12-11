"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/** The old demo guide now lives at /journey. */
export default function Demo() {
  const router = useRouter();
  useEffect(() => {
    router.replace("/journey");
  }, [router]);
  return null;
}
