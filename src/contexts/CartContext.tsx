
import React, { createContext, useContext, useState, ReactNode } from "react";

export interface CartItem {
  id: string;
  type: 'class' | 'event';
  name: string;
  price: number;
  schedule?: string;
  gym_id?: string; // Added to store gym_id for each item
  studentId?: string; // Added to store the selected child for each item
}

interface CartContextType {
  items: CartItem[];
  addItem: (item: CartItem) => void;
  removeItem: (id: string, type: 'class' | 'event') => void;
  updateStudentForItem: (id: string, studentId: string) => void; // Added to update studentId
  clearCart: () => void;
  itemCount: number;
  totalAmount: number;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export const CartProvider = ({ children }: { children: ReactNode }) => {
  const [items, setItems] = useState<CartItem[]>([]);

  const addItem = (item: CartItem) => {
    console.log("Adding item to cart:", item);
    // Check if item already exists to prevent duplicates
    if (!items.some(i => i.id === item.id && i.type === item.type)) {
      setItems(prev => {
        const newItems = [...prev, item];
        console.log("Cart after adding item:", newItems);
        return newItems;
      });
    }
  };

  const removeItem = (id: string, type: 'class' | 'event') => {
    console.log("Removing item from cart:", { id, type });
    setItems(prev => {
      const newItems = prev.filter(item => !(item.id === id && item.type === type));
      console.log("Cart after removing item:", newItems);
      return newItems;
    });
  };

  const updateStudentForItem = (id: string, studentId: string) => {
    console.log("CartContext: updateStudentForItem called with:", { id, studentId });
    
    setItems(prevItems => {
      console.log("CartContext: Current items before update:", prevItems);
      const updatedItems = prevItems.map(item =>
        item.id === id ? { ...item, studentId } : item
      );
      console.log("CartContext: Updated items:", updatedItems);
      return updatedItems;
    });
  };

  const clearCart = () => {
    console.log("Clearing cart");
    setItems([]);
  };

  const itemCount = items.length;
  const totalAmount = items.reduce((sum, item) => sum + item.price, 0);

  return (
    <CartContext.Provider value={{ 
      items, 
      addItem, 
      removeItem, 
      updateStudentForItem,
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
