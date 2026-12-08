import React from "react";
import Link from "next/link";
import {
  ShieldCheck,
  QrCode,
  Stethoscope,
  HeartHandshake,
  Building2,
  ArrowRight,
  PawPrint,
  ExternalLink,
  ShoppingBag,
  CheckCircle2,
} from "lucide-react";
import NfcCardMockup from "@/components/NfcCardMockup";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-petlight text-petblue flex flex-col justify-between overflow-x-hidden selection:bg-petgreen selection:text-white">
      <main className="flex-1">
        {/* Hero Principal */}
        <section className="bg-petblue text-white pt-10 pb-16 lg:py-20 px-4">
          <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Tarjeta 3D */}
            <div className="lg:col-span-5 flex justify-center w-full">
              <div className="w-full max-w-md">
                <NfcCardMockup />
              </div>
            </div>

            {/* Propuesta de Valor */}
            <div className="lg:col-span-7 space-y-6 text-center lg:text-left lg:pl-6">
              <div className="inline-flex items-center gap-2 bg-white/10 px-3.5 py-1.5 rounded-full text-xs font-semibold tracking-wide text-petgreen border border-white/10 mx-auto lg:mx-0">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>Identificación Inteligente • Misiones</span>
              </div>

              <h1 className="text-3xl sm:text-5xl lg:text-[52px] font-extrabold tracking-tight text-white leading-[1.12]">
                Cuidado y respaldo digital para{" "}
                <span className="text-petgreen">tus mascotas</span>
              </h1>

              <p className="text-sm sm:text-base text-slate-300 max-w-xl mx-auto lg:mx-0 leading-relaxed">
                Identificación NFC y QR al instante, libreta sanitaria digital
                respaldada por veterinarios matriculados y red comunitaria en
                toda la provincia.
              </p>

              <div className="flex flex-col sm:flex-row justify-center lg:justify-start items-center gap-3 pt-2">
                <Link
                  href="/activate"
                  className="w-full sm:w-auto min-h-[48px] flex items-center justify-center gap-2 bg-petgreen hover:bg-emerald-600 text-white font-bold px-7 rounded-xl transition-colors active:scale-[0.98] text-sm"
                >
                  <span>Activar mi Tarjeta NFC</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>

                <Link
                  href="/vet/login"
                  className="w-full sm:w-auto min-h-[48px] flex items-center justify-center gap-2 text-slate-200 hover:text-white hover:bg-white/10 font-semibold px-6 rounded-xl border border-white/15 transition-colors text-sm"
                >
                  <Stethoscope className="w-4 h-4 text-petgreen" />
                  <span>Acceso Veterinario</span>
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Pilares del Sistema */}
        <section className="max-w-6xl mx-auto px-4 py-14 lg:py-16">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <article className="bg-white rounded-2xl p-6 border border-slate-200/70 space-y-3">
              <div className="w-11 h-11 rounded-xl bg-petlight flex items-center justify-center border border-slate-200/70">
                <QrCode className="w-5 h-5 text-petgreen" />
              </div>
              <h2 className="text-base font-bold text-petblue">
                Identificación Instantánea
              </h2>
              <p className="text-sm text-slate-500 leading-relaxed">
                Escaneo NFC y QR sin descargar apps. Quien encuentre a tu
                mascota accede a tus datos de contacto en segundos.
              </p>
            </article>

            <article className="bg-white rounded-2xl p-6 border border-slate-200/70 space-y-3">
              <div className="w-11 h-11 rounded-xl bg-petlight flex items-center justify-center border border-slate-200/70">
                <Stethoscope className="w-5 h-5 text-petgreen" />
              </div>
              <h2 className="text-base font-bold text-petblue">
                Historia Clínica Segura
              </h2>
              <p className="text-sm text-slate-500 leading-relaxed">
                Vacunas, controles y alertas críticas cargadas exclusivamente
                por veterinarios habilitados en Misiones.
              </p>
            </article>

            <article className="bg-white rounded-2xl p-6 border border-slate-200/70 space-y-3">
              <div className="w-11 h-11 rounded-xl bg-petlight flex items-center justify-center border border-slate-200/70">
                <HeartHandshake className="w-5 h-5 text-petgreen" />
              </div>
              <h2 className="text-base font-bold text-petblue">
                Comunidad Misionera
              </h2>
              <p className="text-sm text-slate-500 leading-relaxed">
                Adopciones responsables, alertas de extravío y directorio de
                clínicas veterinarias en Posadas y toda la provincia.
              </p>
            </article>
          </div>
        </section>

        {/* Bloque Comercial Oficial */}
        <section className="max-w-6xl mx-auto px-4 pb-16">
          <div className="bg-petblue rounded-3xl p-7 sm:p-10 text-white border border-slate-200/10 flex flex-col lg:flex-row items-center justify-between gap-8">
            <div className="space-y-4 max-w-xl text-center lg:text-left">
              <span className="inline-block text-xs font-bold uppercase tracking-wider text-petgreen">
                Tienda Oficial • Misiones
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight">
                Protegé a tu mascota con la{" "}
                <span className="text-petgreen">Tarjeta Inteligente NFC</span>
              </h2>
              <p className="text-sm text-slate-300 leading-relaxed">
                Resistente al agua, sin baterías y lista para vincular en 1
                minuto. Contacto directo por WhatsApp con un solo toque.
              </p>

              <ul className="flex flex-wrap justify-center lg:justify-start gap-x-6 gap-y-2 text-xs sm:text-sm text-slate-200 pt-1">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-petgreen shrink-0" />
                  <span>Envío a toda la provincia</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-petgreen shrink-0" />
                  <span>3 meses GRATIS incluidos</span>
                </li>
              </ul>
            </div>

            <div className="w-full lg:w-auto lg:min-w-[290px] bg-white text-petblue rounded-2xl p-6 border border-slate-200/70 text-center space-y-3 shrink-0">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
                Tarjeta NFC + Perfil Digital
              </span>
              <div>
                <div className="text-3xl font-black tracking-tight text-petblue">
                  $35.000{" "}
                  <span className="text-xs font-semibold text-slate-500">
                    ARS
                  </span>
                </div>
                <p className="text-xs font-semibold text-petgreen mt-1">
                  + 3 meses GRATIS
                </p>
                <p className="text-xs text-slate-500 mt-0.5">
                  Luego $4.000 ARS/mes
                </p>
              </div>

              <Link
                href="/store"
                className="w-full min-h-[48px] flex items-center justify-center gap-2 bg-petgreen hover:bg-emerald-600 text-white font-bold px-6 rounded-xl transition-colors active:scale-[0.98] text-sm"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>Comprar Tarjeta</span>
              </Link>
            </div>
          </div>
        </section>

        {/* Acceso Rápido al Ecosistema */}
        <section className="max-w-6xl mx-auto px-4 pb-20 space-y-8">
          <div className="text-center space-y-1.5">
            <h2 className="text-2xl font-bold tracking-tight text-petblue">
              Explorá el Ecosistema
            </h2>
            <p className="text-sm text-slate-500 max-w-md mx-auto">
              Accedé directo a los módulos principales de HuellaDigital.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Link
              href="/dashboard"
              className="bg-white rounded-2xl p-5 border border-slate-200/70 hover:border-petgreen transition-colors group flex flex-col justify-between gap-5 min-h-[160px]"
            >
              <div className="space-y-2.5">
                <div className="w-10 h-10 rounded-xl bg-petlight flex items-center justify-center text-petblue group-hover:bg-petgreen group-hover:text-white transition-colors">
                  <PawPrint className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold text-petblue">
                  Panel de Tutor
                </h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Gestioná tus mascotas vinculadas y consultá su libreta
                  sanitaria.
                </p>
              </div>
              <span className="text-xs font-bold text-petgreen inline-flex items-center gap-1">
                <span>Ingresar</span>
                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
              </span>
            </Link>

            <Link
              href="/ecosystem/adoptions"
              className="bg-white rounded-2xl p-5 border border-slate-200/70 hover:border-petgreen transition-colors group flex flex-col justify-between gap-5 min-h-[160px]"
            >
              <div className="space-y-2.5">
                <div className="w-10 h-10 rounded-xl bg-petlight flex items-center justify-center text-petblue group-hover:bg-petgreen group-hover:text-white transition-colors">
                  <HeartHandshake className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold text-petblue">
                  Red de Adopciones
                </h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Publicaciones de adopción y avisos de mascotas extraviadas.
                </p>
              </div>
              <span className="text-xs font-bold text-petgreen inline-flex items-center gap-1">
                <span>Ver comunidad</span>
                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
              </span>
            </Link>

            <Link
              href="/ecosystem/directory"
              className="bg-white rounded-2xl p-5 border border-slate-200/70 hover:border-petgreen transition-colors group flex flex-col justify-between gap-5 min-h-[160px]"
            >
              <div className="space-y-2.5">
                <div className="w-10 h-10 rounded-xl bg-petlight flex items-center justify-center text-petblue group-hover:bg-petgreen group-hover:text-white transition-colors">
                  <Building2 className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold text-petblue">
                  Directorio Veterinario
                </h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Clínicas adheridas y atención de urgencias en Misiones.
                </p>
              </div>
              <span className="text-xs font-bold text-petgreen inline-flex items-center gap-1">
                <span>Ver directorio</span>
                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
              </span>
            </Link>

            <Link
              href="/pet/1"
              target="_blank"
              rel="noopener noreferrer"
              className="bg-white rounded-2xl p-5 border border-slate-200/70 hover:border-petgreen transition-colors group flex flex-col justify-between gap-5 min-h-[160px]"
            >
              <div className="space-y-2.5">
                <div className="w-10 h-10 rounded-xl bg-petlight flex items-center justify-center text-petblue group-hover:bg-petgreen group-hover:text-white transition-colors">
                  <ExternalLink className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold text-petblue">
                  Perfil de Ejemplo
                </h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Mirá cómo se ve una ficha pública de emergencia al escanear.
                </p>
              </div>
              <span className="text-xs font-bold text-petgreen inline-flex items-center gap-1">
                <span>Abrir perfil</span>
                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
              </span>
            </Link>
          </div>
        </section>
      </main>

      {/* Footer Institucional */}
      <footer className="bg-petblue text-white py-8 px-4 border-t border-white/10">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row justify-between items-center gap-4 text-center sm:text-left">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 bg-petgreen rounded-lg flex items-center justify-center">
              <PawPrint className="w-4 h-4 text-white" />
            </div>
            <span className="font-bold text-sm tracking-tight">
              HuellaDigital Misiones
            </span>
          </div>

          <nav
            aria-label="Enlaces institucionales"
            className="flex flex-wrap justify-center gap-x-6 gap-y-2 text-xs text-slate-300 font-medium"
          >
            <Link
              href="/ecosystem/directory"
              className="min-h-[44px] inline-flex items-center hover:text-petgreen transition-colors"
            >
              Soporte
            </Link>
            <Link
              href="/vet/login"
              className="min-h-[44px] inline-flex items-center hover:text-petgreen transition-colors"
            >
              Portal Veterinario
            </Link>
            <Link
              href="/store"
              className="min-h-[44px] inline-flex items-center hover:text-petgreen transition-colors"
            >
              Tienda Oficial
            </Link>
          </nav>

          <p className="text-xs text-slate-400">
            HuellaDigital • Misiones, Argentina
          </p>
        </div>
      </footer>
    </div>
  );
}