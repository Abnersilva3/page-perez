"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { SHEET_REFRESH_SECONDS } from "@/config/tienda";
import type { Product } from "@/lib/product-types";
import { formatPrice } from "@/lib/money";
import { useCart } from "./cart/CartContext";

function productFotos(product: Product) {
  if (product.fotos?.length) return product.fotos;
  return [product.foto || "/img/hero-perez.jpg"];
}

function stockLabel(stock: number) {
  if (stock < 1) return "Agotado";
  if (stock <= 3) return "Últimas unidades";
  return "En stock";
}

function sameCategory(value: string, category: string) {
  return value.trim().toLowerCase() === category.trim().toLowerCase();
}

function productHasCategory(product: Product, category: string) {
  return (product.categorias ?? []).some((item) => sameCategory(item, category));
}

const AUDIENCE_ORDER = ["Hombres", "Mujeres", "Kids", "Accesorios"];
const TYPE_ORDER = [
  "Camisetas",
  "Suéteres",
  "Suéter",
  "Sueter",
  "Jeans",
  "Bermudas",
  "Tenis",
  "Sandalias",
  "Chanclas",
  "Gorras",
];

function isAudienceName(value: string) {
  return AUDIENCE_ORDER.some((item) => sameCategory(item, value));
}

function catalogHref(audience: string, tipo: string) {
  const params = new URLSearchParams();
  if (audience) params.set("cat", audience);
  if (tipo) params.set("tipo", tipo);
  const query = params.toString();
  return query ? `/catalogo?${query}` : "/catalogo";
}

function sortTypes(types: string[]) {
  const otras = types.filter((item) => sameCategory(item, "Otras marcas"));
  const rest = types.filter((item) => !sameCategory(item, "Otras marcas"));
  rest.sort((a, b) => {
    const ia = TYPE_ORDER.findIndex((item) => sameCategory(item, a));
    const ib = TYPE_ORDER.findIndex((item) => sameCategory(item, b));
    if (ia !== -1 && ib !== -1) return ia - ib;
    if (ia !== -1) return -1;
    if (ib !== -1) return 1;
    return a.localeCompare(b, "es");
  });
  return [...rest, ...otras];
}

