"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";
import {
  Building2,
  LogOut,
  AlertTriangle,
  CheckCircle2,
  Stethoscope,
  X,
} from "lucide-react";
import ReceptionSearchAndAdmit from "@/components/vet/ReceptionSearchAndAdmit";
import ReceptionLiveQueue, {
  BranchVet,
  WaitingRoomItem,
} from "@/components/vet/ReceptionLiveQueue";

interface CardRelation {
  uid: string | null;
}

function extractUid(
  cards: CardRelation | CardRelation[] | null | undefined
): string {
  if (Array.isArray(cards) && cards.length > 0) {
    return cards[0]?.uid || "Sin chip";
  }
  if (!Array.isArray(cards) && cards?.uid) {
    return cards.uid;
  }
  return "Sin chip";
}

function extractFirst<T>(val: T | T[] | null | undefined): T | null {
  if (Array.isArray(val)) return val[0] || null;
  return val || null;
}

export default function VetReceptionPage() {
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [signingOut, setSigningOut] = useState(false);
  const [userId, setUserId] = useState<string>("");
  const [userRole, setUserRole] = useState<string>("");
  const [staffName, setStaffName] = useState<string>("");
  const [branchId, setBranchId] = useState<string>("");
  const [branchLabel, setBranchLabel] = useState<string>("");
  const [branchVets, setBranchVets] = useState<BranchVet[]>([]);

  const [queue, setQueue] = useState<WaitingRoomItem[]>([]);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const loadQueue = useCallback(async (activeBranchId: string) => {
    const { data, error } = await supabase
      .from("waiting_room")
      .select(
        `
        id,
        pet_id,
        assigned_vet_id,
        visit_type,
        priority,
        reception_notes,
        status,
        created_at,
        pets (
          id,
          name,
          species,
          breed,
          avatar_url,
          emergency_notes,
          profiles (full_name),
          cards (uid)
        )
      `
      )
      .eq("branch_id", activeBranchId)
      .in("status", ["waiting", "in_consultation"])
      .order("created_at", { ascending: true });

    if (error) {
      console.error("Error cargando sala de espera:", error);
      return;
    }

    if (data) {
      const mapped: WaitingRoomItem[] = data
        .filter((row: any) => row.pets !== null)
        .map((row: any) => {
          const pet = extractFirst<any>(row.pets);
          const owner = extractFirst<any>(pet?.profiles);
          return {
            id: row.id,
            pet_id: row.pet_id,
            assigned_vet_id: row.assigned_vet_id,
            visit_type: row.visit_type,
            priority: row.priority,
            reception_notes: row.reception_notes,
            status: row.status,
            created_at: row.created_at,
            petName: pet?.name || "Sin nombre",
            petSpecies: pet?.species || "",
            petBreed: pet?.breed || "",
            petAvatar: pet?.avatar_url || null,
            emergencyNotes: pet?.emergency_notes || null,
            ownerName: owner?.full_name || "Sin tutor",
            uid: extractUid(pet?.cards),
          };
        });
      setQueue(mapped);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;
    let channel: ReturnType<typeof supabase.channel> | null = null;

    async function initReception() {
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
          .select("id, full_name, role, branch_id")
          .eq("id", user.id)
          .single();

        if (profileError || !profile) {
          router.replace("/vet/login");
          return;
        }

        const allowedRoles = ["reception", "clinic_admin", "vet", "owner"];
        if (!allowedRoles.includes(profile.role)) {
          router.replace("/vet/login");
          return;
        }

        let resolvedBranchId = profile.branch_id;

        if (profile.role === "vet") {
          const { data: vetData } = await supabase
            .from("vet_profiles")
            .select("status, branch_id")
            .eq("id", user.id)
            .single();

          if (!vetData || vetData.status !== "approved") {
            router.replace("/vet/login");
            return;
          }
          resolvedBranchId = vetData.branch_id || resolvedBranchId;
        }

        if (!isMounted) return;

        if (!resolvedBranchId) {
          setFeedback({
            type: "error",
            text: "Tu cuenta no tiene una sucursal clínica asignada.",
          });
          setLoading(false);
          return;
        }

        setUserId(user.id);
        setUserRole(profile.role);
        setStaffName(profile.full_name || "Recepción");
        setBranchId(resolvedBranchId);

        // Consultas iniciales en paralelo para reducir latencia en 4G
        const [branchRes, vetBranchesRes, directVetsRes] = await Promise.all([
          supabase
            .from("clinic_branches")
            .select("id, name, city, clinics(name)")
            .eq("id", resolvedBranchId)
            .single(),
          supabase
            .from("vet_branches")
            .select("vet_id")
            .eq("branch_id", resolvedBranchId),
          supabase
            .from("vet_profiles")
            .select("id")
            .eq("branch_id", resolvedBranchId)
            .eq("status", "approved"),
          loadQueue(resolvedBranchId),
        ]);

        if (!isMounted) return;

        if (branchRes.data) {
          const clinicObj = extractFirst<{ name?: string }>(
            (branchRes.data as any).clinics
          );
          const clinicName = clinicObj?.name ? `${clinicObj.name} • ` : "";
          setBranchLabel(`${clinicName}${branchRes.data.name}`);
        }

        if (vetBranchesRes.error) {
          console.error("Error leyendo vet_branches:", vetBranchesRes.error);
        }

        const candidateVetIds = new Set<string>(
          (vetBranchesRes.data || [])
            .map((r: { vet_id: string | null }) => r.vet_id)
            .filter((id): id is string => Boolean(id))
        );

        (directVetsRes.data || []).forEach((v: { id: string | null }) => {
          if (v.id) candidateVetIds.add(v.id);
        });

        const vetIdsArray = Array.from(candidateVetIds);

        if (vetIdsArray.length > 0) {
          const [{ data: approvedVetProfiles }, { data: vetUserProfiles }] =
            await Promise.all([
              supabase
                .from("vet_profiles")
                .select("id, license_number, status")
                .in("id", vetIdsArray)
                .eq("status", "approved"),
              supabase
                .from("profiles")
                .select("id, full_name")
                .in("id", vetIdsArray),
            ]);

          if (!isMounted) return;

          const nameById = new Map<string, string>(
            (vetUserProfiles || []).map((p: { id: string; full_name: string | null }) => [
              p.id,
              p.full_name || "Veterinario",
            ])
          );

          const mappedVets: BranchVet[] = (approvedVetProfiles || []).map(
            (vp: { id: string; license_number: string | null }) => ({
              id: vp.id,
              full_name: nameById.get(vp.id) || "Veterinario",
              license_number: vp.license_number || "",
            })
          );

          setBranchVets(mappedVets);
        } else {
          setBranchVets([]);
        }

        channel = supabase
          .channel(`reception-waiting-room-${resolvedBranchId}`)
          .on(
            "postgres_changes",
            {
              event: "*",
              schema: "public",
              table: "waiting_room",
              filter: `branch_id=eq.${resolvedBranchId}`,
            },
            () => {
              loadQueue(resolvedBranchId);
            }
          )
          .subscribe();
      } catch (error) {
        console.error("Error inicializando mesa de entrada:", error);
        if (isMounted) {
          setFeedback({
            type: "error",
            text: "No pudimos inicializar el mostrador. Revisá tu conexión.",
          });
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    initReception();

    return () => {
      isMounted = false;
      if (channel) {
        supabase.removeChannel(channel);
      }
    };
  }, [router, loadQueue]);

  const handleLogout = async () => {
    setSigningOut(true);
    try {
      await supabase.auth.signOut();
      router.replace("/vet/login");
    } finally {
      setSigningOut(false);
    }
  };

  const handleAdmitted = async (admittedName: string) => {
    setFeedback({
      type: "success",
      text: `${admittedName} pasó a Sala de Espera y se notificó al equipo veterinario.`,
    });
    if (branchId) {
      await loadQueue(branchId);
    }
  };

  const handleUpdateQueueStatus = async (
    id: string,
    newStatus: "completed" | "cancelled"
  ) => {
    if (!branchId) return;
    setUpdatingId(id);
    try {
      const { error } = await supabase
        .from("waiting_room")
        .update({ status: newStatus })
        .eq("id", id)
        .eq("branch_id", branchId);

      if (error) throw error;
      await loadQueue(branchId);
    } catch (err) {
      console.error("Error actualizando turno:", err);
      setFeedback({
        type: "error",
        text: "No se pudo actualizar el estado del turno. Intentá nuevamente.",
      });
    } finally {
      setUpdatingId(null);
    }
  };

  const waitingCount = useMemo(
    () => queue.filter((q) => q.status === "waiting").length,
    [queue]
  );

  const waitingPetIds = useMemo(
    () => queue.filter((q) => q.status === "waiting").map((q) => q.pet_id),
    [queue]
  );

  return (
    <main className="min-h-screen bg-petlight text-petblue pb-14 overflow-x-hidden">
      {/* Barra Superior */}
      <nav className="bg-petblue text-white border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 py-3.5 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 bg-white/10 rounded-xl flex items-center justify-center border border-white/10 shrink-0">
              <Building2 className="w-5 h-5 text-petgreen" />
            </div>
            <div className="min-w-0">
              <span className="font-bold tracking-tight text-sm sm:text-base block truncate">
                Mesa de Entrada • Mostrador
              </span>
              <span className="text-xs text-slate-300 block truncate">
                {staffName}
                {branchLabel ? ` • ${branchLabel}` : ""}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
            {(userRole === "vet" || userRole === "owner") && (
              <Link
                href="/vet/dashboard"
                className="min-h-[44px] inline-flex items-center justify-center gap-1.5 bg-white/10 hover:bg-white/20 text-white text-xs font-semibold px-3.5 rounded-xl border border-white/15 transition-colors"
              >
                <Stethoscope className="w-4 h-4 text-petgreen" />
                <span>Panel Veterinario</span>
              </Link>
            )}
            <span className="min-h-[44px] inline-flex items-center gap-2 text-xs bg-white/10 text-white px-3.5 rounded-xl border border-white/10 font-semibold whitespace-nowrap">
              <span className="w-2 h-2 rounded-full bg-petgreen" />
              <span>Sala Activa ({waitingCount})</span>
            </span>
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

      <div className="max-w-7xl mx-auto px-4 mt-6 space-y-6">
        {feedback && (
          <div
            role="status"
            className={`px-4 py-3 rounded-2xl border flex items-center justify-between gap-3 text-sm font-semibold ${
              feedback.type === "success"
                ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                : "bg-red-50 border-red-200 text-red-700"
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              {feedback.type === "success" ? (
                <CheckCircle2 className="w-5 h-5 text-petgreen shrink-0" />
              ) : (
                <AlertTriangle className="w-5 h-5 text-red-500 shrink-0" />
              )}
              <span className="leading-snug">{feedback.text}</span>
            </div>
            <button
              type="button"
              aria-label="Cerrar notificación"
              onClick={() => setFeedback(null)}
              className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl opacity-70 hover:opacity-100 cursor-pointer shrink-0 -mr-1.5"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start animate-pulse">
            <div className="lg:col-span-7 space-y-5">
              <div className="h-36 bg-slate-200/80 rounded-2xl" />
              <div className="h-64 bg-white rounded-2xl border border-slate-200/70" />
            </div>
            <div className="lg:col-span-5 h-96 bg-white rounded-2xl border border-slate-200/70" />
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <ReceptionSearchAndAdmit
              branchId={branchId}
              userId={userId}
              branchVets={branchVets}
              waitingPetIds={waitingPetIds}
              onAdmitted={handleAdmitted}
              onError={(msg) => setFeedback({ type: "error", text: msg })}
              onClearFeedback={() => setFeedback(null)}
            />

            <ReceptionLiveQueue
              queue={queue}
              branchVets={branchVets}
              updatingId={updatingId}
              onRefresh={() => branchId && loadQueue(branchId)}
              onUpdateStatus={handleUpdateQueueStatus}
            />
          </div>
        )}
      </div>
    </main>
  );
}