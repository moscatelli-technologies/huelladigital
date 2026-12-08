import React from "react";
import { Smartphone, QrCode, Wifi, PawPrint } from "lucide-react";

export default function NfcCardMockup() {
  return (
    <div className="relative w-full flex flex-col items-center justify-center py-6 sm:py-8 select-none">
      <style>{`
        .hd-perspective {
          perspective: 1100px;
        }
        .hd-card-3d {
          transform-style: preserve-3d;
          will-change: transform;
          animation: hd-spin-y 12s infinite linear;
        }
        .hd-card-3d:hover {
          animation-play-state: paused;
        }
        .hd-face {
          backface-visibility: hidden;
          -webkit-backface-visibility: hidden;
        }
        .hd-face-back {
          transform: rotateY(180deg);
        }
        @keyframes hd-spin-y {
          from { transform: rotateY(0deg); }
          to { transform: rotateY(360deg); }
        }
        @media (prefers-reduced-motion: reduce) {
          .hd-card-3d {
            animation: none;
          }
        }
      `}</style>

      {/* Escenario 3D */}
      <div className="hd-perspective w-full flex justify-center px-2">
        {/* Contenedor CR80 (Aspect Ratio 1.586:1) */}
        <div className="hd-card-3d relative w-full max-w-[340px] aspect-[1.586/1] rounded-2xl shadow-xl">
          {/* ==================== CARA FRONT ==================== */}
          <div className="hd-face absolute inset-0 bg-white rounded-2xl border border-slate-200/80 flex flex-col items-center justify-center overflow-hidden p-5">
            {/* Indicador NFC */}
            <div className="absolute top-3.5 right-4 flex flex-col items-center text-petblue/80">
              <Wifi className="w-4 h-4 sm:w-5 sm:h-5 rotate-90" />
              <span className="text-[9px] font-bold tracking-wider mt-0.5">
                NFC
              </span>
            </div>

            {/* Logotipo Institucional */}
            <img
              src="/logo-huella.png"
              alt="HuellaDigital"
              loading="eager"
              decoding="async"
              fetchPriority="high"
              className="w-[68%] h-auto object-contain"
            />
          </div>

          {/* ==================== CARA BACK ==================== */}
          <div className="hd-face hd-face-back absolute inset-0 bg-white text-petblue rounded-2xl border border-slate-200/80 flex flex-col items-center justify-between py-4 sm:py-5 px-4 overflow-hidden">
            {/* Texto Superior */}
            <p className="text-center text-xs sm:text-[13px] font-semibold leading-snug text-petblue">
              Escaneá el código QR
              <br />
              o acercá tu celular (NFC)
            </p>

            {/* Bloque Central (QR + NFC) */}
            <div className="flex items-center justify-center gap-5 sm:gap-6 w-full">
              <div className="bg-petlight p-1.5 rounded-xl border border-slate-200/70">
                <QrCode
                  className="w-16 h-16 sm:w-[76px] sm:h-[76px] text-petblue"
                  strokeWidth={1.5}
                />
              </div>

              <div className="relative flex items-center justify-center pr-3">
                <Smartphone
                  className="w-10 h-14 sm:w-11 sm:h-16 text-petblue fill-petblue/5"
                  strokeWidth={1.5}
                />
                <div className="absolute right-0 top-1/2 -translate-y-1/2 w-8 h-5 sm:w-9 sm:h-6 bg-white border-2 border-petblue rounded flex items-center justify-center shadow-sm">
                  <PawPrint className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-petblue" />
                </div>
              </div>
            </div>

            {/* Base / Dominio */}
            <strong className="text-xs sm:text-sm font-bold tracking-wide text-petblue">
              huelladigital.com
            </strong>
          </div>
        </div>
      </div>

      {/* Sombra sutil liviana (sin blur costoso) */}
      <div
        aria-hidden="true"
        className="w-[200px] sm:w-[240px] h-3 mt-5 rounded-full opacity-40"
        style={{
          background:
            "radial-gradient(ellipse at center, rgba(15,41,66,0.65) 0%, rgba(15,41,66,0) 70%)",
        }}
      />

      <span className="text-[11px] text-slate-300 mt-3 font-medium flex items-center gap-2">
        <span className="w-1.5 h-1.5 rounded-full bg-petgreen" />
        <span>Vista 360° • Apoyá el puntero para pausar</span>
      </span>
    </div>
  );
}