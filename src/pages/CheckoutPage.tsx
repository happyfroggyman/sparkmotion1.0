
import React from 'react';
import { CartProvider } from '@/contexts/CartContext';
import CheckoutPageComponent from '@/components/parent-portal/CheckoutPage';

const CheckoutPage = () => {
  return (
    <CartProvider>
      <CheckoutPageComponent />
    </CartProvider>
  );
};

export default CheckoutPage;
