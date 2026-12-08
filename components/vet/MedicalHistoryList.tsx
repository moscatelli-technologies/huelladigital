"use client";

import React from "react";
import {
  Calendar,
  Syringe,
  Thermometer,
  Weight,
  ShieldCheck,
  FileText,
} from "lucide-react";

export interface Consultation {
  id: string;
  created_at: string;
  visit_type: string;
  diagnosis: string;
  weight: string;
  temperature: string;
  vaccine_details: string | null;
  attachment_url: string | null;
  vetName: string;
  license: string;
}

interface MedicalHistoryListProps {
  consultations: Consultation[];
  isVet: boolean;
}

export default function MedicalHistoryList({
  consultations,
  isVet,
}: MedicalHistoryListProps) {
  return (
    <section
      className={`${
        isVet ? "lg:col-span-7" : "lg:col-span-1"
      } bg-white rounded-2xl p-5 sm:p-6 border border-slate-200/70 space-y-5`}
    >
      <header className="border-b border-slate-200/70 pb-3.5 flex justify-between items-center gap-3">
        <div>
          <h2 className="text-base font-bold text-petblue">
            Historial Clínico
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {isVet
              ? "Registro inmutable de atenciones veterinarias."
              : "Lectura pública de emergencia."}
          </p>
        </div>
        <span className="text-xs bg-petlight text-petblue border border-slate-200/80 px-3 py-1 rounded-full font-bold whitespace-nowrap">
          {consultations.length}{" "}
          {consultations.length === 1 ? "entrada" : "entradas"}
        </span>
      </header>

      {consultations.length === 0 ? (
        <div className="py-12 px-4 text-center bg-petlight rounded-2xl border border-dashed border-slate-200 space-y-2">
          <FileText className="w-8 h-8 mx-auto text-slate-300" />
          <p className="text-sm font-medium text-slate-500">
            No hay registros clínicos previos para este paciente.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {consultations.map((item) => (
            <article
              key={item.id}
              className="bg-petlight/70 rounded-2xl p-4 sm:p-5 border border-slate-200/70 space-y-3.5"
            >
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2.5 border-b border-slate-200/70 pb-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="bg-petblue text-white px-2.5 py-1 rounded-lg text-xs font-bold">
                    {item.visit_type}
                  </span>
                  <span className="text-xs text-slate-500 inline-flex items-center gap-1 font-medium">
                    <Calendar className="w-3.5 h-3.5 text-petgreen" />
                    {item.created_at}
                  </span>
                </div>

                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-petblue bg-white px-3 py-1.5 rounded-xl border border-slate-200/80 max-w-full">
                  <ShieldCheck className="w-4 h-4 text-petgreen shrink-0" />
                  <span className="truncate">
                    {item.vetName} ({item.license})
                  </span>
                </div>
              </div>

              <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                {item.diagnosis}
              </p>

              {(item.weight !== "-" ||
                item.temperature !== "-" ||
                item.vaccine_details ||
                item.attachment_url) && (
                <div className="flex flex-wrap items-center gap-2 pt-1 text-xs font-medium">
                  {item.weight !== "-" && (
                    <span className="inline-flex items-center gap-1.5 bg-white text-petblue px-2.5 py-1.5 rounded-lg border border-slate-200/80">
                      <Weight className="w-3.5 h-3.5 text-petgreen" />
                      <span>{item.weight} kg</span>
                    </span>
                  )}
                  {item.temperature !== "-" && (
                    <span className="inline-flex items-center gap-1.5 bg-white text-petblue px-2.5 py-1.5 rounded-lg border border-slate-200/80">
                      <Thermometer className="w-3.5 h-3.5 text-petgreen" />
                      <span>{item.temperature} °C</span>
                    </span>
                  )}
                  {item.vaccine_details && (
                    <span className="inline-flex items-center gap-1.5 bg-emerald-50 text-emerald-800 px-2.5 py-1.5 rounded-lg border border-emerald-200/70 font-semibold">
                      <Syringe className="w-3.5 h-3.5 text-petgreen" />
                      <span>{item.vaccine_details}</span>
                    </span>
                  )}
                  {item.attachment_url && (
                    <a
                      href={item.attachment_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[44px] inline-flex items-center gap-1.5 bg-white hover:bg-petblue text-petblue hover:text-white px-3 rounded-xl border border-slate-200/80 hover:border-petblue font-bold transition-colors"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>Ver Adjunto Clínico</span>
                    </a>
                  )}
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}