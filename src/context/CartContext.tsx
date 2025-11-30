"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { CatalogCardItem } from "@/components/CatalogCard";

export type CartItem = CatalogCardItem & { quantity: number };

type CartMap = Record<string, CartItem>;

interface CartContextValue {
  items: CartItem[];
  count: number;
  total: number;
  isInCart: (article: string) => boolean;
  addItem: (item: CatalogCardItem, quantity?: number) => void;
  removeItem: (article: string) => void;
  setQuantity: (article: string, quantity: number) => void;
  clear: () => void;
}

const STORAGE_KEY = "01lombard:cart:v1";

const CartContext = createContext<CartContextValue | undefined>(undefined);

function normalizePriceValue(value: number | string | null | undefined) {
  if (typeof value === "number") return value;
  if (!value) return 0;
  const numeric = Number(String(value).replace(/[^0-9.,-]/g, "").replace(",", "."));
  return Number.isFinite(numeric) ? numeric : 0;
}

function sanitizeItem(item: CatalogCardItem, quantity = 1): CartItem {
  return {
    id: item.id,
    article: item.article,
    title: item.title,
    price: normalizePriceValue(item.price),
    oldPrice: item.oldPrice === null || item.oldPrice === undefined ? undefined : normalizePriceValue(item.oldPrice),
    image: item.image,
    gallery: item.gallery,
    description: item.description,
    materials: item.materials,
    category: item.category,
    metal: item.metal,
    weight: item.weight,
    purity: item.purity,
    stone: item.stone,
    length: item.length,
    ringSize: item.ringSize,
    extras: item.extras,
    status: item.status,
    quantity: Math.max(1, quantity),
  };
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const isHydratedRef = useRef(false);
  const [cartMap, setCartMap] = useState<CartMap>({});

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored) as CartMap;
        if (parsed && typeof parsed === "object") {
          const normalizedEntries = Object.entries(parsed).map(([key, value]) => [
            key,
            sanitizeItem(value, value.quantity ?? 1),
          ]);
          setCartMap(Object.fromEntries(normalizedEntries));
        }
      }
    } catch (error) {
      console.warn("[cart] Failed to hydrate cart from storage", error);
    } finally {
      isHydratedRef.current = true;
    }
  }, []);

  useEffect(() => {
    if (!isHydratedRef.current || typeof window === "undefined") return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(cartMap));
    } catch (error) {
      console.warn("[cart] Failed to persist cart", error);
    }
  }, [cartMap]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const handler = (event: StorageEvent) => {
      if (event.key !== STORAGE_KEY || !event.newValue) return;
      try {
        const parsed = JSON.parse(event.newValue) as CartMap;
        if (parsed && typeof parsed === "object") {
          const normalizedEntries = Object.entries(parsed).map(([key, value]) => [
            key,
            sanitizeItem(value, value.quantity ?? 1),
          ]);
          setCartMap(Object.fromEntries(normalizedEntries));
        }
      } catch (error) {
        console.warn("[cart] Failed to sync cart from storage event", error);
      }
    };

    window.addEventListener("storage", handler);
    return () => window.removeEventListener("storage", handler);
  }, []);

  const items = useMemo(() => Object.values(cartMap), [cartMap]);
  const count = useMemo(() => items.reduce((acc, item) => acc + item.quantity, 0), [items]);
  const total = useMemo(
    () => items.reduce((acc, item) => acc + normalizePriceValue(item.price) * item.quantity, 0),
    [items],
  );

  const isInCart = useCallback((article: string) => Boolean(article && cartMap[article]), [cartMap]);

  const addItem = useCallback((item: CatalogCardItem, quantity = 1) => {
    if (!item?.article) return;
    setCartMap((prev) => {
      const existing = prev[item.article];
      if (existing) {
        const nextQuantity = existing.quantity + Math.max(1, quantity);
        return { ...prev, [item.article]: { ...existing, quantity: nextQuantity } };
      }
      return { ...prev, [item.article]: sanitizeItem(item, quantity) };
    });
  }, []);

  const removeItem = useCallback((article: string) => {
    if (!article) return;
    setCartMap((prev) => {
      if (!prev[article]) return prev;
      const next = { ...prev };
      delete next[article];
      return next;
    });
  }, []);

  const setQuantity = useCallback((article: string, quantity: number) => {
    if (!article) return;
    setCartMap((prev) => {
      const current = prev[article];
      if (!current) return prev;
      const safeQuantity = Math.max(1, Math.round(quantity) || 1);
      return { ...prev, [article]: { ...current, quantity: safeQuantity } };
    });
  }, []);

  const clear = useCallback(() => {
    setCartMap({});
  }, []);

  const value = useMemo<CartContextValue>(
    () => ({ items, count, total, isInCart, addItem, removeItem, setQuantity, clear }),
    [items, count, total, isInCart, addItem, removeItem, setQuantity, clear],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return context;
}
