"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";
import {
  Search,
  Calendar,
  ArrowUpRight,
  PawPrint,
  Loader2,
  ScanLine,
  AlertCircle,
  X,
} from "lucide-react";

export interface PatientRecord {
  id: string;
  name: string;
  species: string;
  breed: string;
  ownerName: string;
  lastVisit: string;
  uid: string;
  status: string;
}

interface VetPatientRosterSectionProps {
  patients: PatientRecord[];
}

export default function VetPatientRosterSection({
  patients,
}: VetPatientRosterSectionProps) {
  const router = useRouter();
  const [searchTerm, setSearchTerm] = useState("");
  const [scanUid, setScanUid] = useState("");
  const [scanning, setScanning] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);

  const handleScanSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanUid = scanUid.trim();
    if (!cleanUid) return;

    setScanning(true);
    setScanError(null);

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        throw new Error("Tu sesión expiró. Volvé a iniciar sesión.");
      }

      const { data: cardData, error: cardError } = await supabase
        .from("cards")
        .select("id, pets(id)")
        .eq("uid", cleanUid)
        .single();

      if (cardError || !cardData || !cardData.pets) {
        throw new Error("UID no encontrado o sin mascota vinculada.");
      }

      const petsRel = cardData.pets as { id?: string } | { id?: string }[];
      const petId = Array.isArray(petsRel) ? petsRel[0]?.id : petsRel.id;

      if (!petId) {
        throw new Error(
          "La tarjeta encontrada no tiene una mascota válida asociada."
        );
      }

      const { error: insertError } = await supabase
        .from("vet_patients")
        .insert([{ vet_id: user.id, pet_id: petId }]);

      if (insertError && insertError.code !== "23505") {
        throw insertError;
      }

      router.push(`/vet/patient/${petId}`);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Error al escanear la tarjeta.";
      setScanError(message);
    } finally {
      setScanning(false);
    }
  };

  const filteredPatients = useMemo(() => {
    const normalized = searchTerm.trim().toLowerCase();
    if (!normalized) return patients;
    return patients.filter(
      (p) =>
        p.name.toLowerCase().includes(normalized) ||
        p.uid.toLowerCase().includes(normalized) ||
        p.ownerName.toLowerCase().includes(normalized)
    );
  }, [patients, searchTerm]);

  return (
    <div className="space-y-6">
      {/* Acceso Rápido por Escaneo NFC / UID */}
      <section className="bg-petblue rounded-2xl p-5 sm:p-6 border border-white/10">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-1">
            <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
              <ScanLine className="w-5 h-5 text-petgreen shrink-0" />
              <span>Escanear Nuevo Paciente</span>
            </h2>
            <p className="text-xs sm:text-sm text-slate-300">
              Acercá la tarjeta NFC o ingresá el UID manualmente para abrir la
              ficha clínica.
            </p>
          </div>

          <form
            onSubmit={handleScanSubmit}
            className="w-full lg:w-auto flex flex-col sm:flex-row gap-2.5"
          >
            <div className="relative flex-1 lg:w-64">
              <input
                type="text"
                maxLength={64}
                placeholder="Ej. nfc_test_001"
                value={scanUid}
                onChange={(e) => {
                  setScanUid(e.target.value);
                  if (scanError) setScanError(null);
                }}
                className="w-full pl-4 pr-10 min-h-[48px] text-base sm:text-sm bg-white border border-transparent rounded-xl focus:outline-none focus:ring-2 focus:ring-petgreen text-petblue font-mono placeholder-slate-400"
              />
              {scanUid && (
                <button
                  type="button"
                  aria-label="Limpiar UID"
                  onClick={() => {
                    setScanUid("");
                    setScanError(null);
                  }}
                  className="absolute inset-y-0 right-1 w-9 flex items-center justify-center text-slate-400 hover:text-petblue cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
            <button
              type="submit"
              disabled={scanning || !scanUid.trim()}
              className="min-h-[48px] flex items-center justify-center gap-2 bg-petgreen hover:bg-emerald-600 text-white font-bold text-sm px-6 rounded-xl transition-colors disabled:opacity-60 cursor-pointer shrink-0"
            >
              {scanning ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <span>Acceder Ficha</span>
              )}
            </button>
          </form>
        </div>

        {scanError && (
          <div className="mt-4 bg-red-500/20 text-red-100 px-3.5 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-2 border border-red-400/30">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{scanError}</span>
          </div>
        )}
      </section>

      {/* Padrón de Pacientes (Unificado: Tarjetas Mobile + Tabla Desktop) */}
      <section className="bg-white rounded-2xl border border-slate-200/70 overflow-hidden">
        <header className="p-5 sm:p-6 border-b border-slate-200/70 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h2 className="text-base sm:text-lg font-bold text-petblue">
                Mi Padrón de Pacientes
              </h2>
              <span className="text-xs font-bold bg-petlight text-petblue border border-slate-200/80 px-2.5 py-0.5 rounded-full">
                {filteredPatients.length}{" "}
                {filteredPatients.length === 1 ? "registro" : "registros"}
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-500">
              Mascotas que ya atendiste con acceso rápido a su historia clínica.
            </p>
          </div>

          <div className="w-full md:w-80 relative">
            <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
              <Search className="w-4 h-4" />
            </span>
            <input
              type="text"
              maxLength={80}
              placeholder="Buscar paciente, tutor o UID..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-10 min-h-[44px] text-base sm:text-sm bg-petlight border border-slate-200/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-petgreen focus:bg-white text-petblue placeholder-slate-400 font-medium transition-colors"
            />
            {searchTerm && (
              <button
                type="button"
                aria-label="Limpiar filtro"
                onClick={() => setSearchTerm("")}
                className="absolute inset-y-0 right-1 w-9 flex items-center justify-center text-slate-400 hover:text-petblue cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </header>

        {filteredPatients.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <PawPrint className="w-8 h-8 text-slate-300 mx-auto" />
            <p className="text-sm font-medium text-slate-500 max-w-md mx-auto">
              {patients.length === 0
                ? "Todavía no tenés pacientes en tu padrón. Escaneá una tarjeta NFC o atendé desde la Sala de Espera."
                : "No hay coincidencias para tu búsqueda."}
            </p>
          </div>
        ) : (
          <>
            {/* Vista Mobile (Tarjetas sin scroll horizontal) */}
            <div className="divide-y divide-slate-200/70 md:hidden">
              {filteredPatients.map((patient) => {
                const isStable = patient.status === "Estable";
                return (
                  <article key={patient.id} className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-petlight flex items-center justify-center border border-slate-200/70 shrink-0">
                          <PawPrint className="w-5 h-5 text-petgreen" />
                        </div>
                        <div className="min-w-0">
                          <h3 className="font-bold text-petblue text-sm truncate">
                            {patient.name}
                          </h3>
                          <p className="text-xs text-slate-500 truncate">
                            {[patient.species, patient.breed]
                              .filter(Boolean)
                              .join(" • ")}
                          </p>
                        </div>
                      </div>

                      <span
                        className={`text-[11px] font-semibold px-2.5 py-1 rounded-lg border whitespace-nowrap shrink-0 ${
                          isStable
                            ? "text-emerald-700 bg-emerald-50 border-emerald-200/70"
                            : "text-amber-800 bg-amber-50 border-amber-200/70"
                        }`}
                      >
                        {isStable ? "Estable" : "Con alerta"}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                      <span>
                        Tutor:{" "}
                        <strong className="text-petblue font-semibold">
                          {patient.ownerName}
                        </strong>
                      </span>
                      <span className="font-mono text-[11px] bg-petlight px-2 py-0.5 rounded border border-slate-200/70 text-slate-600">
                        {patient.uid}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-3 pt-1">
                      <span className="text-[11px] text-slate-500 flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        <span>1er contacto: {patient.lastVisit}</span>
                      </span>
                      <Link
                        href={`/vet/patient/${patient.id}`}
                        className="min-h-[44px] inline-flex items-center justify-center gap-1.5 bg-petblue hover:bg-[#0b1f33] text-white text-xs font-bold px-4 rounded-xl transition-colors shrink-0"
                      >
                        <span>Abrir Ficha</span>
                        <ArrowUpRight className="w-3.5 h-3.5 text-petgreen" />
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>

            {/* Vista Escritorio (Tabla Clínica Limpia) */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-petlight text-slate-500 uppercase text-[11px] font-bold tracking-wider border-b border-slate-200/70">
                  <tr>
                    <th className="py-3.5 px-6">Paciente</th>
                    <th className="py-3.5 px-6">Especie / Raza</th>
                    <th className="py-3.5 px-6">Tutor</th>
                    <th className="py-3.5 px-6">UID NFC</th>
                    <th className="py-3.5 px-6">Estado</th>
                    <th className="py-3.5 px-6 text-right">Acción</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/70 text-slate-700">
                  {filteredPatients.map((patient) => {
                    const isStable = patient.status === "Estable";
                    return (
                      <tr
                        key={patient.id}
                        className="hover:bg-petlight/70 transition-colors"
                      >
                        <td className="py-4 px-6">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-xl bg-petlight flex items-center justify-center border border-slate-200/70 shrink-0">
                              <PawPrint className="w-4 h-4 text-petgreen" />
                            </div>
                            <div>
                              <span className="font-bold text-petblue block">
                                {patient.name}
                              </span>
                              <span className="text-[11px] text-slate-500 inline-flex items-center gap-1">
                                <Calendar className="w-3 h-3" />
                                <span>{patient.lastVisit}</span>
                              </span>
                            </div>
                          </div>
                        </td>
                        <td className="py-4 px-6 text-xs">
                          <span className="font-semibold text-petblue block">
                            {patient.species}
                          </span>
                          <span className="text-slate-500">
                            {patient.breed || "—"}
                          </span>
                        </td>
                        <td className="py-4 px-6 text-xs font-medium text-slate-600">
                          {patient.ownerName}
                        </td>
                        <td className="py-4 px-6">
                          <span className="bg-petlight px-2.5 py-1 rounded-md text-[11px] font-mono text-slate-600 border border-slate-200/70 whitespace-nowrap">
                            {patient.uid}
                          </span>
                        </td>
                        <td className="py-4 px-6 text-xs">
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg font-semibold border whitespace-nowrap ${
                              isStable
                                ? "text-emerald-700 bg-emerald-50 border-emerald-200/70"
                                : "text-amber-800 bg-amber-50 border-amber-200/70"
                            }`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                isStable ? "bg-petgreen" : "bg-amber-500"
                              }`}
                            />
                            <span>{patient.status}</span>
                          </span>
                        </td>
                        <td className="py-4 px-6 text-right">
                          <Link
                            href={`/vet/patient/${patient.id}`}
                            className="inline-flex items-center justify-center gap-1.5 bg-petlight hover:bg-petblue text-petblue hover:text-white border border-slate-200/80 hover:border-petblue text-xs font-bold min-h-[44px] px-4 rounded-xl transition-colors whitespace-nowrap"
                          >
                            <span>Abrir Ficha</span>
                            <ArrowUpRight className="w-3.5 h-3.5" />
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>
    </div>
  );
}