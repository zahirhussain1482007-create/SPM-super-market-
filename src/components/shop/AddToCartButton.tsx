"use client";

import React from "react";
import { ShoppingCart, Plus, Minus } from "lucide-react";
import { useCart, type CartItemLocal } from "@/context/CartContext";
import { Button } from "@/components/ui/button";

export function AddToCartButton({
  product,
}: {
  product: Omit<CartItemLocal, "quantity">;
}) {
  const { items, addItem, updateQty } = useCart();
  const existing = items.find((i) => i.productId === product.productId);

  if (existing) {
    return (
      <div className="inline-flex items-center rounded-xl bg-[#16A34A] text-white h-11 px-2 gap-3">
        <button
          type="button"
          onClick={() => updateQty(product.productId, existing.quantity - 1)}
          className="p-1.5 hover:bg-[#15803D] rounded-lg cursor-pointer"
        >
          <Minus className="h-4 w-4" />
        </button>
        <span className="font-bold text-sm px-2">
          {existing.quantity} in Cart
        </span>
        <button
          type="button"
          onClick={() => updateQty(product.productId, existing.quantity + 1)}
          className="p-1.5 hover:bg-[#15803D] rounded-lg cursor-pointer"
        >
          <Plus className="h-4 w-4" />
        </button>
      </div>
    );
  }

  return (
    <Button size="lg" onClick={() => addItem(product)}>
      <ShoppingCart className="h-4 w-4" />
      <span>Add to Cart</span>
    </Button>
  );
}
