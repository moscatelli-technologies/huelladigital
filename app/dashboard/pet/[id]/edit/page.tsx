"use client";

import React, { useEffect, useState, useCallback, Suspense } from "react";
import { useRouter, useParams } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabaseClient";
import {
  ArrowLeft,
  Save,
  Loader2,
  Camera,
  AlertCircle,
  PawPrint,
  CheckCircle2,
  RefreshCw,
} from "lucide-react";

const ALLOWED_IMAGE_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

const MAX_AVATAR_BYTES = 5 * 1024 * 1024; // 5 MB

interface PetEditFormState {
  name: string;
  species: string;
  breed: string;
  birthDate: string;
  sex: string;
  reproductiveStatus: string;
  emergency_notes: string;
}

function EditPetContent() {
  const router = useRouter();
  const params = useParams();
  const petId = typeof params?.id === "string" ? params.id : "";

  const [ownerId, setOwnerId] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedSuccess, setSavedSuccess] = useState(false);

  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [storedAvatarUrl, setStoredAvatarUrl] = useState<string | null>(null);
  const [localPreviewUrl, setLocalPreviewUrl] = useState<string | null>(null);

  const [formData, setFormData] = useState<PetEditFormState>({
    name: "",
    species: "",
    breed: "",
    birthDate: "",
    sex: "Macho",
    reproductiveStatus: "Entero",
    emergency_notes: "",
  });

  // Liberar ObjectURL al cambiar de imagen o desmontar
  useEffect(() => {
    return () => {
      if (localPreviewUrl) {
        URL.revokeObjectURL(localPreviewUrl);
      }
    };
  }, [localPreviewUrl]);

  const fetchPetData = useCallback(async () => {
    if (!petId) {
      router.replace("/dashboard");
      return;
    }

    setLoading(true);
    setLoadError(null);

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        router.replace("/auth/login");
        return;
      }

      setOwnerId(user.id);

      const { data, error: petError } = await supabase
        .from("pets")
        .select(
          "name, species, breed, birth_date, sex, reproductive_status, emergency_notes, avatar_url"
        )
        .eq("id", petId)
        .eq("owner_id", user.id)
        .single();

      if (petError || !data) {
        router.replace("/dashboard");
        return;
      }

      setFormData({
        name: data.name || "",
        species: data.species || "",
        breed: data.breed || "",
        birthDate: data.birth_date || "",
        sex: data.sex || "Macho",
        reproductiveStatus: data.reproductive_status || "Entero",
        emergency_notes: data.emergency_notes || "",
      });

      setStoredAvatarUrl(data.avatar_url || null);
    } catch (err) {
      console.error("Error cargando mascota:", err);
      setLoadError(
        "No pudimos cargar los datos de la mascota. Revisá tu conexión."
      );
    } finally {
      setLoading(false);
    }
  }, [petId, router]);

  useEffect(() => {
    fetchPetData();
  }, [fetchPetData]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_IMAGE_TYPES[file.type]) {
      setError("Formato no soportado. Usá imágenes JPG, PNG o WebP.");
      e.target.value = "";
      return;
    }

    if (file.size > MAX_AVATAR_BYTES) {
      setError("La foto supera el límite de 5 MB. Elegí una imagen más liviana.");
      e.target.value = "";
      return;
    }

    setError(null);
    setAvatarFile(file);
    setLocalPreviewUrl(URL.createObjectURL(file));
  };

  const handleChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ownerId || !petId) return;

    const cleanName = formData.name.trim();
    const cleanSpecies = formData.species.trim();
    const cleanBreed = formData.breed.trim();

    if (cleanName.length < 2) {
      setError("Ingresá un nombre válido para la mascota.");
      return;
    }

    if (cleanSpecies.length < 2) {
      setError("Ingresá la especie de la mascota (ej. Perro, Gato).");
      return;
    }

    setSaving(true);
    setError(null);

    try {
      let publicAvatarUrl = storedAvatarUrl;

      if (avatarFile) {
        const fileExt = ALLOWED_IMAGE_TYPES[avatarFile.type] || "jpg";
        const fileName = `pet_${petId}_${Date.now()}.${fileExt}`;

        const { error: uploadError } = await supabase.storage
          .from("pet-avatars")
          .upload(fileName, avatarFile, {
            upsert: true,
            contentType: avatarFile.type,
          });

        if (uploadError) {
          throw new Error("No se pudo subir la nueva fotografía.");
        }

        const { data: urlData } = supabase.storage
          .from("pet-avatars")
          .getPublicUrl(fileName);

        publicAvatarUrl = urlData.publicUrl;
      }

      const { error: updateError } = await supabase
        .from("pets")
        .update({
          name: cleanName,
          species: cleanSpecies,
          breed: cleanBreed,
          birth_date: formData.birthDate || null,
          sex: formData.sex,
          reproductive_status: formData.reproductiveStatus,
          emergency_notes: formData.emergency_notes.trim(),
          avatar_url: publicAvatarUrl,
        })
        .eq("id", petId)
        .eq("owner_id", ownerId);

      if (updateError) throw updateError;

      setSavedSuccess(true);
      router.replace("/dashboard");
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : "Ocurrió un error al guardar los cambios.";
      setError(message);
    } finally {
      setSaving(false);
    }
  };

  const displayAvatar = localPreviewUrl || storedAvatarUrl;
  const petSubtitle = [formData.species, formData.breed]
    .filter((v) => v.trim() !== "")
    .join(" • ");

  return (
    <main className="min-h-screen bg-petlight text-petblue pb-16 overflow-x-hidden">
      {/* Barra Superior */}
      <nav className="bg-petblue text-white border-b border-white/10">
        <div className="max-w-2xl mx-auto px-4 py-3.5 flex items-center justify-between gap-3">
          <Link
            href="/dashboard"
            className="min-h-[44px] inline-flex items-center gap-2 text-xs font-semibold text-slate-200 hover:text-white hover:bg-white/10 px-3.5 rounded-xl border border-white/15 transition-colors"
          >
            <ArrowLeft className="w-4 h-4 text-petgreen" />
            <span>Volver al Panel</span>
          </Link>
          <span className="text-xs font-semibold text-slate-300">
            Edición de Perfil
          </span>
        </div>
      </nav>

      <div className="max-w-2xl mx-auto px-4 mt-8">
        {loading ? (
          <div className="bg-white rounded-2xl border border-slate-200/70 p-6 sm:p-8 space-y-6 animate-pulse">
            <div className="flex flex-col items-center gap-3">
              <div className="w-28 h-28 rounded-full bg-slate-100" />
              <div className="h-4 w-32 bg-slate-200 rounded" />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="h-11 bg-slate-100 rounded-xl" />
              <div className="h-11 bg-slate-100 rounded-xl" />
            </div>
            <div className="h-24 bg-slate-100 rounded-xl" />
          </div>
        ) : loadError ? (
          <div className="bg-white rounded-2xl border border-slate-200/70 p-10 text-center space-y-4">
            <AlertCircle className="w-10 h-10 text-red-500 mx-auto" />
            <div className="space-y-1">
              <h1 className="text-base font-bold text-petblue">
                Error al cargar la mascota
              </h1>
              <p className="text-sm text-slate-500">{loadError}</p>
            </div>
            <button
              type="button"
              onClick={fetchPetData}
              className="min-h-[44px] inline-flex items-center justify-center gap-2 bg-petblue hover:bg-[#0b1f33] text-white text-sm font-bold px-5 rounded-xl transition-colors cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Reintentar</span>
            </button>
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200/70 overflow-hidden">
            {/* Cabecera del Formulario */}
            <header className="px-6 py-5 border-b border-slate-200/70">
              <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-petblue">
                {formData.name || "Editar Mascota"}
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                {petSubtitle
                  ? `${petSubtitle} • Actualizá los datos visibles en el perfil NFC`
                  : "Actualizá la fotografía y las notas médicas de emergencia."}
              </p>
            </header>

            <form onSubmit={handleSubmit} className="p-6 sm:p-8 space-y-6">
              {error && (
                <div className="bg-red-50 text-red-700 p-3.5 rounded-xl text-xs sm:text-sm font-semibold border border-red-200 flex items-center gap-2.5">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {savedSuccess && (
                <div className="bg-emerald-50 text-emerald-800 p-3.5 rounded-xl text-xs sm:text-sm font-semibold border border-emerald-200 flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-petgreen shrink-0" />
                  <span>Cambios guardados. Volviendo al panel...</span>
                </div>
              )}

              {/* Fotografía */}
              <div className="flex flex-col items-center gap-3">
                <div className="w-28 h-28 rounded-full border-2 border-slate-200/80 bg-petlight overflow-hidden flex items-center justify-center">
                  {displayAvatar ? (
                    <img
                      src={displayAvatar}
                      alt={formData.name || "Mascota"}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <PawPrint className="w-10 h-10 text-slate-300" />
                  )}
                </div>

                <label
                  htmlFor="avatar-upload"
                  className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 rounded-xl border border-slate-200/80 bg-petlight hover:bg-slate-100 text-petblue text-xs font-bold cursor-pointer transition-colors"
                >
                  <Camera className="w-4 h-4 text-petgreen" />
                  <span>Cambiar fotografía</span>
                  <input
                    id="avatar-upload"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </label>
                <span className="text-[11px] text-slate-500">
                  JPG, PNG o WebP • Máximo 5 MB
                </span>
              </div>

              {/* Nombre y Fecha de Nacimiento */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="pet-name"
                    className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5"
                  >
                    Nombre <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <PawPrint className="w-4 h-4 absolute left-3.5 top-3.5 text-slate-400 pointer-events-none" />
                    <input
                      id="pet-name"
                      type="text"
                      name="name"
                      required
                      maxLength={60}
                      value={formData.name}
                      onChange={handleChange}
                      className="w-full pl-10 pr-4 min-h-[44px] text-base sm:text-sm bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-petgreen focus:border-petgreen outline-none text-petblue font-medium"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="pet-birth-date"
                    className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5"
                  >
                    Fecha de Nacimiento
                  </label>
                  <input
                    id="pet-birth-date"
                    type="date"
                    name="birthDate"
                    value={formData.birthDate}
                    onChange={handleChange}
                    className="w-full px-4 min-h-[44px] text-base sm:text-sm bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-petgreen focus:border-petgreen outline-none text-petblue font-medium"
                  />
                </div>
              </div>

              {/* Especie y Raza */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="pet-species"
                    className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5"
                  >
                    Especie <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="pet-species"
                    type="text"
                    name="species"
                    required
                    maxLength={50}
                    placeholder="Ej. Perro, Gato"
                    value={formData.species}
                    onChange={handleChange}
                    className="w-full px-4 min-h-[44px] text-base sm:text-sm bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-petgreen focus:border-petgreen outline-none text-petblue font-medium placeholder-slate-400"
                  />
                </div>

                <div>
                  <label
                    htmlFor="pet-breed"
                    className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5"
                  >
                    Raza
                  </label>
                  <input
                    id="pet-breed"
                    type="text"
                    name="breed"
                    maxLength={50}
                    placeholder="Ej. Mestizo, Labrador"
                    value={formData.breed}
                    onChange={handleChange}
                    className="w-full px-4 min-h-[44px] text-base sm:text-sm bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-petgreen focus:border-petgreen outline-none text-petblue font-medium placeholder-slate-400"
                  />
                </div>
              </div>

              {/* Sexo y Estado Reproductivo */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="pet-sex"
                    className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5"
                  >
                    Sexo
                  </label>
                  <select
                    id="pet-sex"
                    name="sex"
                    value={formData.sex}
                    onChange={handleChange}
                    className="w-full px-3.5 min-h-[44px] text-base sm:text-sm bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-petgreen focus:border-petgreen outline-none text-petblue font-medium"
                  >
                    <option value="Macho">Macho</option>
                    <option value="Hembra">Hembra</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="pet-reproductive"
                    className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5"
                  >
                    Estado Reproductivo
                  </label>
                  <select
                    id="pet-reproductive"
                    name="reproductiveStatus"
                    value={formData.reproductiveStatus}
                    onChange={handleChange}
                    className="w-full px-3.5 min-h-[44px] text-base sm:text-sm bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-petgreen focus:border-petgreen outline-none text-petblue font-medium"
                  >
                    <option value="Entero">Entero</option>
                    <option value="Castrado">Castrado</option>
                  </select>
                </div>
              </div>

              {/* Alertas Médicas */}
              <div>
                <label
                  htmlFor="pet-emergency-notes"
                  className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5"
                >
                  Alertas Médicas / Notas de Emergencia
                </label>
                <div className="relative">
                  <AlertCircle className="w-4 h-4 absolute left-3.5 top-3.5 text-slate-400 pointer-events-none" />
                  <textarea
                    id="pet-emergency-notes"
                    name="emergency_notes"
                    rows={4}
                    maxLength={500}
                    value={formData.emergency_notes}
                    onChange={handleChange}
                    placeholder="Ej. Alérgico a penicilina, medicación diaria, cuidados especiales..."
                    className="w-full pl-10 pr-4 py-2.5 text-base sm:text-sm bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-petgreen focus:border-petgreen outline-none resize-none text-petblue font-medium placeholder-slate-400"
                  />
                </div>
              </div>

              {/* Acciones */}
              <div className="pt-4 border-t border-slate-200/70 flex flex-col-reverse sm:flex-row gap-3">
                <Link
                  href="/dashboard"
                  className="sm:w-36 min-h-[48px] inline-flex justify-center items-center rounded-xl font-bold text-sm text-slate-600 bg-petlight hover:bg-slate-100 border border-slate-200/80 transition-colors"
                >
                  Cancelar
                </Link>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 min-h-[48px] inline-flex justify-center items-center gap-2 rounded-xl font-bold text-sm text-white bg-petgreen hover:bg-emerald-600 transition-colors active:scale-[0.98] disabled:opacity-60 cursor-pointer"
                >
                  {saving ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Guardando...</span>
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4" />
                      <span>Guardar Cambios</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </main>
  );
}

export default function EditPetPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-petlight flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-petgreen" />
        </div>
      }
    >
      <EditPetContent />
    </Suspense>
  );
}