"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";

export interface CartItemLocal {
  productId: string;
  name: string;
  unit: string;
  sellingPrice: number;
  mrp: number;
  imageUrl: string | null;
  quantity: number;
}

export interface CartToastPayload {
  productId: string;
  name: string;
  imageUrl: string | null;
  quantityAdded: number;
  itemTotalQty: number;
  timestamp: number;
}

interface CartContextValue {
  items: CartItemLocal[];
  deliveryArea: string;
  setDeliveryArea: (area: string) => void;
  addItem: (item: Omit<CartItemLocal, "quantity">, qty?: number) => void;
  updateQty: (productId: string, qty: number) => void;
  clearCart: () => void;
  totalItems: number;
  subtotal: number;
  totalSavings: number;
  lastAdded: CartToastPayload | null;
  dismissToast: () => void;
  badgePulseKey: number;
  wishlist: string[];
  toggleWishlist: (productId: string) => void;
}

const CartContext = createContext<CartContextValue | null>(null);

const STORAGE_KEY = "spm_cart_v1";
const WISHLIST_KEY = "spm_wishlist_v1";

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItemLocal[]>([]);
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [deliveryArea, setDeliveryArea] = useState("Green Park, 560001");
  const [hydrated, setHydrated] = useState(false);
  const [lastAdded, setLastAdded] = useState<CartToastPayload | null>(null);
  const [badgePulseKey, setBadgePulseKey] = useState(0);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const id = queueMicrotask(() => {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          setItems(JSON.parse(raw));
        }
        const rawWish = localStorage.getItem(WISHLIST_KEY);
        if (rawWish) {
          setWishlist(JSON.parse(rawWish));
        }
      } catch {
        // ignore storage errors
      } finally {
        setHydrated(true);
      }
    });
    void id;
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // ignore storage errors
    }
  }, [items, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(WISHLIST_KEY, JSON.stringify(wishlist));
    } catch {
      // ignore storage errors
    }
  }, [wishlist, hydrated]);

  const triggerToast = useCallback((payload: CartToastPayload) => {
    setLastAdded(payload);
    setBadgePulseKey((k) => k + 1);
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = setTimeout(() => {
      setLastAdded(null);
    }, 2800);
  }, []);

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    setLastAdded(null);
  }, []);

  function addItem(item: Omit<CartItemLocal, "quantity">, qty = 1) {
    const addCount = Math.max(1, qty);
    let nextTotal = addCount;
    setItems((prev) => {
      const existing = prev.find((i) => i.productId === item.productId);
      if (existing) {
        nextTotal = existing.quantity + addCount;
        return prev.map((i) =>
          i.productId === item.productId ? { ...i, quantity: nextTotal } : i
        );
      }
      return [...prev, { ...item, quantity: addCount }];
    });
    triggerToast({
      productId: item.productId,
      name: item.name,
      imageUrl: item.imageUrl,
      quantityAdded: addCount,
      itemTotalQty: nextTotal,
      timestamp: Date.now(),
    });
  }

  function updateQty(productId: string, qty: number) {
    setItems((prev) => {
      const existing = prev.find((i) => i.productId === productId);
      if (existing && qty > existing.quantity) {
        triggerToast({
          productId: existing.productId,
          name: existing.name,
          imageUrl: existing.imageUrl,
          quantityAdded: qty - existing.quantity,
          itemTotalQty: qty,
          timestamp: Date.now(),
        });
      } else {
        setBadgePulseKey((k) => k + 1);
      }
      if (qty <= 0) {
        return prev.filter((i) => i.productId !== productId);
      }
      return prev.map((i) =>
        i.productId === productId ? { ...i, quantity: qty } : i
      );
    });
  }

  function clearCart() {
    setItems([]);
    dismissToast();
  }

  function toggleWishlist(productId: string) {
    setWishlist((prev) =>
      prev.includes(productId)
        ? prev.filter((id) => id !== productId)
        : [...prev, productId]
    );
  }

  const totalItems = items.reduce((sum, i) => sum + i.quantity, 0);
  const subtotal = items.reduce(
    (sum, i) => sum + i.sellingPrice * i.quantity,
    0
  );
  const totalSavings = items.reduce(
    (sum, i) =>
      sum + Math.max(0, i.mrp - i.sellingPrice) * i.quantity,
    0
  );

  return (
    <CartContext.Provider
      value={{
        items,
        deliveryArea,
        setDeliveryArea,
        addItem,
        updateQty,
        clearCart,
        totalItems,
        subtotal,
        totalSavings,
        lastAdded,
        dismissToast,
        badgePulseKey,
        wishlist,
        toggleWishlist,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error("useCart must be used within CartProvider");
  }
  return ctx;
}
