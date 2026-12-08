"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";
import {
  BellRing,
  AlertTriangle,
  Volume2,
  VolumeX,
  Clock,
  ArrowUpRight,
  X,
  UserCheck,
  Users,
  Loader2,
  Building2,
  PawPrint,
} from "lucide-react";

export interface BranchOption {
  id: string;
  label: string;
}

export interface WaitingPatient {
  id: string;
  branch_id: string;
  pet_id: string;
  assigned_vet_id: string | null;
  visit_type: string;
  priority: "normal" | "urgent";
  reception_notes: string | null;
  status: "waiting" | "in_consultation" | "completed" | "cancelled";
  created_at: string;
  petName: string;
  species: string;
  breed: string;
  avatarUrl: string | null;
  emergencyNotes: string | null;
  ownerName: string;
  uid: string;
}

interface BranchVet {
  id: string;
  full_name: string;
}

interface CardRelation {
  uid: string | null;
}

interface WaitingRoomSectionProps {
  currentUserId: string;
  availableBranches: BranchOption[];
  activeBranchId: string;
  onBranchChange: (newBranchId: string) => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
  soundEnabledRef: React.MutableRefObject<boolean>;
  playNotificationSound: (isUrgent: boolean) => void;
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

function formatElapsed(createdAt: string, nowMs: number) {
  if (!nowMs) return "En espera";
  const mins = Math.max(
    0,
    Math.floor((nowMs - new Date(createdAt).getTime()) / 60000)
  );
  if (mins < 1) return "Recién llegado";
  if (mins < 60) return `Hace ${mins} min`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `Hace ${h}h ${m}m`;
}

export default function WaitingRoomSection({
  currentUserId,
  availableBranches,
  activeBranchId,
  onBranchChange,
  soundEnabled,
  onToggleSound,
  soundEnabledRef,
  playNotificationSound,
}: WaitingRoomSectionProps) {
  const router = useRouter();

  const [waitingQueue, setWaitingQueue] = useState<WaitingPatient[]>([]);
  const [branchVets, setBranchVets] = useState<BranchVet[]>([]);
  const [queueFilter, setQueueFilter] = useState<"all" | "mine">("all");
  const [incomingAlert, setIncomingAlert] = useState<WaitingPatient | null>(
    null
  );
  const [attendingId, setAttendingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState<number>(0);

  const mapWaitingRow = useCallback((row: any): WaitingPatient | null => {
    const pet = extractFirst<any>(row.pets);
    if (!pet) return null;
    const owner = extractFirst<any>(pet.profiles);
    return {
      id: row.id,
      branch_id: row.branch_id,
      pet_id: row.pet_id,
      assigned_vet_id: row.assigned_vet_id,
      visit_type: row.visit_type,
      priority: row.priority,
      reception_notes: row.reception_notes,
      status: row.status,
      created_at: row.created_at,
      petName: pet.name || "Paciente",
      species: pet.species || "",
      breed: pet.breed || "",
      avatarUrl: pet.avatar_url || null,
      emergencyNotes: pet.emergency_notes || null,
      ownerName: owner?.full_name || "Desconocido",
      uid: extractUid(pet.cards),
    };
  }, []);

  const loadWaitingRoom = useCallback(
    async (branchToLoad: string) => {
      const { data, error } = await supabase
        .from("waiting_room")
        .select(
          `
          id,
          branch_id,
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
        .eq("branch_id", branchToLoad)
        .in("status", ["waiting", "in_consultation"])
        .order("created_at", { ascending: true });

      if (error) {
        console.error("Error cargando sala de espera:", error);
        return;
      }

      if (data) {
        const mapped = data
          .map(mapWaitingRow)
          .filter((item): item is WaitingPatient => item !== null)
          .sort((a, b) => {
            const aScore =
              (a.status === "waiting" ? 0 : 10) +
              (a.priority === "urgent" || a.emergencyNotes ? 0 : 2);
            const bScore =
              (b.status === "waiting" ? 0 : 10) +
              (b.priority === "urgent" || b.emergencyNotes ? 0 : 2);
            if (aScore !== bScore) return aScore - bScore;
            return (
              new Date(a.created_at).getTime() -
              new Date(b.created_at).getTime()
            );
          });
        setWaitingQueue(mapped);
      }
    },
    [mapWaitingRow]
  );

  const fetchSingleWaitingRecord = useCallback(
    async (recordId: string): Promise<WaitingPatient | null> => {
      const { data, error } = await supabase
        .from("waiting_room")
        .select(
          `
          id,
          branch_id,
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
        .eq("id", recordId)
        .single();

      if (error || !data) return null;
      return mapWaitingRow(data);
    },
    [mapWaitingRow]
  );

  // Actualizar tiempos relativos solo cuando hay pacientes en cola
  useEffect(() => {
    if (waitingQueue.length === 0) return;
    setNowMs(Date.now());
    const interval = setInterval(() => setNowMs(Date.now()), 30000);
    return () => clearInterval(interval);
  }, [waitingQueue.length]);

  useEffect(() => {
    if (!activeBranchId) {
      setWaitingQueue([]);
      setBranchVets([]);
      return;
    }

    let isCancelled = false;
    setIncomingAlert(null);
    setActionError(null);

    async function loadBranchContext() {
      const [vetBranchesRes, directVetsRes] = await Promise.all([
        supabase
          .from("vet_branches")
          .select("vet_id")
          .eq("branch_id", activeBranchId),
        supabase
          .from("vet_profiles")
          .select("id")
          .eq("branch_id", activeBranchId)
          .eq("status", "approved"),
        loadWaitingRoom(activeBranchId),
      ]);

      if (isCancelled) return;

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
        const [{ data: approvedVets }, { data: vetProfiles }] =
          await Promise.all([
            supabase
              .from("vet_profiles")
              .select("id")
              .in("id", vetIdsArray)
              .eq("status", "approved"),
            supabase
              .from("profiles")
              .select("id, full_name")
              .in("id", vetIdsArray),
          ]);

        if (isCancelled) return;

        const approvedSet = new Set(
          (approvedVets || []).map((v: { id: string }) => v.id)
        );
        const mappedVets: BranchVet[] = (vetProfiles || [])
          .filter((p: { id: string }) => approvedSet.has(p.id))
          .map((p: { id: string; full_name: string | null }) => ({
            id: p.id,
            full_name: p.full_name || "Veterinario",
          }));

        setBranchVets(mappedVets);
      } else {
        setBranchVets([]);
      }
    }

    loadBranchContext();

    const channel = supabase
      .channel(`vet-waiting-room-${activeBranchId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "waiting_room",
          filter: `branch_id=eq.${activeBranchId}`,
        },
        async (payload) => {
          if (isCancelled) return;
          await loadWaitingRoom(activeBranchId);
          const newRow = payload.new as { id?: string; status?: string };
          if (newRow?.status === "waiting" && newRow?.id) {
            const fullEntry = await fetchSingleWaitingRecord(newRow.id);
            if (fullEntry && !isCancelled) {
              setIncomingAlert(fullEntry);
              if (soundEnabledRef.current) {
                const urgent =
                  fullEntry.priority === "urgent" ||
                  Boolean(fullEntry.emergencyNotes);
                playNotificationSound(urgent);
              }
            }
          }
        }
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "waiting_room",
          filter: `branch_id=eq.${activeBranchId}`,
        },
        async (payload) => {
          if (isCancelled) return;
          await loadWaitingRoom(activeBranchId);
          const updatedRow = payload.new as { id?: string; status?: string };
          if (updatedRow?.id && updatedRow?.status !== "waiting") {
            setIncomingAlert((prev) =>
              prev && prev.id === updatedRow.id ? null : prev
            );
          }
        }
      )
      .subscribe();

    return () => {
      isCancelled = true;
      supabase.removeChannel(channel);
    };
  }, [
    activeBranchId,
    loadWaitingRoom,
    fetchSingleWaitingRecord,
    playNotificationSound,
    soundEnabledRef,
  ]);

  const handleAttendPatient = async (item: WaitingPatient) => {
    if (!currentUserId) return;
    setAttendingId(item.id);
    setActionError(null);

    try {
      const { error: updateError } = await supabase
        .from("waiting_room")
        .update({
          status: "in_consultation",
          assigned_vet_id: currentUserId,
        })
        .eq("id", item.id)
        .eq("branch_id", item.branch_id);

      if (updateError) throw updateError;

      const { error: linkError } = await supabase
        .from("vet_patients")
        .insert([{ vet_id: currentUserId, pet_id: item.pet_id }]);

      if (linkError && linkError.code !== "23505") {
        throw linkError;
      }

      setIncomingAlert(null);
      router.push(`/vet/patient/${item.pet_id}`);
    } catch (err) {
      console.error("Error al tomar paciente de sala de espera:", err);
      setActionError(
        "No pudimos iniciar la atención del paciente. Intentá nuevamente."
      );
      setAttendingId(null);
    }
  };

  const vetNameById = useMemo(() => {
    const map = new Map<string, string>();
    branchVets.forEach((v) => map.set(v.id, v.full_name));
    return map;
  }, [branchVets]);

  const getVetName = (vetId: string | null) => {
    if (!vetId) return "Cualquier disponible";
    if (vetId === currentUserId) return "Asignado a mí";
    return vetNameById.get(vetId) || "Otro profesional";
  };

  const waitingCount = useMemo(
    () => waitingQueue.filter((item) => item.status === "waiting").length,
    [waitingQueue]
  );

  const mineCount = useMemo(
    () =>
      waitingQueue.filter((item) => item.assigned_vet_id === currentUserId)
        .length,
    [waitingQueue, currentUserId]
  );

  const visibleWaitingQueue = useMemo(() => {
    if (queueFilter === "mine") {
      return waitingQueue.filter(
        (item) => item.assigned_vet_id === currentUserId
      );
    }
    return waitingQueue;
  }, [waitingQueue, queueFilter, currentUserId]);

  const isAlertUrgent =
    incomingAlert !== null &&
    (incomingAlert.priority === "urgent" ||
      Boolean(incomingAlert.emergencyNotes));

  return (
    <>
      {/* Alerta Flotante en Tiempo Real */}
      {incomingAlert && (
        <div
          role="alert"
          className="fixed top-4 left-1/2 -translate-x-1/2 z-50 w-[94%] max-w-2xl"
        >
          <div
            className={`rounded-2xl p-5 border text-white shadow-xl ${
              isAlertUrgent
                ? "bg-red-600 border-red-400"
                : "bg-petblue border-petgreen/60"
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3.5 min-w-0">
                <div
                  className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
                    isAlertUrgent ? "bg-white/20" : "bg-petgreen/20"
                  }`}
                >
                  {isAlertUrgent ? (
                    <AlertTriangle className="w-6 h-6 text-white" />
                  ) : (
                    <BellRing className="w-6 h-6 text-petgreen" />
                  )}
                </div>

                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-md bg-white/15">
                      {isAlertUrgent
                        ? "Ingreso Urgente"
                        : "Nuevo en Sala de Espera"}
                    </span>
                    <span className="text-xs font-semibold text-white/90">
                      {incomingAlert.visit_type}
                    </span>
                  </div>

                  <h3 className="text-lg font-extrabold leading-tight truncate">
                    {incomingAlert.petName}{" "}
                    <span className="text-sm font-medium text-white/80">
                      ({[incomingAlert.species, incomingAlert.breed]
                        .filter(Boolean)
                        .join(" • ")})
                    </span>
                  </h3>

                  <p className="text-xs text-white/90">
                    Tutor: <strong>{incomingAlert.ownerName}</strong>
                  </p>

                  {incomingAlert.emergencyNotes && (
                    <p className="text-xs font-bold bg-black/20 px-3 py-1.5 rounded-lg mt-1.5">
                      Alerta Crítica: {incomingAlert.emergencyNotes}
                    </p>
                  )}

                  {incomingAlert.reception_notes && (
                    <p className="text-xs text-white/90 mt-1">
                      Mostrador: “{incomingAlert.reception_notes}”
                    </p>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIncomingAlert(null)}
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl bg-white/10 hover:bg-white/20 transition-colors cursor-pointer shrink-0 -mt-1 -mr-1"
                aria-label="Cerrar alerta"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-4 flex flex-col-reverse sm:flex-row justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setIncomingAlert(null)}
                className="min-h-[44px] px-4 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-bold transition-colors cursor-pointer"
              >
                Ver después
              </button>
              <button
                type="button"
                disabled={attendingId === incomingAlert.id}
                onClick={() => handleAttendPatient(incomingAlert)}
                className={`min-h-[44px] px-5 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60 ${
                  isAlertUrgent
                    ? "bg-white text-red-700 hover:bg-red-50"
                    : "bg-petgreen text-white hover:bg-emerald-600"
                }`}
              >
                {attendingId === incomingAlert.id ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <>
                    <span>Atender Ahora</span>
                    <ArrowUpRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Panel de Sala de Espera Activa */}
      <section className="bg-white rounded-2xl border border-slate-200/70 overflow-hidden">
        <header className="p-5 sm:p-6 border-b border-slate-200/70 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
          <div className="space-y-0.5">
            <h1 className="text-lg sm:text-xl font-extrabold text-petblue flex items-center gap-2.5 flex-wrap">
              <BellRing className="w-5 h-5 text-petgreen shrink-0" />
              <span>Sala de Espera Activa</span>
              <span className="text-xs bg-emerald-50 text-emerald-800 border border-emerald-200/80 px-2.5 py-0.5 rounded-full font-bold">
                {waitingCount} esperando
              </span>
            </h1>
            <p className="text-xs sm:text-sm text-slate-500">
              Pacientes ingresados desde mostrador en tiempo real.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 w-full lg:w-auto">
            {availableBranches.length > 0 && (
              <div className="min-h-[44px] flex items-center gap-2 bg-petlight px-3 rounded-xl border border-slate-200/80 flex-1 sm:flex-initial">
                <Building2 className="w-4 h-4 text-petgreen shrink-0" />
                <select
                  aria-label="Sucursal activa"
                  value={activeBranchId}
                  onChange={(e) => onBranchChange(e.target.value)}
                  className="text-xs font-bold text-petblue bg-transparent focus:outline-none cursor-pointer w-full py-2"
                >
                  {availableBranches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.label}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <button
              type="button"
              onClick={onToggleSound}
              className={`min-h-[44px] inline-flex items-center justify-center gap-1.5 text-xs font-bold px-3.5 rounded-xl border transition-colors cursor-pointer ${
                soundEnabled
                  ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                  : "bg-white text-slate-600 border-slate-200/80 hover:bg-petlight"
              }`}
            >
              {soundEnabled ? (
                <>
                  <Volume2 className="w-4 h-4 text-petgreen" />
                  <span>Sonido Activo</span>
                </>
              ) : (
                <>
                  <VolumeX className="w-4 h-4" />
                  <span>Activar Sonido</span>
                </>
              )}
            </button>

            <div className="flex items-center gap-1 bg-petlight p-1 rounded-xl border border-slate-200/80 w-full sm:w-auto">
              <button
                type="button"
                onClick={() => setQueueFilter("all")}
                className={`flex-1 sm:flex-initial min-h-[44px] px-3.5 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                  queueFilter === "all"
                    ? "bg-petblue text-white"
                    : "text-slate-600 hover:text-petblue"
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                <span>Todos ({waitingQueue.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setQueueFilter("mine")}
                className={`flex-1 sm:flex-initial min-h-[44px] px-3.5 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                  queueFilter === "mine"
                    ? "bg-petblue text-white"
                    : "text-slate-600 hover:text-petblue"
                }`}
              >
                <UserCheck className="w-3.5 h-3.5" />
                <span>Míos ({mineCount})</span>
              </button>
            </div>
          </div>
        </header>

        <div className="p-5 sm:p-6 space-y-4">
          {actionError && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-xs sm:text-sm font-semibold flex items-center justify-between gap-3">
              <span className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                {actionError}
              </span>
              <button
                type="button"
                aria-label="Cerrar error"
                onClick={() => setActionError(null)}
                className="min-w-[44px] min-h-[44px] flex items-center justify-center -mr-2 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {!activeBranchId ? (
            <div className="text-center py-6 px-4 text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-xl">
              Tu perfil todavía no tiene una sucursal asignada para mostrar la
              sala de espera compartida.
            </div>
          ) : visibleWaitingQueue.length === 0 ? (
            <div className="text-center py-10 px-4 bg-petlight rounded-xl border border-dashed border-slate-200 space-y-1.5">
              <Clock className="w-7 h-7 text-slate-300 mx-auto" />
              <p className="text-sm font-medium text-slate-500">
                No hay pacientes en sala de espera para este filtro.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {visibleWaitingQueue.map((item) => {
                const isUrgent =
                  item.priority === "urgent" || Boolean(item.emergencyNotes);
                const isInConsultation = item.status === "in_consultation";

                return (
                  <article
                    key={item.id}
                    className={`rounded-2xl p-4 sm:p-5 border flex flex-col justify-between gap-4 transition-colors ${
                      isUrgent && !isInConsultation
                        ? "bg-red-50/40 border-red-200 border-l-4 border-l-red-600"
                        : isInConsultation
                        ? "bg-emerald-50/40 border-emerald-200 border-l-4 border-l-petgreen"
                        : "bg-white border-slate-200/80 hover:border-petgreen/60"
                    }`}
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-12 h-12 rounded-xl bg-petlight border border-slate-200/70 overflow-hidden flex items-center justify-center shrink-0">
                            {item.avatarUrl ? (
                              <img
                                src={item.avatarUrl}
                                alt={item.petName}
                                loading="lazy"
                                decoding="async"
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <PawPrint className="w-5 h-5 text-slate-400" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <h2 className="font-bold text-petblue text-base truncate">
                                {item.petName}
                              </h2>
                              {item.priority === "urgent" && (
                                <span className="text-[10px] font-bold uppercase bg-red-600 text-white px-2 py-0.5 rounded-md">
                                  Urgente
                                </span>
                              )}
                              {isInConsultation && (
                                <span className="text-[10px] font-bold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-md">
                                  En Consulta
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-slate-500 truncate mt-0.5">
                              {[item.species, item.breed]
                                .filter(Boolean)
                                .join(" • ")}{" "}
                              —{" "}
                              <strong className="text-petblue font-semibold">
                                {item.ownerName}
                              </strong>
                            </p>
                          </div>
                        </div>

                        <span className="text-[11px] font-semibold text-slate-500 flex items-center gap-1 whitespace-nowrap shrink-0">
                          <Clock className="w-3.5 h-3.5 text-petgreen" />
                          {formatElapsed(item.created_at, nowMs)}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="bg-petblue text-white px-2.5 py-1 rounded-lg font-semibold">
                          {item.visit_type}
                        </span>
                        <span className="bg-petlight text-slate-600 px-2.5 py-1 rounded-lg border border-slate-200/70 font-medium">
                          {getVetName(item.assigned_vet_id)}
                        </span>
                      </div>

                      {item.emergencyNotes && (
                        <div className="bg-red-50 border border-red-200 rounded-xl p-3 text-xs font-semibold text-red-900 flex items-start gap-2">
                          <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                          <span>{item.emergencyNotes}</span>
                        </div>
                      )}

                      {item.reception_notes && (
                        <p className="text-xs text-slate-700 bg-petlight px-3 py-2 rounded-xl border border-slate-200/70">
                          <strong className="text-slate-500">Mostrador:</strong>{" "}
                          {item.reception_notes}
                        </p>
                      )}
                    </div>

                    <button
                      type="button"
                      disabled={attendingId === item.id}
                      onClick={() => handleAttendPatient(item)}
                      className={`w-full min-h-[44px] rounded-xl font-bold text-xs sm:text-sm text-white flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60 ${
                        isUrgent && !isInConsultation
                          ? "bg-red-600 hover:bg-red-700"
                          : "bg-petgreen hover:bg-emerald-600"
                      }`}
                    >
                      {attendingId === item.id ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <>
                          <span>
                            {isInConsultation
                              ? "Continuar Atención"
                              : "Atender Ahora"}
                          </span>
                          <ArrowUpRight className="w-4 h-4" />
                        </>
                      )}
                    </button>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </>
  );
}