"use client";

import React, { useEffect, Suspense } from "react";
import { useParams, useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

function DashboardPetRedirectContent() {
  const router = useRouter();
  const params = useParams();
  const petId = typeof params?.id === "string" ? params.id : "";

  useEffect(() => {
    if (petId) {
      router.replace(`/dashboard/pet/${petId}/edit`);
    } else {
      router.replace("/dashboard");
    }
  }, [petId, router]);

  return (
    <main className="min-h-screen bg-petlight flex items-center justify-center">
      <Loader2 className="w-8 h-8 animate-spin text-petgreen" />
    </main>
  );
}

export default function DashboardPetRedirectPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-petlight flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-petgreen" />
        </main>
      }
    >
      <DashboardPetRedirectContent />
    </Suspense>
  );
}