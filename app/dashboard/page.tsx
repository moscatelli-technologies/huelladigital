"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";
import {
  ShieldCheck,
  PlusCircle,
  LogOut,
  PawPrint,
  Settings,
  ExternalLink,
  User,
  CreditCard,
  AlertCircle,
  RefreshCw,
  ShoppingBag,
} from "lucide-react";

interface OwnerProfile {
  full_name: string | null;
}

interface PetCardRelation {
  uid: string | null;
}

interface PetDashboardItem {
  id: string;
  name: string;
  species: string | null;
  breed: string | null;
  age: string | number | null;
  avatar_url: string | null;
  cards: PetCardRelation | PetCardRelation[] | null;
}

function extractCardUid(
  cards: PetCardRelation | PetCardRelation[] | null | undefined
): string | null {
  if (Array.isArray(cards)) {
    return cards[0]?.uid || null;
  }
  return cards?.uid || null;
}

export default function OwnerDashboardPage() {
  const router = useRouter();
  const [pets, setPets] = useState<PetDashboardItem[]>([]);
  const [userProfile, setUserProfile] = useState<OwnerProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [signingOut, setSigningOut] = useState(false);

  const fetchDashboardData = useCallback(async () => {
    setLoading(true);
    setFetchError(null);
    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        router.replace("/auth/login");
        return;
      }

      const ownerId = user.id;

      // Consultas en paralelo para reducir latencia en 4G
      const [profileRes, petsRes] = await Promise.all([
        supabase
          .from("profiles")
          .select("full_name")
          .eq("id", ownerId)
          .single(),
        supabase
          .from("pets")
          .select("id, name, species, breed, age, avatar_url, cards (uid)")
          .eq("owner_id", ownerId)
          .order("created_at", { ascending: false }),
      ]);

      if (profileRes.data) {
        setUserProfile(profileRes.data as OwnerProfile);
      }

      if (petsRes.error) {
        throw petsRes.error;
      }

      setPets((petsRes.data as PetDashboardItem[]) || []);
    } catch (error) {
      console.error("Error cargando dashboard:", error);
      setFetchError(
        "No pudimos cargar tus mascotas. Verificá tu conexión e intentá nuevamente."
      );
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  const handleLogout = async () => {
    setSigningOut(true);
    try {
      await supabase.auth.signOut();
      router.replace("/");
    } finally {
      setSigningOut(false);
    }
  };

  const activeCardsCount = pets.filter((pet) =>
    Boolean(extractCardUid(pet.cards))
  ).length;

  return (
    <main className="min-h-screen bg-petlight text-petblue pb-16 overflow-x-hidden">
      {/* Barra Superior */}
      <nav className="bg-petblue text-white border-b border-white/10">
        <div className="max-w-6xl mx-auto px-4 py-3.5 flex justify-between items-center gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5 text-petgreen" />
            </div>
            <div className="min-w-0">
              <span className="font-bold tracking-tight text-sm sm:text-base block truncate">
                Panel de Tutor
              </span>
              <span className="text-[11px] text-slate-300 block truncate sm:hidden">
                {userProfile?.full_name || "HuellaDigital"}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <div className="hidden sm:flex items-center gap-2 text-xs font-medium text-slate-200 bg-white/10 px-3.5 py-2 rounded-xl border border-white/10">
              <User className="w-4 h-4 text-petgreen shrink-0" />
              <span className="max-w-[180px] truncate">
                {userProfile?.full_name || "Tutor"}
              </span>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              disabled={signingOut}
              aria-label="Cerrar sesión"
              className="min-h-[44px] inline-flex items-center justify-center gap-1.5 text-slate-200 hover:text-white hover:bg-white/10 text-xs font-semibold px-3.5 rounded-xl border border-white/15 transition-colors cursor-pointer disabled:opacity-60"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Salir</span>
            </button>
          </div>
        </div>
      </nav>

      <div className="max-w-6xl mx-auto px-4 mt-8 space-y-8">
        {/* Cabecera y Acción Principal */}
        <header className="bg-white rounded-2xl p-6 border border-slate-200/70 flex flex-col md:flex-row justify-between items-start md:items-center gap-5">
          <div className="space-y-1.5">
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-petblue">
              Mis Mascotas
            </h1>
            <p className="text-sm text-slate-500">
              Administrá perfiles de emergencia, libreta sanitaria y tarjetas
              NFC vinculadas.
            </p>
            {!loading && !fetchError && (
              <div className="flex flex-wrap items-center gap-4 pt-1 text-xs font-semibold text-slate-500">
                <span className="inline-flex items-center gap-1.5">
                  <PawPrint className="w-3.5 h-3.5 text-petgreen" />
                  <span>
                    {pets.length}{" "}
                    {pets.length === 1 ? "mascota" : "mascotas"}
                  </span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CreditCard className="w-3.5 h-3.5 text-petgreen" />
                  <span>
                    {activeCardsCount}{" "}
                    {activeCardsCount === 1
                      ? "tarjeta NFC activa"
                      : "tarjetas NFC activas"}
                  </span>
                </span>
              </div>
            )}
          </div>

          <Link
            href="/activate"
            className="w-full md:w-auto min-h-[48px] inline-flex items-center justify-center gap-2 bg-petgreen hover:bg-emerald-600 text-white font-bold px-6 rounded-xl transition-colors active:scale-[0.98] text-sm shrink-0"
          >
            <PlusCircle className="w-5 h-5" />
            <span>Vincular Tarjeta NFC</span>
          </Link>
        </header>

        {/* Estado de Carga (Skeleton) */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="bg-white rounded-2xl border border-slate-200/70 overflow-hidden animate-pulse"
              >
                <div className="h-36 bg-slate-100" />
                <div className="p-5 space-y-3">
                  <div className="h-5 bg-slate-200 rounded w-1/2" />
                  <div className="h-3.5 bg-slate-100 rounded w-3/4" />
                  <div className="h-12 bg-slate-100 rounded-xl w-full" />
                  <div className="flex gap-2 pt-1">
                    <div className="h-11 bg-slate-200 rounded-xl flex-1" />
                    <div className="h-11 bg-slate-100 rounded-xl w-24" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : fetchError ? (
          <div className="bg-white rounded-2xl p-10 border border-slate-200/70 text-center space-y-4">
            <AlertCircle className="w-10 h-10 text-red-500 mx-auto" />
            <div className="space-y-1">
              <h2 className="text-base font-bold text-petblue">
                Error al cargar tu panel
              </h2>
              <p className="text-sm text-slate-500 max-w-md mx-auto">
                {fetchError}
              </p>
            </div>
            <button
              type="button"
              onClick={fetchDashboardData}
              className="min-h-[44px] inline-flex items-center justify-center gap-2 bg-petblue hover:bg-[#0b1f33] text-white text-sm font-bold px-5 rounded-xl transition-colors cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Reintentar</span>
            </button>
          </div>
        ) : pets.length === 0 ? (
          <div className="bg-white rounded-2xl p-10 sm:p-12 border border-slate-200/70 text-center space-y-4">
            <div className="w-14 h-14 bg-petlight rounded-2xl flex items-center justify-center mx-auto border border-slate-200/70">
              <PawPrint className="w-7 h-7 text-slate-400" />
            </div>
            <div className="space-y-1.5 max-w-md mx-auto">
              <h2 className="text-lg font-bold text-petblue">
                Todavía no tenés mascotas vinculadas
              </h2>
              <p className="text-sm text-slate-500 leading-relaxed">
                Si ya tenés tu tarjeta NFC de HuellaDigital, vinculala con el
                botón superior. Si todavía no la pediste, podés conseguirla en
                nuestra tienda oficial ($35.000 ARS + 3 meses GRATIS).
              </p>
            </div>
            <div className="pt-1">
              <Link
                href="/store"
                className="min-h-[44px] inline-flex items-center justify-center gap-2 text-petblue hover:text-petgreen font-bold text-sm px-5 rounded-xl border border-slate-200/70 bg-petlight hover:bg-white transition-colors"
              >
                <ShoppingBag className="w-4 h-4 text-petgreen" />
                <span>Ir a la Tienda Oficial</span>
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {pets.map((pet) => {
              const uid = extractCardUid(pet.cards);
              const metaParts = [pet.species, pet.breed, pet.age]
                .filter((val) => val !== null && val !== undefined && String(val).trim() !== "")
                .join(" • ");

              return (
                <article
                  key={pet.id}
                  className="bg-white rounded-2xl border border-slate-200/70 hover:border-petgreen/60 transition-colors overflow-hidden flex flex-col"
                >
                  <div className="h-36 bg-petlight relative border-b border-slate-200/70 flex items-center justify-center">
                    {pet.avatar_url ? (
                      <img
                        src={pet.avatar_url}
                        alt={pet.name}
                        loading="lazy"
                        decoding="async"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <PawPrint className="w-10 h-10 text-slate-300" />
                    )}

                    <span
                      className={`absolute top-3 right-3 text-[11px] font-bold px-2.5 py-1 rounded-lg border flex items-center gap-1 ${
                        uid
                          ? "bg-white text-petblue border-slate-200/80"
                          : "bg-amber-50 text-amber-800 border-amber-200"
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          uid ? "bg-petgreen" : "bg-amber-500"
                        }`}
                      />
                      <span>{uid ? "NFC Activa" : "Sin tarjeta"}</span>
                    </span>
                  </div>

                  <div className="p-5 flex-1 flex flex-col gap-4">
                    <div>
                      <h2 className="text-lg font-bold text-petblue truncate">
                        {pet.name}
                      </h2>
                      <p className="text-xs text-slate-500 mt-0.5 truncate">
                        {metaParts || "Sin datos adicionales"}
                      </p>
                    </div>

                    <div className="bg-petlight rounded-xl px-3.5 py-2.5 border border-slate-200/70 mt-auto flex items-center justify-between gap-2">
                      <span className="text-[11px] uppercase font-bold text-slate-500 tracking-wider shrink-0">
                        Tarjeta NFC
                      </span>
                      <span className="font-mono text-xs text-petblue font-semibold truncate">
                        {uid || "Sin asignar"}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <Link
                        href={`/pet/${uid || pet.id}`}
                        className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-1.5 bg-petblue hover:bg-[#0b1f33] text-white text-xs font-bold px-3 rounded-xl transition-colors"
                      >
                        <ExternalLink className="w-4 h-4 text-petgreen" />
                        <span>Perfil y Libreta</span>
                      </Link>
                      <Link
                        href={`/dashboard/pet/${pet.id}/edit`}
                        className="min-h-[44px] inline-flex items-center justify-center gap-1.5 bg-white hover:bg-petlight text-petblue text-xs font-bold px-4 rounded-xl border border-slate-200/80 transition-colors shrink-0"
                      >
                        <Settings className="w-4 h-4 text-slate-500" />
                        <span>Editar</span>
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}