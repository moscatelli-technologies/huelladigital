"use client";

import React, { useState, useEffect, useCallback, Suspense } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabaseClient";
import { ArrowLeft, AlertCircle, Loader2, RefreshCw } from "lucide-react";
import PatientClinicalHeader, {
  PatientData,
  OwnerInfo,
  CardRelation,
  ActiveWaitingEntry,
} from "@/components/vet/PatientClinicalHeader";
import NewConsultationForm, {
  VetProfileState,
} from "@/components/vet/NewConsultationForm";
import MedicalHistoryList, {
  Consultation,
} from "@/components/vet/MedicalHistoryList";

function extractFirst<T>(val: T | T[] | null | undefined): T | null {
  if (Array.isArray(val)) return val[0] || null;
  return val || null;
}

function extractUid(
  cards: CardRelation | CardRelation[] | null | undefined
): string {
  if (Array.isArray(cards) && cards.length > 0) return cards[0]?.uid || "N/A";
  if (!Array.isArray(cards) && cards?.uid) return cards.uid;
  return "N/A";
}

function VetPatientDetailContent() {
  const params = useParams();
  const patientId = typeof params?.id === "string" ? params.id : "";

  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [isVet, setIsVet] = useState(false);
  const [vetProfile, setVetProfile] = useState<VetProfileState | null>(null);
  const [patient, setPatient] = useState<PatientData | null>(null);
  const [consultations, setConsultations] = useState<Consultation[]>([]);
  const [activeTurn, setActiveTurn] = useState<ActiveWaitingEntry | null>(null);

  const loadPatientData = useCallback(
    async (isMountedCheck?: () => boolean) => {
      const stillMounted = () => (isMountedCheck ? isMountedCheck() : true);

      if (!patientId) {
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      setLoadError(null);

      try {
        const [petRes, recordsRes, authRes] = await Promise.all([
          supabase
            .from("pets")
            .select(
              `
              id,
              name,
              species,
              breed,
              sex,
              reproductive_status,
              birth_date,
              avatar_url,
              emergency_notes,
              weight,
              profiles (full_name, location, phone),
              cards (uid)
            `
            )
            .eq("id", patientId)
            .single(),
          supabase
            .from("medical_records")
            .select(
              `
              id,
              created_at,
              visit_type,
              diagnosis,
              weight,
              temperature,
              vaccine_details,
              attachment_url,
              profiles (full_name),
              vet_profiles (license_number)
            `
            )
            .eq("pet_id", patientId)
            .order("created_at", { ascending: false }),
          supabase.auth.getUser(),
        ]);

        if (!stillMounted()) return;

        if (petRes.error || !petRes.data) {
          setPatient(null);
          return;
        }

        setPatient(petRes.data as PatientData);

        if (!recordsRes.error && recordsRes.data) {
          const mappedRecords: Consultation[] = recordsRes.data.map(
            (r: any) => {
              const p = extractFirst<{ full_name?: string }>(r.profiles);
              const vp = extractFirst<{ license_number?: string }>(
                r.vet_profiles
              );
              return {
                id: r.id,
                created_at: new Date(r.created_at).toLocaleDateString("es-AR"),
                visit_type: r.visit_type || "Consulta Médica",
                diagnosis: r.diagnosis || "Sin observaciones",
                weight:
                  r.weight !== null && r.weight !== undefined
                    ? String(r.weight)
                    : "-",
                temperature:
                  r.temperature !== null && r.temperature !== undefined
                    ? String(r.temperature)
                    : "-",
                vaccine_details: r.vaccine_details || null,
                attachment_url: r.attachment_url || null,
                vetName: p?.full_name || "Clínica / Profesional",
                license: vp?.license_number || "S/M",
              };
            }
          );
          setConsultations(mappedRecords);
        }

        const user = authRes.error ? null : authRes.data.user;

        if (user) {
          const { data: profile } = await supabase
            .from("profiles")
            .select(
              "role, full_name, branch_id, vet_profiles(license_number, branch_id, status)"
            )
            .eq("id", user.id)
            .single();

          if (!stillMounted()) return;

          const vp = extractFirst<{
            license_number?: string;
            branch_id?: string | null;
            status?: string;
          }>(profile?.vet_profiles as any);

          const isApprovedVet =
            profile?.role === "vet" && vp?.status === "approved";

          if (isApprovedVet) {
            setIsVet(true);
            const resolvedBranchId = vp?.branch_id || profile?.branch_id || null;
            setVetProfile({
              id: user.id,
              name: profile?.full_name || "Veterinario",
              license: vp?.license_number || "Matrícula Verificada",
              branchId: resolvedBranchId,
            });

            if (resolvedBranchId) {
              const { data: turnData } = await supabase
                .from("waiting_room")
                .select("id, visit_type, priority, reception_notes, status")
                .eq("branch_id", resolvedBranchId)
                .eq("pet_id", patientId)
                .in("status", ["in_consultation", "waiting"])
                .order("created_at", { ascending: false })
                .limit(1)
                .maybeSingle();

              if (!stillMounted()) return;

              if (turnData) {
                setActiveTurn(turnData as ActiveWaitingEntry);
              }
            }
          }
        }
      } catch (error) {
        console.error("Error cargando ficha clínica:", error);
        if (stillMounted()) {
          setLoadError(
            "No pudimos cargar la ficha clínica. Revisá tu conexión e intentá nuevamente."
          );
        }
      } finally {
        if (stillMounted()) {
          setIsLoading(false);
        }
      }
    },
    [patientId]
  );

  useEffect(() => {
    let isMounted = true;
    loadPatientData(() => isMounted);
    return () => {
      isMounted = false;
    };
  }, [loadPatientData]);

  const handleConsultationSaved = (
    entry: Consultation,
    updatedWeight: number | null,
    closedTurn: boolean
  ) => {
    setConsultations((prev) => [entry, ...prev]);
    if (updatedWeight !== null) {
      setPatient((prev) => (prev ? { ...prev, weight: updatedWeight } : prev));
    }
    if (closedTurn) {
      setActiveTurn(null);
    }
  };

  if (isLoading) {
    return (
      <main className="min-h-screen bg-petlight pb-14">
        <nav className="bg-petblue h-16 border-b border-white/10" />
        <div className="max-w-6xl mx-auto px-4 mt-6 space-y-6 animate-pulse">
          <div className="bg-white rounded-2xl border border-slate-200/70 p-6 h-36" />
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="bg-white rounded-2xl border border-slate-200/70 p-6 h-96" />
            <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/70 p-6 h-96" />
          </div>
        </div>
      </main>
    );
  }

  if (loadError) {
    return (
      <main className="min-h-screen bg-petlight flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl border border-slate-200/70 p-8 max-w-md w-full text-center space-y-4">
          <AlertCircle className="w-10 h-10 text-red-500 mx-auto" />
          <div className="space-y-1">
            <h1 className="text-base font-bold text-petblue">
              Error al cargar la ficha
            </h1>
            <p className="text-sm text-slate-500">{loadError}</p>
          </div>
          <button
            type="button"
            onClick={() => loadPatientData()}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 bg-petblue hover:bg-[#0b1f33] text-white text-sm font-bold px-5 rounded-xl transition-colors cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Reintentar</span>
          </button>
        </div>
      </main>
    );
  }

  if (!patient) {
    return (
      <main className="min-h-screen bg-petlight flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl border border-slate-200/70 p-8 max-w-md w-full text-center space-y-4">
          <AlertCircle className="w-10 h-10 text-slate-300 mx-auto" />
          <div className="space-y-1">
            <h1 className="text-lg font-bold text-petblue">
              Ficha no encontrada
            </h1>
            <p className="text-sm text-slate-500">
              No encontramos una mascota asociada a este identificador.
            </p>
          </div>
          <Link
            href="/"
            className="min-h-[44px] inline-flex items-center justify-center px-5 rounded-xl bg-petblue text-white text-sm font-bold hover:bg-[#0b1f33] transition-colors"
          >
            Volver al inicio
          </Link>
        </div>
      </main>
    );
  }

  const petUid = extractUid(patient.cards);
  const owner = extractFirst<OwnerInfo>(patient.profiles);

  return (
    <main className="min-h-screen bg-petlight text-petblue pb-14 overflow-x-hidden">
      {/* Barra Superior */}
      <nav className="bg-petblue text-white border-b border-white/10">
        <div className="max-w-6xl mx-auto px-4 py-3.5 flex flex-wrap justify-between items-center gap-3">
          <Link
            href={
              isVet
                ? "/vet/dashboard"
                : `/pet/${petUid !== "N/A" ? petUid : patientId}`
            }
            className="min-h-[44px] inline-flex items-center gap-2 text-xs font-semibold text-slate-200 hover:text-white hover:bg-white/10 px-3.5 rounded-xl border border-white/15 transition-colors"
          >
            <ArrowLeft className="w-4 h-4 text-petgreen" />
            <span>
              {isVet ? "Volver al Panel Clínico" : "Volver a la Ficha Pública"}
            </span>
          </Link>

          <span
            className={`min-h-[44px] inline-flex items-center gap-2 text-xs px-3.5 rounded-xl border font-semibold whitespace-nowrap ${
              isVet
                ? "bg-white/10 text-white border-white/15"
                : "bg-white/5 text-slate-300 border-white/10"
            }`}
          >
            <span
              className={`w-2 h-2 rounded-full ${
                isVet ? "bg-petgreen" : "bg-slate-400"
              }`}
            />
            <span>
              {isVet ? "Modo Clínico Activo" : "Modo Lectura (Emergencia)"}
            </span>
          </span>
        </div>
      </nav>

      <div className="max-w-6xl mx-auto px-4 mt-6 space-y-6">
        <PatientClinicalHeader
          patient={patient}
          petUid={petUid}
          owner={owner}
          isVet={isVet}
          activeTurn={activeTurn}
        />

        <div
          className={`grid grid-cols-1 ${
            isVet ? "lg:grid-cols-12" : "lg:grid-cols-1 max-w-4xl mx-auto"
          } gap-6 items-start`}
        >
          {isVet && vetProfile && (
            <NewConsultationForm
              patientId={patientId}
              vetProfile={vetProfile}
              activeTurn={activeTurn}
              onConsultationSaved={handleConsultationSaved}
            />
          )}

          <MedicalHistoryList consultations={consultations} isVet={isVet} />
        </div>
      </div>
    </main>
  );
}

export default function VetPatientDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-petlight flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-petgreen" />
        </div>
      }
    >
      <VetPatientDetailContent />
    </Suspense>
  );
}