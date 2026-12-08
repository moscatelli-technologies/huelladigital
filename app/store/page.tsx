"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useAuth } from "../context/AuthContext";
import {
  ShieldCheck,
  MapPin,
  Truck,
  ShoppingBag,
  X,
  MessageCircle,
  Image as ImageIcon,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
} from "lucide-react";
import { supabase } from "@/lib/supabaseClient";

interface StoreProduct {
  id: string;
  name: string;
  description: string | null;
  price: number;
  image_url: string | null;
}

const COMPANY_WHATSAPP = "5493764269382";

const MISIONES_CITIES = [
  "Posadas",
  "Garupá",
  "Oberá",
  "Eldorado",
  "Puerto Iguazú",
  "Leandro N. Alem",
  "Apóstoles",
  "Otra",
];

export default function StorePage() {
  const { profile } = useAuth();
  const [products, setProducts] = useState<StoreProduct[]>([]);
  const [isLoadingProducts, setIsLoadingProducts] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);

  // Estados del modal de compra
  const [selectedProduct, setSelectedProduct] = useState<StoreProduct | null>(
    null
  );
  const [checkoutName, setCheckoutName] = useState("");
  const [checkoutCity, setCheckoutCity] = useState("Posadas");
  const [checkoutAddress, setCheckoutAddress] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  const fetchProducts = useCallback(async () => {
    setIsLoadingProducts(true);
    setFetchError(null);
    try {
      const { data, error } = await supabase
        .from("products")
        .select("id, name, description, price, image_url")
        .eq("is_active", true)
        .order("created_at", { ascending: false });

      if (error) throw error;
      setProducts((data as StoreProduct[]) || []);
    } catch (error) {
      console.error("Error obteniendo productos:", error);
      setFetchError("No pudimos cargar el catálogo. Revisá tu conexión.");
    } finally {
      setIsLoadingProducts(false);
    }
  }, []);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  // Precargar nombre del perfil si el campo está vacío al abrir el modal
  useEffect(() => {
    if (selectedProduct && profile?.full_name && !checkoutName) {
      setCheckoutName(profile.full_name);
    }
  }, [selectedProduct, profile?.full_name, checkoutName]);

  // Cerrar modal con Escape
  useEffect(() => {
    if (!selectedProduct) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSelectedProduct(null);
        setFormError(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedProduct]);

  const handleOpenModal = (product: StoreProduct) => {
    setFormError(null);
    setSelectedProduct(product);
  };

  const handleCloseModal = () => {
    setSelectedProduct(null);
    setFormError(null);
  };

  const handleWhatsAppCheckout = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProduct) return;

    const cleanName = checkoutName.trim();
    const cleanAddress = checkoutAddress.trim();

    if (cleanName.length < 3) {
      setFormError("Ingresá tu nombre y apellido completo.");
      return;
    }

    if (cleanAddress.length < 5) {
      setFormError("Ingresá una dirección válida para coordinar la entrega.");
      return;
    }

    setFormError(null);

    const formattedPrice = Number(selectedProduct.price).toLocaleString(
      "es-AR"
    );

    const message = `¡Hola HuellaDigital! Quiero realizar una compra:
• Producto: ${selectedProduct.name}
• Total: $${formattedPrice} ARS

Datos de entrega:
• Nombre: ${cleanName}
• Localidad: ${checkoutCity}
• Dirección: ${cleanAddress}

¿Me pasan los datos para transferir y coordinar el envío?`;

    const url = `https://wa.me/${COMPANY_WHATSAPP}?text=${encodeURIComponent(
      message
    )}`;
    window.open(url, "_blank", "noopener,noreferrer");

    handleCloseModal();
  };

  return (
    <main className="min-h-screen bg-petlight text-petblue py-10 sm:py-14 px-4 overflow-x-hidden">
      <div className="max-w-6xl mx-auto space-y-10">
        {/* Encabezado */}
        <header className="text-center max-w-2xl mx-auto space-y-3">
          <div className="inline-flex items-center gap-2 bg-white px-3.5 py-1.5 rounded-full text-xs font-bold text-petblue border border-slate-200/70">
            <ShieldCheck className="w-4 h-4 text-petgreen shrink-0" />
            <span>Tienda Oficial • Misiones</span>
          </div>

          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-petblue">
            Equipamiento HuellaDigital
          </h1>

          <p className="text-sm sm:text-base text-slate-500 leading-relaxed">
            Tarjetas inteligentes NFC y QR listas para vincular al perfil
            sanitario de tu mascota en menos de 1 minuto.
          </p>
        </header>

        {/* Barra de Confianza y Condiciones Vigentes */}
        <section
          aria-label="Condiciones comerciales"
          className="bg-white rounded-2xl border border-slate-200/70 px-5 py-4"
        >
          <ul className="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-4 text-xs sm:text-sm text-slate-600 font-medium">
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-petgreen shrink-0" />
              <span>
                <strong className="text-petblue">3 meses GRATIS</strong> de
                suscripción (luego $4.000 ARS/mes)
              </span>
            </li>
            <li className="flex items-center gap-2.5">
              <ShieldCheck className="w-4 h-4 text-petgreen shrink-0" />
              <span>Resistente al agua, sin baterías ni apps</span>
            </li>
            <li className="flex items-center gap-2.5">
              <Truck className="w-4 h-4 text-petgreen shrink-0" />
              <span>Envíos coordinados a toda la provincia</span>
            </li>
          </ul>
        </section>

        {/* Catálogo */}
        {isLoadingProducts ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="bg-white rounded-2xl border border-slate-200/70 overflow-hidden animate-pulse"
              >
                <div className="aspect-[4/3] bg-slate-100" />
                <div className="p-6 space-y-3">
                  <div className="h-5 bg-slate-200 rounded w-3/4" />
                  <div className="h-3.5 bg-slate-100 rounded w-full" />
                  <div className="h-3.5 bg-slate-100 rounded w-2/3" />
                  <div className="pt-4 flex items-center justify-between">
                    <div className="h-7 bg-slate-200 rounded w-28" />
                    <div className="h-11 bg-slate-200 rounded-xl w-28" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : fetchError ? (
          <div className="bg-white rounded-2xl border border-slate-200/70 p-10 text-center space-y-4">
            <AlertCircle className="w-10 h-10 text-red-500 mx-auto" />
            <div className="space-y-1">
              <h2 className="text-base font-bold text-petblue">
                Error al cargar la tienda
              </h2>
              <p className="text-sm text-slate-500">{fetchError}</p>
            </div>
            <button
              type="button"
              onClick={fetchProducts}
              className="min-h-[44px] inline-flex items-center justify-center gap-2 bg-petblue hover:bg-[#0b1f33] text-white text-sm font-bold px-5 rounded-xl transition-colors cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Reintentar</span>
            </button>
          </div>
        ) : products.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200/70 p-12 text-center space-y-2">
            <ShoppingBag className="w-10 h-10 text-slate-300 mx-auto" />
            <h2 className="text-base font-bold text-petblue">
              Catálogo en actualización
            </h2>
            <p className="text-sm text-slate-500">
              Muy pronto vas a encontrar nuestros productos disponibles acá.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {products.map((product) => (
              <article
                key={product.id}
                className="bg-white rounded-2xl overflow-hidden border border-slate-200/70 hover:border-petgreen/60 transition-colors flex flex-col"
              >
                <div className="aspect-[4/3] bg-petlight relative overflow-hidden flex items-center justify-center border-b border-slate-200/70">
                  {product.image_url ? (
                    <img
                      src={product.image_url}
                      alt={product.name}
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <ImageIcon className="w-12 h-12 text-slate-300" />
                  )}
                </div>

                <div className="p-6 flex flex-col flex-1 gap-4">
                  <div className="space-y-1.5">
                    <h2 className="text-lg font-bold text-petblue line-clamp-2 leading-snug">
                      {product.name}
                    </h2>
                    {product.description && (
                      <p className="text-sm text-slate-500 line-clamp-3 leading-relaxed">
                        {product.description}
                      </p>
                    )}
                  </div>

                  <div className="mt-auto pt-4 border-t border-slate-200/70 flex items-end justify-between gap-3">
                    <div>
                      <span className="block text-[11px] uppercase font-bold text-slate-500 tracking-wider">
                        Precio Final
                      </span>
                      <div className="text-2xl font-black text-petblue tracking-tight">
                        ${Number(product.price).toLocaleString("es-AR")}{" "}
                        <span className="text-xs font-semibold text-slate-500">
                          ARS
                        </span>
                      </div>
                      <span className="block text-[11px] font-semibold text-petgreen mt-0.5">
                        + 3 meses GRATIS
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleOpenModal(product)}
                      className="min-h-[44px] bg-petgreen hover:bg-emerald-600 text-white px-5 rounded-xl text-sm font-bold transition-colors active:scale-[0.98] cursor-pointer shrink-0"
                    >
                      Comprar
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      {/* Modal de Checkout */}
      {selectedProduct && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="checkout-modal-title"
          onClick={handleCloseModal}
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-petblue/60"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white w-full max-w-md rounded-2xl border border-slate-200/70 overflow-hidden flex flex-col max-h-[90vh]"
          >
            <div className="flex justify-between items-center px-5 py-4 border-b border-slate-200/70">
              <h2
                id="checkout-modal-title"
                className="font-bold text-base text-petblue"
              >
                Confirmar Pedido
              </h2>
              <button
                type="button"
                aria-label="Cerrar resumen de compra"
                onClick={handleCloseModal}
                className="min-w-[44px] min-h-[44px] flex items-center justify-center text-slate-500 hover:text-petblue rounded-xl hover:bg-petlight transition-colors cursor-pointer -mr-2"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 sm:p-6 overflow-y-auto space-y-5">
              {/* Producto Seleccionado */}
              <div className="flex items-center gap-4 bg-petlight p-3.5 rounded-xl border border-slate-200/70">
                <div className="w-16 h-16 bg-white rounded-xl border border-slate-200/70 overflow-hidden shrink-0 flex items-center justify-center">
                  {selectedProduct.image_url ? (
                    <img
                      src={selectedProduct.image_url}
                      alt={selectedProduct.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <ImageIcon className="w-6 h-6 text-slate-300" />
                  )}
                </div>
                <div className="min-w-0">
                  <h3 className="font-bold text-sm text-petblue line-clamp-2 leading-snug">
                    {selectedProduct.name}
                  </h3>
                  <p className="font-black text-base text-petgreen mt-0.5">
                    ${Number(selectedProduct.price).toLocaleString("es-AR")}{" "}
                    <span className="text-xs font-semibold text-slate-500">
                      ARS
                    </span>
                  </p>
                </div>
              </div>

              {/* Condición Comercial Vigente */}
              <div className="bg-emerald-50/70 border border-emerald-200/70 p-3.5 rounded-xl">
                <p className="text-xs sm:text-sm text-petblue leading-relaxed">
                  <strong className="font-bold">
                    Incluye 3 meses GRATIS de suscripción.
                  </strong>{" "}
                  A partir del mes 4, el mantenimiento del perfil digital y
                  alertas es de $4.000 ARS/mes.
                </p>
              </div>

              {formError && (
                <div className="bg-red-50 border border-red-200 text-red-700 text-xs font-semibold p-3 rounded-xl">
                  {formError}
                </div>
              )}

              <form onSubmit={handleWhatsAppCheckout} className="space-y-4">
                <div>
                  <label
                    htmlFor="checkout-name"
                    className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5"
                  >
                    Nombre y Apellido
                  </label>
                  <input
                    id="checkout-name"
                    type="text"
                    required
                    maxLength={80}
                    placeholder="Quien recibe el pedido"
                    value={checkoutName}
                    onChange={(e) => setCheckoutName(e.target.value)}
                    className="w-full px-4 min-h-[44px] text-base sm:text-sm bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-petgreen focus:border-petgreen outline-none text-petblue font-medium placeholder-slate-400"
                  />
                </div>

                <div>
                  <label
                    htmlFor="checkout-city"
                    className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5"
                  >
                    Localidad (Misiones)
                  </label>
                  <select
                    id="checkout-city"
                    required
                    value={checkoutCity}
                    onChange={(e) => setCheckoutCity(e.target.value)}
                    className="w-full px-4 min-h-[44px] text-base sm:text-sm bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-petgreen focus:border-petgreen outline-none text-petblue font-medium"
                  >
                    {MISIONES_CITIES.map((city) => (
                      <option key={city} value={city}>
                        {city === "Otra"
                          ? "Otra (aclarar en dirección)"
                          : city}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="checkout-address"
                    className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5"
                  >
                    Dirección de Entrega
                  </label>
                  <div className="relative">
                    <span className="absolute top-3 left-3.5 text-slate-400 pointer-events-none">
                      <MapPin className="w-4 h-4" />
                    </span>
                    <textarea
                      id="checkout-address"
                      required
                      rows={2}
                      maxLength={180}
                      placeholder="Calle, altura, barrio o referencias..."
                      value={checkoutAddress}
                      onChange={(e) => setCheckoutAddress(e.target.value)}
                      className="w-full pl-10 pr-4 py-2.5 text-base sm:text-sm bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-petgreen focus:border-petgreen outline-none resize-none text-petblue font-medium placeholder-slate-400"
                    />
                  </div>
                </div>

                <div className="pt-1 space-y-3">
                  <p className="text-xs text-slate-500 flex items-start gap-2">
                    <Truck className="w-4 h-4 text-petgreen shrink-0 mt-0.5" />
                    <span>
                      Al continuar, te derivamos a nuestro WhatsApp oficial para
                      coordinar pago y envío.
                    </span>
                  </p>

                  <button
                    type="submit"
                    className="w-full min-h-[48px] flex items-center justify-center gap-2 bg-petgreen hover:bg-emerald-600 text-white font-bold px-6 rounded-xl transition-colors active:scale-[0.98] text-sm cursor-pointer"
                  >
                    <MessageCircle className="w-5 h-5" />
                    <span>Continuar por WhatsApp</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}