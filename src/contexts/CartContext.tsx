
import React, { createContext, useContext, useState, ReactNode } from "react";

export interface CartItem {
  id: string;
  type: 'class' | 'event';
  name: string;
  price: number;
  schedule?: string;
}

interface CartContextType {
  items: CartItem[];
  addItem: (item: CartItem) => void;
  removeItem: (id: string, type: 'class' | 'event') => void;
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
    }
  };

  const removeItem = (id: string, type: 'class' | 'event') => {
    setItems(items.filter(item => !(item.id === id && item.type === type)));
  };

  const clearCart = () => {
    setItems([]);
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
