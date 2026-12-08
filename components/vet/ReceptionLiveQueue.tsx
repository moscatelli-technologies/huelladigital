"use client";

import React, { useState, useEffect, useMemo } from "react";
import {
  AlertTriangle,
  Clock,
  XCircle,
  Check,
  RefreshCw,
  PawPrint,
} from "lucide-react";

export interface BranchVet {
  id: string;
  full_name: string;
  license_number: string;
}

export interface WaitingRoomItem {
  id: string;
  pet_id: string;
  assigned_vet_id: string | null;
  visit_type: string;
  priority: "normal" | "urgent";
  reception_notes: string | null;
  status: "waiting" | "in_consultation" | "completed" | "cancelled";
  created_at: string;
  petName: string;
  petSpecies: string;
  petBreed: string;
  petAvatar: string | null;
  emergencyNotes: string | null;
  ownerName: string;
  uid: string;
}

interface ReceptionLiveQueueProps {
  queue: WaitingRoomItem[];
  branchVets: BranchVet[];
  updatingId: string | null;
  onRefresh: () => void;
  onUpdateStatus: (id: string, newStatus: "completed" | "cancelled") => void;
}

function formatElapsedMinutes(createdAt: string, nowMs: number) {
  if (!nowMs) return "En espera";
  const diffMin = Math.max(
    0,
    Math.floor((nowMs - new Date(createdAt).getTime()) / 60000)
  );
  if (diffMin < 1) return "Recién llegado";
  if (diffMin < 60) return `Hace ${diffMin} min`;
  const hours = Math.floor(diffMin / 60);
  const mins = diffMin % 60;
  return `Hace ${hours}h ${mins}m`;
}

export default function ReceptionLiveQueue({
  queue,
  branchVets,
  updatingId,
  onRefresh,
  onUpdateStatus,
}: ReceptionLiveQueueProps) {
  const [nowMs, setNowMs] = useState<number>(0);

  useEffect(() => {
    if (queue.length === 0) return;
    setNowMs(Date.now());
    const timer = setInterval(() => setNowMs(Date.now()), 30000);
    return () => clearInterval(timer);
  }, [queue.length]);

  const vetNameById = useMemo(() => {
    const map = new Map<string, string>();
    branchVets.forEach((v) => map.set(v.id, v.full_name));
    return map;
  }, [branchVets]);

  const getVetName = (vetId: string | null) => {
    if (!vetId) return "Cualquier disponible";
    return vetNameById.get(vetId) || "Veterinario asignado";
  };

  return (
    <aside className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/70 overflow-hidden">
      <header className="px-5 py-4 border-b border-slate-200/70 flex items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-petblue flex items-center gap-2">
            <Clock className="w-4 h-4 text-petgreen shrink-0" />
            <span>Cola en Vivo</span>
          </h2>
          <p className="text-xs text-slate-500">
            Actualización automática en tiempo real
          </p>
        </div>
        <button
          type="button"
          onClick={onRefresh}
          aria-label="Actualizar cola"
          title="Actualizar cola"
          className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl bg-petlight border border-slate-200/70 text-slate-500 hover:text-petblue hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
        >
          <RefreshCw className="w-4 h-4" />
        </button>
      </header>

      <div className="divide-y divide-slate-200/70 max-h-[680px] overflow-y-auto">
        {queue.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <Clock className="w-8 h-8 text-slate-300 mx-auto" />
            <p className="text-sm font-medium text-slate-500">
              No hay pacientes esperando en este momento.
            </p>
          </div>
        ) : (
          queue.map((item) => {
            const isUrgent =
              item.priority === "urgent" || Boolean(item.emergencyNotes);
            const isInConsultation = item.status === "in_consultation";

            return (
              <div
                key={item.id}
                className={`p-4 space-y-3 transition-colors ${
                  isUrgent && !isInConsultation
                    ? "bg-red-50/40 border-l-4 border-l-red-500"
                    : isInConsultation
                    ? "bg-emerald-50/40 border-l-4 border-l-petgreen"
                    : "hover:bg-petlight/60"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-11 h-11 rounded-xl bg-petlight border border-slate-200/70 overflow-hidden flex items-center justify-center shrink-0">
                      {item.petAvatar ? (
                        <img
                          src={item.petAvatar}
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
                        <span className="font-bold text-petblue text-sm">
                          {item.petName}
                        </span>
                        {item.priority === "urgent" && (
                          <span className="text-[10px] font-bold uppercase bg-red-600 text-white px-2 py-0.5 rounded-md">
                            Urgente
                          </span>
                        )}
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                            isInConsultation
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          {isInConsultation ? "En Consulta" : "Esperando"}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 truncate mt-0.5">
                        {item.ownerName} •{" "}
                        <span className="font-semibold text-petblue">
                          {item.visit_type}
                        </span>
                      </p>
                    </div>
                  </div>

                  <span className="text-[11px] font-semibold text-slate-500 whitespace-nowrap shrink-0 flex items-center gap-1">
                    <Clock className="w-3 h-3 text-petgreen" />
                    {formatElapsedMinutes(item.created_at, nowMs)}
                  </span>
                </div>

                <div className="text-xs text-slate-600 space-y-1.5">
                  <p>
                    <span className="font-semibold text-slate-500">
                      Profesional:
                    </span>{" "}
                    <span className="font-medium text-petblue">
                      {getVetName(item.assigned_vet_id)}
                    </span>
                  </p>
                  {item.reception_notes && (
                    <p className="bg-petlight border border-slate-200/70 rounded-lg px-3 py-2 text-slate-700">
                      Nota: {item.reception_notes}
                    </p>
                  )}
                  {item.emergencyNotes && (
                    <p className="bg-red-50 border border-red-200 rounded-lg px-3 py-2 text-red-900 font-semibold flex items-center gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-red-600" />
                      <span>{item.emergencyNotes}</span>
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2 pt-0.5">
                  <button
                    type="button"
                    disabled={updatingId === item.id}
                    onClick={() => onUpdateStatus(item.id, "completed")}
                    className="flex-1 min-h-[44px] bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200/80 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    <Check className="w-4 h-4" />
                    <span>Finalizar</span>
                  </button>
                  <button
                    type="button"
                    disabled={updatingId === item.id}
                    onClick={() => onUpdateStatus(item.id, "cancelled")}
                    className="flex-1 min-h-[44px] bg-petlight hover:bg-red-50 text-slate-600 hover:text-red-700 border border-slate-200/80 hover:border-red-200 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    <XCircle className="w-4 h-4" />
                    <span>Cancelar</span>
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </aside>
  );
}