function FilterMenu({
  label,
  value,
  options,
  open,
  onToggle,
  hrefFor,
}: {
  label: string;
  value: string;
  options: string[];
  open: boolean;
  onToggle: () => void;
  hrefFor: (item: string) => string;
}) {
  const active = Boolean(value);

  return (
    <div className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="listbox"
        onClick={onToggle}
        className={`inline-flex h-9 items-center gap-3 border px-4 text-[10px] uppercase tracking-[0.2em] transition-colors ${
          active
            ? "border-perez-negro bg-perez-negro text-white dark:border-perez-marfil dark:bg-perez-marfil dark:text-perez-negro"
            : "border-perez-negro/20 text-perez-negro hover:border-perez-negro dark:border-white/25 dark:text-perez-marfil dark:hover:border-perez-marfil"
        }`}
      >
        <span className={active ? "opacity-70" : "text-perez-oliva dark:text-perez-champagne"}>
          {label}
        </span>
        <span>{value || "Todas"}</span>
        <span
          className={`text-[9px] leading-none transition-transform ${open ? "rotate-180" : ""}`}
          aria-hidden
        >
          ▾
        </span>
      </button>
      {open ? (
        <div
          role="listbox"
          className="absolute left-0 z-[60] mt-2 min-w-full overflow-hidden border border-perez-negro/15 bg-white py-1 shadow-xl dark:border-white/15 dark:bg-perez-noche sm:min-w-[200px]"
        >
          {["", ...options].map((item) => {
            const selected = item ? sameCategory(value, item) : !value;
            return (
              <Link
                key={item || "todas"}
                href={hrefFor(item)}
                scroll={false}
                role="option"
                aria-selected={selected}
                className={`flex items-center justify-between gap-6 px-4 py-2.5 text-[10px] uppercase tracking-[0.2em] ${
                  selected
                    ? "bg-black/[0.04] text-perez-negro dark:bg-white/10 dark:text-perez-marfil"
                    : "text-perez-oliva hover:bg-black/[0.03] dark:text-perez-champagne dark:hover:bg-white/5"
                }`}
              >
                <span>{item || "Todas"}</span>
                {selected ? <span aria-hidden>✓</span> : null}
              </Link>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

function CategoryFilter({
  audience,
  tipo,
  types,
  count,
}: {
  audience: string;
  tipo: string;
  types: string[];
  count: number;
}) {
  const [open, setOpen] = useState<"" | "audience" | "tipo">("");
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: MouseEvent) => {
      if (!box.current?.contains(event.target as Node)) setOpen("");
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen("");
    };
    document.addEventListener("mousedown", onPointer);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  useEffect(() => {
    setOpen("");
  }, [audience, tipo]);

  return (
    <div className="mb-7 flex flex-wrap items-center gap-3">
      <div ref={box} className="flex flex-wrap items-center gap-3">
        <FilterMenu
          label="Colección"
          value={audience}
          options={AUDIENCE_ORDER}
          open={open === "audience"}
          onToggle={() => setOpen((value) => (value === "audience" ? "" : "audience"))}
          hrefFor={(item) => catalogHref(item, tipo)}
        />
        <FilterMenu
          label="Prenda"
          value={tipo}
          options={types}
          open={open === "tipo"}
          onToggle={() => setOpen((value) => (value === "tipo" ? "" : "tipo"))}
          hrefFor={(item) => catalogHref(audience, item)}
        />
      </div>
      <p className="ml-auto text-[10px] uppercase tracking-[0.18em] text-perez-oliva dark:text-perez-champagne">
        {count} {count === 1 ? "prenda" : "prendas"}
      </p>
    </div>
  );
}

function SizePicker({
  tallas,
  value,
  onChange,
}: {
  tallas: string[];
  value: string;
  onChange: (talla: string) => void;
}) {
  if (!tallas.length) return null;

  return (
    <div>
      <p className="mb-2 text-[10px] uppercase tracking-[0.22em] text-perez-oliva">
        Talla
      </p>
      <div className="flex flex-wrap gap-2">
        {tallas.map((talla) => {
          const active = value === talla;
          return (
            <button
              key={talla}
              type="button"
              onClick={() => onChange(talla)}
              className={`min-w-10 border px-3 py-1.5 text-[11px] uppercase tracking-[0.16em] ${
                active
                  ? "border-perez-negro bg-perez-negro text-white dark:border-perez-marfil dark:bg-perez-marfil dark:text-perez-negro"
                  : "border-perez-negro/20 text-perez-negro hover:border-perez-negro dark:border-white/25 dark:text-perez-marfil"
              }`}
            >
              {talla}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function ProductModal({
  product,
  onClose,
}: {
  product: Product;
  onClose: () => void;
}) {
  const { add } = useCart();
  const photos = productFotos(product);
  const tallas = product.tallas ?? [];
  const [index, setIndex] = useState(0);
  const [talla, setTalla] = useState(tallas.length === 1 ? tallas[0] : "");
  const [needSize, setNeedSize] = useState(false);
  const soldOut = product.stock < 1;

  const prev = () =>
    setIndex((value) => (value - 1 + photos.length) % photos.length);
  const next = () => setIndex((value) => (value + 1) % photos.length);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
      if (event.key === "ArrowLeft") {
        setIndex((value) => (value - 1 + photos.length) % photos.length);
      }
      if (event.key === "ArrowRight") {
        setIndex((value) => (value + 1) % photos.length);
      }
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose, photos.length]);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6">
      <button
        aria-label="Cerrar"
        className="absolute inset-0 bg-black/50"
        onClick={onClose}
      />
      <div className="relative z-10 flex max-h-[94vh] w-full max-w-4xl flex-col overflow-hidden bg-perez-arena text-perez-negro dark:bg-perez-negro dark:text-perez-marfil sm:max-h-[88vh] lg:grid lg:grid-cols-[1.1fr_0.9fr]">
        <div className="relative flex h-[38vh] shrink-0 items-center justify-center bg-black/[0.04] dark:bg-black sm:h-[44vh] lg:h-auto lg:min-h-[520px]">
          <img
            src={photos[index]}
            alt={product.nombre}
            referrerPolicy="no-referrer"
            className="max-h-full w-full object-contain"
          />
          {photos.length > 1 ? (
            <>
              <button
                type="button"
                aria-label="Foto anterior"
                onClick={prev}
                className="absolute left-3 top-1/2 -translate-y-1/2 px-3 py-2 text-xl leading-none text-perez-negro hover:text-perez-oliva dark:text-perez-marfil"
              >
                ‹
              </button>
              <button
                type="button"
                aria-label="Foto siguiente"
                onClick={next}
                className="absolute right-3 top-1/2 -translate-y-1/2 px-3 py-2 text-xl leading-none text-perez-negro hover:text-perez-oliva dark:text-perez-marfil"
              >
                ›
              </button>
              <div className="absolute bottom-3 left-0 right-0 flex justify-center gap-2">
                {photos.map((foto, photoIndex) => (
                  <button
                    key={`${foto}-${photoIndex}`}
                    type="button"
                    aria-label={`Ver foto ${photoIndex + 1}`}
                    onClick={() => setIndex(photoIndex)}
                    className={`h-10 w-8 overflow-hidden rounded-md border ${
                      photoIndex === index
                        ? "border-perez-negro dark:border-white"
                        : "border-transparent opacity-60 hover:opacity-100"
                    }`}
                  >
                    <img
                      src={foto}
                      alt=""
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            </>
          ) : null}
        </div>

        <div className="flex min-h-0 flex-1 flex-col">
          <div className="min-h-0 flex-1 overflow-y-auto p-5 sm:p-8">
            <div className="flex items-start justify-between gap-4">
              <div className="flex flex-wrap gap-x-3 gap-y-1">
                {(product.categorias ?? []).map((category) => (
                  <p
                    key={category}
                    className="text-[10px] uppercase tracking-[0.22em] text-perez-oliva dark:text-perez-champagne"
                  >
                    {category}
                  </p>
                ))}
              </div>
              <button
                type="button"
                onClick={onClose}
                className="shrink-0 text-[11px] uppercase tracking-[0.18em] text-perez-oliva hover:text-perez-negro dark:text-perez-champagne"
              >
                Cerrar
              </button>
            </div>
            <h2 className="mt-4 text-2xl font-medium tracking-tight sm:text-3xl">
              {product.nombre}
            </h2>
            {product.descripcion ? (
              <p className="mt-3 text-sm leading-relaxed text-perez-oliva dark:text-perez-champagne">
                {product.descripcion}
              </p>
            ) : null}
            <div className="mt-6">
              <SizePicker
                tallas={tallas}
                value={talla}
                onChange={(size) => {
                  setTalla(size);
                  setNeedSize(false);
                }}
              />
            </div>
          </div>

          <div className="shrink-0 border-t border-perez-negro/10 p-5 dark:border-white/10 sm:p-8">
            <div className="flex items-end justify-between gap-4">
              <p className="text-2xl font-medium">{formatPrice(product.precio)}</p>
              <p className="text-[11px] uppercase tracking-[0.16em] text-perez-oliva dark:text-perez-champagne">
                {stockLabel(product.stock)}
              </p>
            </div>
            {needSize ? (
              <p className="mt-2 text-sm text-perez-oliva">Elige una talla</p>
            ) : null}
            <button
              disabled={soldOut}
              onClick={() => {
                if (tallas.length && !talla) {
                  setNeedSize(true);
                  return;
                }
                add(product, talla);
                onClose();
              }}
              className="mt-5 inline-flex h-11 w-full items-center justify-center bg-perez-negro px-5 text-[10px] uppercase tracking-[0.2em] text-white transition-colors hover:bg-perez-oliva disabled:cursor-not-allowed disabled:bg-perez-oliva/40 dark:bg-perez-marfil dark:text-perez-negro"
            >
              {soldOut ? "Agotado" : "Agregar al carrito"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function ShopSkeleton() {
  return (
    <div className="grid grid-cols-2 gap-5 sm:gap-7 lg:grid-cols-3">
      {[0, 1, 2, 3].map((item) => (
        <div key={item}>
          <div className="aspect-[3/4] animate-pulse bg-black/[0.04] dark:bg-white/5" />
          <div className="mt-3 h-3 w-24 animate-pulse bg-black/[0.06] dark:bg-white/10" />
          <div className="mt-2 h-3 w-16 animate-pulse bg-black/[0.06] dark:bg-white/10" />
        </div>
      ))}
    </div>
  );
}

export function Shop({
  initialCategory,
  initialTipo,
}: {
  initialCategory?: string;
  initialTipo?: string;
}) {
  const searchParams = useSearchParams();
  const [products, setProducts] = useState<Product[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState<Product | null>(null);
  const catParam =
    searchParams.get("cat")?.trim() || initialCategory?.trim() || "";
  const tipoParam =
    searchParams.get("tipo")?.trim() || initialTipo?.trim() || "";
  const audience = isAudienceName(catParam) ? catParam : "";
  const tipo = tipoParam || (catParam && !isAudienceName(catParam) ? catParam : "");

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const response = await fetch("/api/productos", { cache: "no-store" });
        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.error || "No se pudo cargar el catálogo");
        }
        if (!cancelled) {
          if (Array.isArray(data)) {
            setProducts(data);
            setError("");
          }
          setLoading(false);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Error al cargar productos");
          setLoading(false);
        }
      }
    };

    load();
    const timer = window.setInterval(load, SHEET_REFRESH_SECONDS * 1000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, []);

  const types = useMemo(() => {
    const pool = audience
      ? products.filter((product) => productHasCategory(product, audience))
      : products;
    const seen = new Set<string>();
    for (const product of pool) {
      for (const category of product.categorias ?? []) {
        if (!isAudienceName(category) && !sameCategory(category, "Otras marcas")) {
          seen.add(category);
        }
      }
    }
    if (tipo && !isAudienceName(tipo)) seen.add(tipo);
    return sortTypes(Array.from(seen));
  }, [products, audience, tipo]);

  const visible = useMemo(() => {
    return products.filter((product) => {
      if (audience && !productHasCategory(product, audience)) return false;
      if (tipo && !productHasCategory(product, tipo)) return false;
      return true;
    });
  }, [products, audience, tipo]);

  if (loading) {
    return <ShopSkeleton />;
  }

  if (error) {
    return <p className="text-perez-oliva">{error}</p>;
  }

  if (!products.length) {
    return (
      <p className="text-sm text-perez-oliva dark:text-perez-champagne">
        Aún no hay prendas en el catálogo.
      </p>
    );
  }

  return (
    <div>
      <CategoryFilter
        audience={audience}
        tipo={tipo}
        types={types}
        count={visible.length}
      />

      {visible.length ? (
        <div className="grid grid-cols-2 gap-5 sm:gap-7 lg:grid-cols-3">
          {visible.map((product, index) => {
            const soldOut = product.stock < 1;
            const cover = productFotos(product)[0];
            return (
              <article key={`${product.id}-${index}`}>
                <button
                  type="button"
                  onClick={() => setOpen(product)}
                  className="group block w-full text-left"
                >
                  <div className="aspect-[3/4] overflow-hidden rounded-2xl bg-black/[0.04] dark:bg-perez-noche">
                    <img
                      key={cover}
                      src={cover}
                      alt={product.nombre}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  </div>
                  <p className="mt-3 text-[10px] uppercase tracking-[0.18em] text-perez-negro dark:text-perez-marfil">
                    {product.nombre}
                  </p>
                  <p className="mt-1 text-[13px] text-perez-oliva dark:text-perez-champagne">
                    {soldOut ? "Agotado" : formatPrice(product.precio)}
                  </p>
                </button>
              </article>
            );
          })}
        </div>
      ) : (
        <p className="text-sm text-perez-oliva dark:text-perez-champagne">
          Aún no hay prendas
          {audience || tipo
            ? ` en ${[audience, tipo].filter(Boolean).join(" · ")}`
            : " en esas categorías"}
          .
        </p>
      )}

      {open ? <ProductModal product={open} onClose={() => setOpen(null)} /> : null}
    </div>
  );
}
