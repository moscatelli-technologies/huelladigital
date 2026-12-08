"use client";

import React, { useState, useEffect, useCallback, useRef, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";
import {
  Stethoscope,
  LogOut,
  Building2,
  AlertCircle,
  RefreshCw,
} from "lucide-react";
import WaitingRoomSection, {
  BranchOption,
} from "@/components/vet/WaitingRoomSection";
import VetPatientRosterSection, {
  PatientRecord,
} from "@/components/vet/VetPatientRosterSection";

interface CardRelation {
  uid: string | null;
}

interface VetProfileSummary {
  full_name: string | null;
  role: string;
  license_number: string;
}

function extractUid(
  cards: CardRelation | CardRelation[] | null | undefined
): string {
  if (Array.isArray(cards) && cards.length > 0) {
    return cards[0]?.uid || "Sin chip vinculado";
  }
  if (!Array.isArray(cards) && cards?.uid) {
    return cards.uid;
  }
  return "Sin chip vinculado";
}

function extractFirst<T>(val: T | T[] | null | undefined): T | null {
  if (Array.isArray(val)) return val[0] || null;
  return val || null;
}

export default function VetDashboardPage() {
  const router = useRouter();
  const audioCtxRef = useRef<AudioContext | null>(null);
  const soundEnabledRef = useRef<boolean>(false);

  const [currentUserId, setCurrentUserId] = useState<string>("");
  const [availableBranches, setAvailableBranches] = useState<BranchOption[]>(
    []
  );
  const [activeBranchId, setActiveBranchId] = useState<string>("");
  const [patients, setPatients] = useState<PatientRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [signingOut, setSigningOut] = useState(false);
  const [vetProfile, setVetProfile] = useState<VetProfileSummary | null>(null);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(false);

  // Cerrar AudioContext al desmontar para evitar fugas de recursos
  useEffect(() => {
    return () => {
      if (audioCtxRef.current && audioCtxRef.current.state !== "closed") {
        audioCtxRef.current.close().catch(() => {});
      }
    };
  }, []);

  const playNotificationSound = useCallback((isUrgent: boolean) => {
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return;

      if (!audioCtxRef.current || audioCtxRef.current.state === "closed") {
        audioCtxRef.current = new AudioCtx();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === "suspended") {
        ctx.resume();
      }

      const playTone = (
        freq: number,
        startOffset: number,
        duration: number
      ) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = isUrgent ? "triangle" : "sine";
        osc.frequency.setValueAtTime(freq, ctx.currentTime + startOffset);
        gain.gain.setValueAtTime(0.001, ctx.currentTime + startOffset);
        gain.gain.exponentialRampToValueAtTime(
          0.18,
          ctx.currentTime + startOffset + 0.02
        );
        gain.gain.exponentialRampToValueAtTime(
          0.001,
          ctx.currentTime + startOffset + duration
        );
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime + startOffset);
        osc.stop(ctx.currentTime + startOffset + duration);
      };

      if (isUrgent) {
        playTone(880, 0, 0.18);
        playTone(1046.5, 0.2, 0.22);
        playTone(880, 0.45, 0.18);
        playTone(1046.5, 0.65, 0.28);
      } else {
        playTone(659.25, 0, 0.18);
        playTone(880, 0.18, 0.28);
      }
    } catch (e) {
      console.error("No se pudo reproducir el sonido de alerta:", e);
    }
  }, []);

  const toggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    soundEnabledRef.current = next;
    if (next) {
      playNotificationSound(false);
    }
  };

  const loadVetDashboard = useCallback(
    async (isMountedCheck?: () => boolean) => {
      const stillMounted = () => (isMountedCheck ? isMountedCheck() : true);

      setLoading(true);
      setFetchError(null);

      try {
        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        if (authError || !user) {
          router.replace("/vet/login");
          return;
        }

        const { data: profile, error: profileError } = await supabase
          .from("profiles")
          .select(
            "full_name, role, branch_id, vet_profiles(license_number, branch_id, status)"
          )
          .eq("id", user.id)
          .single();

        if (profileError || !profile) {
          router.replace("/vet/login");
          return;
        }

        if (profile.role === "reception" || profile.role === "clinic_admin") {
          router.replace("/vet/reception");
          return;
        }

        const allowedRoles = ["vet", "owner", "admin"];
        if (!allowedRoles.includes(profile.role)) {
          router.replace("/vet/login");
          return;
        }

        const vetDetail = extractFirst<any>(profile.vet_profiles);
        if (profile.role === "vet" && vetDetail?.status !== "approved") {
          router.replace("/vet/login");
          return;
        }

        if (!stillMounted()) return;

        setCurrentUserId(user.id);
        setVetProfile({
          full_name: profile.full_name,
          role: profile.role,
          license_number: vetDetail?.license_number || "Matrícula Verificada",
        });

        // Cargar sucursales y padrón de pacientes en paralelo para optimizar 4G
        const [vetBranchesRes, vetPatientsRes] = await Promise.all([
          supabase
            .from("vet_branches")
            .select("branch_id, clinic_branches(id, name, city, clinics(name))")
            .eq("vet_id", user.id),
          supabase
            .from("vet_patients")
            .select(
              `
              pet_id,
              first_scanned_at,
              pets (
                id,
                name,
                species,
                breed,
                emergency_notes,
                profiles (full_name),
                cards (uid)
              )
            `
            )
            .eq("vet_id", user.id)
            .order("first_scanned_at", { ascending: false }),
        ]);

        if (!stillMounted()) return;

        const branchMap = new Map<string, BranchOption>();

        if (vetBranchesRes.data) {
          for (const row of vetBranchesRes.data as any[]) {
            const b = extractFirst<any>(row.clinic_branches);
            const bId = b?.id || row.branch_id;
            if (!bId) continue;
            const clinicObj = extractFirst<{ name?: string }>(b?.clinics);
            const baseName = b?.name || "Sucursal";
            const label = clinicObj?.name
              ? `${clinicObj.name} • ${baseName}`
              : baseName;
            branchMap.set(bId, { id: bId, label });
          }
        }

        const fallbackBranchId =
          vetDetail?.branch_id || profile.branch_id || "";

        if (fallbackBranchId && !branchMap.has(fallbackBranchId)) {
          const { data: singleBranch } = await supabase
            .from("clinic_branches")
            .select("id, name, city, clinics(name)")
            .eq("id", fallbackBranchId)
            .single();

          if (!stillMounted()) return;

          if (singleBranch) {
            const clinicObj = extractFirst<{ name?: string }>(
              (singleBranch as any).clinics
            );
            branchMap.set(fallbackBranchId, {
              id: fallbackBranchId,
              label: clinicObj?.name
                ? `${clinicObj.name} • ${singleBranch.name}`
                : singleBranch.name,
            });
          } else {
            branchMap.set(fallbackBranchId, {
              id: fallbackBranchId,
              label: "Sucursal Asignada",
            });
          }
        }

        const branchList = Array.from(branchMap.values());
        setAvailableBranches(branchList);

        const initialBranchId =
          fallbackBranchId && branchMap.has(fallbackBranchId)
            ? fallbackBranchId
            : branchList[0]?.id || "";
        setActiveBranchId(initialBranchId);

        if (vetPatientsRes.error) {
          throw vetPatientsRes.error;
        }

        if (vetPatientsRes.data) {
          const formattedPatients: PatientRecord[] = vetPatientsRes.data
            .filter((vp: any) => vp.pets !== null)
            .map((vp: any) => {
              const pet = extractFirst<any>(vp.pets);
              const owner = extractFirst<any>(pet?.profiles);
              return {
                id: pet.id,
                name: pet.name,
                species: pet.species,
                breed: pet.breed,
                ownerName: owner?.full_name || "Desconocido",
                uid: extractUid(pet.cards),
                lastVisit: new Date(vp.first_scanned_at).toLocaleDateString(
                  "es-AR"
                ),
                status: pet.emergency_notes
                  ? "Con Condición Médica"
                  : "Estable",
              };
            });
          setPatients(formattedPatients);
        }
      } catch (error) {
        console.error("Error cargando dashboard clínico:", error);
        if (stillMounted()) {
          setFetchError(
            "No pudimos cargar tu portal clínico. Verificá tu conexión e intentá nuevamente."
          );
        }
      } finally {
        if (stillMounted()) {
          setLoading(false);
        }
      }
    },
    [router]
  );

  useEffect(() => {
    let isMounted = true;
    loadVetDashboard(() => isMounted);
    return () => {
      isMounted = false;
    };
  }, [loadVetDashboard]);

  const handleLogout = async () => {
    setSigningOut(true);
    try {
      await supabase.auth.signOut();
      router.replace("/vet/login");
    } finally {
      setSigningOut(false);
    }
  };

  const activeBranchLabel = useMemo(
    () => availableBranches.find((b) => b.id === activeBranchId)?.label || "",
    [availableBranches, activeBranchId]
  );

  return (
    <main className="min-h-screen bg-petlight text-petblue pb-14 overflow-x-hidden">
      {/* Barra Superior */}
      <nav className="bg-petblue text-white border-b border-white/10">
        <div className="max-w-6xl mx-auto px-4 py-3.5 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 bg-white/10 rounded-xl flex items-center justify-center border border-white/10 shrink-0">
              <Stethoscope className="w-5 h-5 text-petgreen" />
            </div>
            <div className="min-w-0">
              <span className="font-bold tracking-tight text-sm sm:text-base block truncate">
                Portal Clínico
                {activeBranchLabel ? ` • ${activeBranchLabel}` : ""}
              </span>
              <span className="text-xs text-slate-300 block truncate">
                {vetProfile?.full_name || "Veterinario"} •{" "}
                {vetProfile?.license_number || "Matrícula Verificada"}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
            <Link
              href="/vet/reception"
              className="min-h-[44px] inline-flex items-center justify-center gap-1.5 bg-white/10 hover:bg-white/20 text-white text-xs font-semibold px-3.5 rounded-xl border border-white/15 transition-colors"
            >
              <Building2 className="w-4 h-4 text-petgreen" />
              <span>Mostrador</span>
            </Link>

            <button
              type="button"
              onClick={handleLogout}
              disabled={signingOut}
              className="min-h-[44px] inline-flex items-center justify-center gap-1.5 text-slate-200 hover:text-white hover:bg-white/10 text-xs font-semibold px-3.5 rounded-xl border border-white/15 transition-colors cursor-pointer disabled:opacity-60 ml-auto sm:ml-0"
            >
              <LogOut className="w-4 h-4" />
              <span>Salir</span>
            </button>
          </div>
        </div>
      </nav>

      <div className="max-w-6xl mx-auto px-4 mt-6 space-y-6">
        {loading ? (
          <div className="space-y-6 animate-pulse">
            <div className="bg-white rounded-2xl border border-slate-200/70 p-6 space-y-4">
              <div className="h-5 w-48 bg-slate-200 rounded" />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="h-28 bg-slate-100 rounded-xl" />
                <div className="h-28 bg-slate-100 rounded-xl" />
              </div>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200/70 p-6 space-y-4">
              <div className="h-5 w-40 bg-slate-200 rounded" />
              <div className="h-40 bg-slate-100 rounded-xl" />
            </div>
          </div>
        ) : fetchError ? (
          <div className="bg-white rounded-2xl border border-slate-200/70 p-10 text-center space-y-4">
            <AlertCircle className="w-10 h-10 text-red-500 mx-auto" />
            <div className="space-y-1">
              <h1 className="text-base font-bold text-petblue">
                Error al cargar el portal clínico
              </h1>
              <p className="text-sm text-slate-500 max-w-md mx-auto">
                {fetchError}
              </p>
            </div>
            <button
              type="button"
              onClick={() => loadVetDashboard()}
              className="min-h-[44px] inline-flex items-center justify-center gap-2 bg-petblue hover:bg-[#0b1f33] text-white text-sm font-bold px-5 rounded-xl transition-colors cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Reintentar</span>
            </button>
          </div>
        ) : (
          <>
            <WaitingRoomSection
              currentUserId={currentUserId}
              availableBranches={availableBranches}
              activeBranchId={activeBranchId}
              onBranchChange={setActiveBranchId}
              soundEnabled={soundEnabled}
              onToggleSound={toggleSound}
              soundEnabledRef={soundEnabledRef}
              playNotificationSound={playNotificationSound}
            />

            <VetPatientRosterSection patients={patients} />
          </>
        )}
      </div>
    </main>
  );
}