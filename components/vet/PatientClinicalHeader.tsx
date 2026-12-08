"use client";

import React from "react";
import {
  User,
  Phone,
  MapPin,
  Weight,
  AlertCircle,
  Clock,
  PawPrint,
  FileDown,
} from "lucide-react";

export interface ActiveWaitingEntry {
  id: string;
  visit_type: string;
  priority: "normal" | "urgent";
  reception_notes: string | null;
  status: string;
}

export interface OwnerInfo {
  full_name: string | null;
  location: string | null;
  phone: string | null;
}

export interface CardRelation {
  uid: string | null;
}

export interface PatientData {
  id: string;
  name: string;
  species: string | null;
  breed: string | null;
  sex: string | null;
  reproductive_status: string | null;
  birth_date: string | null;
  avatar_url: string | null;
  emergency_notes: string | null;
  weight: number | null;
  profiles: OwnerInfo | OwnerInfo[] | null;
  cards: CardRelation | CardRelation[] | null;
}

interface PatientClinicalHeaderProps {
  patient: PatientData;
  petUid: string;
  owner: OwnerInfo | null;
  isVet: boolean;
  activeTurn: ActiveWaitingEntry | null;
}

function parseLocalDate(dateStr: string | null): Date | null {
  if (!dateStr) return null;
  const parts = dateStr.split("-").map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return null;
  const [year, month, day] = parts;
  return new Date(year, month - 1, day);
}

function calculateAge(birthDate: string | null): string {
  const birth = parseLocalDate(birthDate);
  if (!birth) return "Edad desconocida";

  const today = new Date();
  let years = today.getFullYear() - birth.getFullYear();
  let months = today.getMonth() - birth.getMonth();

  if (months < 0 || (months === 0 && today.getDate() < birth.getDate())) {
    years--;
    months += 12;
  }
  if (today.getDate() < birth.getDate()) {
    months--;
    if (months < 0) months = 11;
  }

  if (years < 0) return "Edad desconocida";
  if (years === 0 && months === 0) return "Menos de 1 mes";
  if (years === 0) return `${months} mes${months > 1 ? "es" : ""}`;
  if (months === 0) return `${years} año${years > 1 ? "s" : ""}`;
  return `${years} año${years > 1 ? "s" : ""} y ${months} mes${
    months > 1 ? "es" : ""
  }`;
}

function isBirthday(birthDate: string | null): boolean {
  const birth = parseLocalDate(birthDate);
  if (!birth) return false;
  const today = new Date();
  return (
    today.getMonth() === birth.getMonth() && today.getDate() === birth.getDate()
  );
}

