
import React, { useState, useEffect } from "react";
import { useCart } from "@/contexts/CartContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ShoppingCart, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

interface Student {
  id: string;
  first_name: string;
  last_name: string;
}

export const CartSummary = () => {
  const { items, removeItem, totalAmount, itemCount, clearCart } = useCart();
  const navigate = useNavigate();
  const { profile } = useAuth();
  const [students, setStudents] = useState<Student[]>([]);

  // Fetch students for displaying names
  useEffect(() => {
    const fetchStudents = async () => {
      if (!profile?.id) return;
      
      try {
        const { data, error } = await supabase
          .from('students')
          .select('id, first_name, last_name')
          .eq('parent_id', profile.id);

        if (error) throw error;
        setStudents(data || []);
      } catch (err) {
        console.error("Error fetching students:", err);
      }
    };

    fetchStudents();
  }, [profile?.id]);

  const getStudentName = (studentId: string) => {
    const student = students.find(s => s.id === studentId);
    return student ? `${student.first_name} ${student.last_name}` : 'Student not found';
  };

  const handleCheckout = () => {
    navigate('/checkout', { state: { cartItems: items } });
  };

  if (itemCount === 0) {
    return (
      <Card className="mt-4">
        <CardHeader>
          <CardTitle className="flex items-center">
            <ShoppingCart className="mr-2 h-5 w-5" />
            Your Cart
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground text-center py-4">Your cart is empty</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="mt-4">
      <CardHeader>
        <div className="flex justify-between items-center">
          <CardTitle className="flex items-center">
            <ShoppingCart className="mr-2 h-5 w-5" />
            Your Cart
          </CardTitle>
          <Badge variant="outline">{itemCount} {itemCount === 1 ? 'item' : 'items'}</Badge>
        </div>
      </CardHeader>
      <CardContent>
        <ul className="space-y-3">
          {items.map((item) => (
            <li key={`${item.type}-${item.id}`} className="flex justify-between items-start p-3 rounded hover:bg-muted/50 border">
              <div className="flex-1">
                <p className="font-medium">{item.name}</p>
                <p className="text-sm text-muted-foreground">{item.type.charAt(0).toUpperCase() + item.type.slice(1)}</p>
                {item.schedule && <p className="text-sm text-muted-foreground">{item.schedule}</p>}
                {item.type === 'class' && item.studentId && (
                  <p className="text-sm text-blue-600 font-medium">
                    For: {getStudentName(item.studentId)}
                  </p>
                )}
                {item.type === 'class' && !item.studentId && (
                  <p className="text-sm text-orange-600">
                    Child not selected
                  </p>
                )}
              </div>
              <div className="flex items-center gap-2 ml-2">
                <span className="font-semibold">${item.price.toFixed(2)}</span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => removeItem(item.id, item.type)}
                  className="h-8 w-8 p-0"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      </CardContent>
      <CardFooter className="flex-col space-y-2">
        <div className="flex justify-between w-full">
          <span className="font-bold">Total:</span>
          <span className="font-bold">${totalAmount.toFixed(2)}</span>
        </div>
        <div className="flex justify-between w-full gap-2">
          <Button variant="outline" size="sm" onClick={clearCart} className="flex-1">
            Clear Cart
          </Button>
          <Button onClick={handleCheckout} className="flex-1">
            Checkout
          </Button>
        </div>
      </CardFooter>
    </Card>
  );
};
