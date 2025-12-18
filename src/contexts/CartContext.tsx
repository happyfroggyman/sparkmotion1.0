
// ZNE - 08/30/2025
import React, { createContext, useContext, useState, ReactNode } from "react";

export interface CartItem {
  id: string;
  type: 'class' | 'event' | 'registration_fee';
  name: string;
  price: number;
  schedule?: string;
  gym_id?: string; // Added to store gym_id for each item
  studentId?: string; // Added to store the selected child for each item
  class_id?: string; // For registration fees, link to the class
  description?: string; // For registration fees description
  // Payment plan fields
  payment_plan?: string; // e.g., 'monthly', 'bi-monthly', '6-months', 'yearly'
  payment_plan_name?: string; // Display name for the plan
  is_subscription?: boolean; // True for recurring payments (monthly, bi-monthly)
  savings?: number; // Amount saved compared to monthly
}

interface CartContextType {
  items: CartItem[];
  addItem: (item: CartItem) => void;
  removeItem: (id: string, type: 'class' | 'event' | 'registration_fee') => void;
  clearCart: () => void;
  itemCount: number;
  totalAmount: number;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export const CartProvider = ({ children }: { children: ReactNode }) => {
  const [items, setItems] = useState<CartItem[]>([]);

  const addItem = (item: CartItem) => {
    // Check if item already exists to prevent duplicates
    if (!items.some(i => i.id === item.id && i.type === item.type)) {
      setItems([...items, item]);
      console.log("Added item to cart:", item);
    }
  };

  const removeItem = (id: string, type: 'class' | 'event' | 'registration_fee') => {
    setItems(items.filter(item => !(item.id === id && item.type === type)));
    console.log("Removed item from cart:", { id, type });
  };

  const clearCart = () => {
    setItems([]);
    console.log("Cart cleared");
  };

  const itemCount = items.length;
  const totalAmount = items.reduce((sum, item) => sum + item.price, 0);

  return (
    <CartContext.Provider value={{ 
      items, 
      addItem, 
      removeItem, 
      clearCart, 
      itemCount, 
      totalAmount 
    }}>
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (context === undefined) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return context;
};
