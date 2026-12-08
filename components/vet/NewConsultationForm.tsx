"use client";

import React, { useState, useEffect } from "react";
import { supabase } from "@/lib/supabaseClient";
import {
  FilePlus,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Paperclip,
  X,
} from "lucide-react";
import type { Consultation } from "@/components/vet/MedicalHistoryList";
import type { ActiveWaitingEntry } from "@/components/vet/PatientClinicalHeader";

export interface VetProfileState {
  id: string;
  name: string;
  license: string;
  branchId: string | null;
}

export const VISIT_TYPE_OPTIONS = [
  "Consulta General",
  "Control",
  "Toma de Muestra",
  "Vacunación",
  "Urgencia",
  "Cirugía / Procedimiento",
  "Estudios",
  "Control Dermatológico",
];

const ALLOWED_ATTACHMENT_TYPES: Record<string, string> = {
  "application/pdf": "pdf",
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "application/msword": "doc",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document":
    "docx",
};

const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024; // 10 MB

interface NewConsultationFormProps {
  patientId: string;
  vetProfile: VetProfileState;
  activeTurn: ActiveWaitingEntry | null;
  onConsultationSaved: (
    entry: Consultation,
    updatedWeight: number | null,
    closedTurn: boolean
  ) => void;
}

export default function NewConsultationForm({
  patientId,
  vetProfile,
  activeTurn,
  onConsultationSaved,
}: NewConsultationFormProps) {
  const [saving, setSaving] = useState(false);
  const [successMessage, setSuccessMessage] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [attachmentFile, setAttachmentFile] = useState<File | null>(null);

  const [formState, setFormState] = useState({
    visit_type: "Consulta General",
    diagnosis: "",
    weight: "",
    temperature: "",
    vaccine_details: "",
  });

  // Sincronizar tipo de atención cuando viene desde Sala de Espera
  useEffect(() => {
    if (
      activeTurn?.visit_type &&
      VISIT_TYPE_OPTIONS.includes(activeTurn.visit_type)
    ) {
      setFormState((prev) => ({
        ...prev,
        visit_type: activeTurn.visit_type,
      }));
    }
  }, [activeTurn]);

  const handleFormChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
    >
  ) => {
    const { name, value } = e.target;
    setFormState((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_ATTACHMENT_TYPES[file.type]) {
      setErrorMessage(
        "Formato no soportado. Subí PDF, Word (.doc/.docx) o imagen (JPG, PNG, WebP)."
      );
      e.target.value = "";
      return;
    }

    if (file.size > MAX_ATTACHMENT_BYTES) {
      setErrorMessage("El archivo supera el límite de 10 MB.");
      e.target.value = "";
      return;
    }

    setErrorMessage(null);
    setAttachmentFile(file);
  };

  const handleSaveConsultation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!vetProfile.id || !patientId) return;

    const cleanDiagnosis = formState.diagnosis.trim();
    if (cleanDiagnosis.length < 3) {
      setErrorMessage("Ingresá un diagnóstico u observación clínica válida.");
      return;
    }

    let parsedWeight: number | null = null;
    if (formState.weight.trim() !== "") {
      parsedWeight = Number(formState.weight);
      if (
        Number.isNaN(parsedWeight) ||
        parsedWeight <= 0 ||
        parsedWeight > 300
      ) {
        setErrorMessage("Ingresá un peso válido en kilogramos (ej. 12.5).");
        return;
      }
    }

    let parsedTemp: number | null = null;
    if (formState.temperature.trim() !== "") {
      parsedTemp = Number(formState.temperature);
      if (Number.isNaN(parsedTemp) || parsedTemp < 30 || parsedTemp > 45) {
        setErrorMessage(
          "Ingresá una temperatura corporal válida (30 °C a 45 °C)."
        );
        return;
      }
    }

    setSaving(true);
    setErrorMessage(null);

    try {
      let attachmentUrl: string | null = null;

      if (attachmentFile) {
        const fileExt = ALLOWED_ATTACHMENT_TYPES[attachmentFile.type] || "pdf";
        const fileName = `${patientId}_${Date.now()}.${fileExt}`;

        const { error: uploadError } = await supabase.storage
          .from("medical-records")
          .upload(fileName, attachmentFile, {
            contentType: attachmentFile.type,
          });

        if (uploadError) {
          throw new Error("No se pudo subir el archivo adjunto.");
        }

        const { data: urlData } = supabase.storage
          .from("medical-records")
          .getPublicUrl(fileName);

        attachmentUrl = urlData.publicUrl;
      }

      const { data, error } = await supabase
        .from("medical_records")
        .insert([
          {
            pet_id: patientId,
            vet_id: vetProfile.id,
            visit_type: formState.visit_type,
            diagnosis: cleanDiagnosis,
            weight: parsedWeight,
            temperature: parsedTemp,
            vaccine_details: formState.vaccine_details.trim() || null,
            attachment_url: attachmentUrl,
          },
        ])
        .select(
          "id, created_at, visit_type, diagnosis, weight, temperature, vaccine_details, attachment_url"
        )
        .single();

      if (error) throw error;

      let closedTurn = false;
      if (activeTurn) {
        const updateTurnQuery = supabase
          .from("waiting_room")
          .update({ status: "completed" })
          .eq("id", activeTurn.id);

        if (vetProfile.branchId) {
          await updateTurnQuery.eq("branch_id", vetProfile.branchId);
        } else {
          await updateTurnQuery;
        }
        closedTurn = true;
      }

      const entry: Consultation = {
        id: data.id,
        created_at: new Date(data.created_at).toLocaleDateString("es-AR"),
        visit_type: data.visit_type,
        diagnosis: data.diagnosis,
        weight:
          data.weight !== null && data.weight !== undefined
            ? String(data.weight)
            : "-",
        temperature:
          data.temperature !== null && data.temperature !== undefined
            ? String(data.temperature)
            : "-",
        vaccine_details: data.vaccine_details,
        attachment_url: data.attachment_url,
        vetName: vetProfile.name,
        license: vetProfile.license,
      };

      onConsultationSaved(
        entry,
        typeof data.weight === "number" ? data.weight : null,
        closedTurn
      );

      setSuccessMessage(true);
      setFormState({
        visit_type: "Consulta General",
        diagnosis: "",
        weight: "",
        temperature: "",
        vaccine_details: "",
      });
      setAttachmentFile(null);
      setTimeout(() => setSuccessMessage(false), 4000);
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : "Error al registrar la consulta.";
      setErrorMessage(message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="lg:col-span-5 bg-white rounded-2xl p-5 sm:p-6 border border-slate-200/70 space-y-5">
      <header className="border-b border-slate-200/70 pb-3.5">
        <h2 className="text-base font-bold text-petblue flex items-center gap-2">
          <FilePlus className="w-5 h-5 text-petgreen shrink-0" />
          <span>Registrar Consulta</span>
        </h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Firma digital asociada a {vetProfile.name} ({vetProfile.license}).
        </p>
      </header>

      {successMessage && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 p-3.5 rounded-xl text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-petgreen shrink-0" />
          <span>Consulta registrada y firmada correctamente.</span>
        </div>
      )}

      {errorMessage && (
        <div className="bg-red-50 border border-red-200 text-red-700 p-3.5 rounded-xl text-xs font-semibold flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      <form onSubmit={handleSaveConsultation} className="space-y-4">
        <div>
          <label
            htmlFor="visit-type"
            className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5"
          >
            Tipo de Atención <span className="text-red-500">*</span>
          </label>
          <select
            id="visit-type"
            name="visit_type"
            value={formState.visit_type}
            onChange={handleFormChange}
            className="w-full px-3.5 min-h-[44px] text-base sm:text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-petgreen text-petblue font-medium"
          >
            {VISIT_TYPE_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="consult-weight"
              className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5"
            >
              Peso (kg)
            </label>
            <input
              id="consult-weight"
              type="number"
              step="0.01"
              min="0.05"
              max="300"
              name="weight"
              placeholder="Ej. 14.5"
              value={formState.weight}
              onChange={handleFormChange}
              className="w-full px-3.5 min-h-[44px] text-base sm:text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-petgreen text-petblue font-medium placeholder-slate-400"
            />
          </div>
          <div>
            <label
              htmlFor="consult-temp"
              className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5"
            >
              Temp. (°C)
            </label>
            <input
              id="consult-temp"
              type="number"
              step="0.1"
              min="30"
              max="45"
              name="temperature"
              placeholder="Ej. 38.4"
              value={formState.temperature}
              onChange={handleFormChange}
              className="w-full px-3.5 min-h-[44px] text-base sm:text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-petgreen text-petblue font-medium placeholder-slate-400"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="consult-vaccine"
            className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5"
          >
            Vacuna / Lote (Opcional)
          </label>
          <input
            id="consult-vaccine"
            type="text"
            maxLength={140}
            name="vaccine_details"
            placeholder="Ej. Séxtuple (Lote #ST-441)"
            value={formState.vaccine_details}
            onChange={handleFormChange}
            className="w-full px-3.5 min-h-[44px] text-base sm:text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-petgreen text-petblue font-medium placeholder-slate-400"
          />
        </div>

        <div>
          <span className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
            Adjuntar Estudio / Archivo (Máx. 10 MB)
          </span>
          <div className="flex items-center gap-2">
            <input
              type="file"
              id="file-upload"
              accept=".pdf,.doc,.docx,image/jpeg,image/png,image/webp"
              onChange={handleFileChange}
              className="hidden"
            />
            <label
              htmlFor="file-upload"
              className={`flex-1 min-w-0 flex items-center justify-between px-3.5 min-h-[44px] bg-petlight border rounded-xl cursor-pointer hover:bg-slate-100 transition-colors ${
                attachmentFile
                  ? "border-petgreen text-petblue"
                  : "border-slate-200 text-slate-500"
              }`}
            >
              <span className="text-xs sm:text-sm font-medium truncate pr-3">
                {attachmentFile
                  ? attachmentFile.name
                  : "PDF, Word o Imagen..."}
              </span>
              <Paperclip className="w-4 h-4 shrink-0 text-petgreen" />
            </label>
            {attachmentFile && (
              <button
                type="button"
                aria-label="Quitar archivo adjunto"
                onClick={() => setAttachmentFile(null)}
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl bg-petlight border border-slate-200 text-slate-500 hover:text-red-600 transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        <div>
          <label
            htmlFor="consult-diagnosis"
            className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5"
          >
            Diagnóstico / Tratamiento <span className="text-red-500">*</span>
          </label>
          <textarea
            id="consult-diagnosis"
            name="diagnosis"
            rows={4}
            required
            maxLength={2000}
            placeholder="Detallá hallazgos clínicos, indicaciones y tratamiento..."
            value={formState.diagnosis}
            onChange={handleFormChange}
            className="w-full px-3.5 py-2.5 text-base sm:text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-petgreen text-petblue font-medium resize-none placeholder-slate-400"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="w-full min-h-[48px] flex items-center justify-center gap-2 bg-petgreen hover:bg-emerald-600 text-white font-bold px-4 rounded-xl transition-colors active:scale-[0.98] disabled:opacity-60 cursor-pointer text-sm"
        >
          {saving ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Guardando Historia...</span>
            </>
          ) : (
            <span>Registrar y Firmar Historia</span>
          )}
        </button>
      </form>
    </section>
  );
}