export default function PatientClinicalHeader({
  patient,
  petUid,
  owner,
  isVet,
  activeTurn,
}: PatientClinicalHeaderProps) {
  const cleanOwnerPhone = owner?.phone
    ? owner.phone.replace(/[^0-9]/g, "")
    : "";

  const petMeta = [
    patient.species,
    patient.breed,
    patient.sex,
    patient.reproductive_status,
    calculateAge(patient.birth_date),
  ]
    .filter((v) => v && String(v).trim() !== "")
    .join(" • ");

  return (
    <div className="space-y-6">
      {/* Banner de Turno Activo en Sala de Espera */}
      {isVet && activeTurn && (
        <div
          className={`rounded-2xl p-4 border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
            activeTurn.priority === "urgent"
              ? "bg-red-50 border-red-200 border-l-4 border-l-red-600 text-red-900"
              : "bg-emerald-50/70 border-emerald-200 border-l-4 border-l-petgreen text-petblue"
          }`}
        >
          <div className="flex items-start gap-3">
            <Clock
              className={`w-5 h-5 shrink-0 mt-0.5 ${
                activeTurn.priority === "urgent"
                  ? "text-red-600"
                  : "text-petgreen"
              }`}
            />
            <div>
              <p className="text-sm font-bold">
                Turno en Sala: {activeTurn.visit_type}
                {activeTurn.priority === "urgent" ? " • URGENTE" : ""}
              </p>
              {activeTurn.reception_notes && (
                <p className="text-xs font-medium mt-0.5 opacity-90">
                  Nota de mostrador: {activeTurn.reception_notes}
                </p>
              )}
            </div>
          </div>
          <span className="text-xs font-semibold opacity-80">
            Se cerrará automáticamente al guardar la consulta
          </span>
        </div>
      )}

      {/* Aviso de Cumpleaños */}
      {isBirthday(patient.birth_date) && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl px-5 py-4 flex items-center gap-3.5">
          <span className="text-2xl" aria-hidden="true">
            🎉
          </span>
          <div>
            <p className="text-sm font-bold text-amber-900">
              ¡Hoy es el cumpleaños de {patient.name}!
            </p>
            <p className="text-xs text-amber-800">
              Podés felicitar a su tutor durante la atención.
            </p>
          </div>
        </div>
      )}

      {/* Ficha Resumen del Paciente */}
      <section className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200/70 space-y-5">
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-5">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 min-w-0 w-full">
            <div className="w-20 h-20 rounded-2xl bg-petlight border border-slate-200/70 overflow-hidden flex items-center justify-center shrink-0">
              {patient.avatar_url ? (
                <img
                  src={patient.avatar_url}
                  alt={patient.name}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover"
                />
              ) : (
                <PawPrint className="w-8 h-8 text-slate-400" />
              )}
            </div>

            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-extrabold tracking-tight text-petblue">
                  {patient.name}
                </h1>
                <span className="bg-petlight px-2.5 py-1 rounded-lg text-[11px] font-mono text-slate-600 border border-slate-200/70">
                  UID: {petUid}
                </span>
                {patient.weight && (
                  <span className="bg-petlight px-2.5 py-1 rounded-lg text-xs font-semibold text-petblue border border-slate-200/70 inline-flex items-center gap-1">
                    <Weight className="w-3.5 h-3.5 text-petgreen" />
                    {patient.weight} kg
                  </span>
                )}
              </div>

              <p className="text-xs sm:text-sm text-slate-500 font-medium">
                {petMeta}
              </p>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-1 text-xs text-slate-600 font-medium">
                <span className="inline-flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-petgreen shrink-0" />
                  <span>
                    Tutor:{" "}
                    <strong className="text-petblue">
                      {owner?.full_name || "Sin tutor"}
                    </strong>
                  </span>
                </span>

                <span className="inline-flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-petgreen shrink-0" />
                  <span>{owner?.phone || "Sin teléfono"}</span>
                  {cleanOwnerPhone && (
                    <a
                      href={`https://wa.me/${cleanOwnerPhone}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="ml-1 min-h-[36px] inline-flex items-center bg-emerald-50 text-emerald-800 border border-emerald-200/80 px-2.5 rounded-lg text-[11px] font-bold hover:bg-emerald-100 transition-colors"
                    >
                      WhatsApp
                    </a>
                  )}
                </span>

                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-petgreen shrink-0" />
                  <span>{owner?.location || "Ubicación sin registrar"}</span>
                </span>
              </div>
            </div>
          </div>

          {/* Espacio preparado para Certificados PDF (Módulo 2) */}
          {isVet && (
            <div className="w-full lg:w-auto shrink-0 flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end gap-1.5 pt-2 lg:pt-0 border-t lg:border-t-0 border-slate-200/70">
              <button
                type="button"
                disabled
                title="Disponible en Módulo 2: Generador de Certificados PDF"
                className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 rounded-xl bg-petlight text-slate-500 border border-slate-200/80 text-xs font-bold cursor-not-allowed opacity-80 whitespace-nowrap"
              >
                <FileDown className="w-4 h-4 text-slate-400" />
                <span>Emitir Certificado PDF</span>
                <span className="text-[10px] uppercase tracking-wider bg-white text-slate-500 border border-slate-200 px-1.5 py-0.5 rounded-md">
                  Módulo 2
                </span>
              </button>
            </div>
          )}
        </div>

        {/* Alerta Médica Crítica */}
        {patient.emergency_notes && (
          <div className="bg-red-50 border border-red-200 border-l-4 border-l-red-600 rounded-xl p-4 flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
            <div>
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-red-700 block">
                Alergias / Alertas Médicas Críticas
              </span>
              <p className="text-sm text-red-900 leading-relaxed font-semibold mt-0.5">
                {patient.emergency_notes}
              </p>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}