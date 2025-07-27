import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
  CardDescription
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  Search, 
  Plus, 
  Minus, 
  Trash2, 
  ShoppingCart,
  CreditCard,
  DollarSign,
  Receipt,
  Package,
  User
} from "lucide-react";
import { toast } from "sonner";
import { 
  Dialog, 
  DialogTrigger, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogDescription,
  DialogFooter
} from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

// Product interface
interface Product {
  id: string;
  name: string;
  category_id: string | null;
  price: number;
  quantity: number;
  threshold: number;
  gym_id: string | null;
}

// Cart item interface
interface CartItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
  availableStock: number;
}

export function POSSystem() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState("");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [showPaymentDialog, setShowPaymentDialog] = useState(false);
  const [customerName, setCustomerName] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"card" | "cash">("card");
  const [isProcessing, setIsProcessing] = useState(false);
  
  const gymId = user?.user_metadata?.gym_id;

  // Fetch products from Supabase
  const { data: products = [], isLoading: loadingProducts, error: productsError } = useQuery<Product[]>({
    queryKey: ['inventory-items', gymId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('inventory_items')
        .select('*')
        .order('name');
      
      if (error) throw error;
      return data || [];
    },
    enabled: !!user,
  });

  // Update stock mutation
  const updateStockMutation = useMutation({
    mutationFn: async ({ id, newQuantity }: { id: string; newQuantity: number }) => {
      const { error } = await supabase
        .from('inventory_items')
        .update({ quantity: newQuantity })
        .eq('id', id);
      
      if (error) throw error;
    },
    onError: (error) => {
      toast.error(`Failed to update stock: ${error.message}`);
    },
  });

  // Create order mutation
  const createOrderMutation = useMutation({
    mutationFn: async () => {
      if (!user?.id || !gymId) throw new Error("User not authenticated");
      
      const subtotal = calculateSubtotal();
      const taxAmount = calculateTax();
      const total = calculateTotal();
      
      const orderItems = cart.map(item => ({
        id: item.id,
        name: item.name,
        price: item.price,
        quantity: item.quantity
      }));

      // Create the order
      const { data: order, error: orderError } = await supabase
        .from('orders')
        .insert({
          gym_id: gymId,
          user_id: user.id,
          items: orderItems,
          subtotal: subtotal,
          tax_amount: taxAmount,
          total: total,
          status: 'completed',
          payment_method: paymentMethod,
          customer_name: customerName || null
        })
        .select()
        .single();

      if (orderError) throw orderError;

      // Update stock levels
      const stockUpdates = cart.map(cartItem => {
        const product = products.find(p => p.id === cartItem.id);
        if (!product) throw new Error(`Product ${cartItem.name} not found`);
        
        const newQuantity = product.quantity - cartItem.quantity;
        if (newQuantity < 0) throw new Error(`Insufficient stock for ${cartItem.name}`);
        
        return updateStockMutation.mutateAsync({ id: cartItem.id, newQuantity });
      });

      await Promise.all(stockUpdates);
      
      return order;
    },
    onSuccess: (order) => {
      toast.success(`Order #${order.id.slice(-6)} completed successfully!`);
      setCart([]);
      setShowPaymentDialog(false);
      setCustomerName("");
      queryClient.invalidateQueries({ queryKey: ['inventory-items', gymId] });
    },
    onError: (error) => {
      toast.error(`Failed to process order: ${error.message}`);
    },
  });

  const filteredProducts = products.filter(product => 
    product.name.toLowerCase().includes(searchTerm.toLowerCase())
  );
  
  const addToCart = (product: Product) => {
    setCart(currentCart => {
      const existingItem = currentCart.find(item => item.id === product.id);
      
      if (existingItem) {
        // Check if we can increase quantity
        if (existingItem.quantity >= product.quantity) {
          toast.error(`Cannot add more ${product.name}. Only ${product.quantity} in stock.`);
          return currentCart;
        }
        
        return currentCart.map(item => 
          item.id === product.id 
            ? { ...item, quantity: item.quantity + 1 } 
            : item
        );
      } else {
        if (product.quantity <= 0) {
          toast.error(`${product.name} is out of stock.`);
          return currentCart;
        }
        
        return [...currentCart, { 
          id: product.id, 
          name: product.name, 
          price: product.price, 
          quantity: 1,
          availableStock: product.quantity
        }];
      }
    });
    
    toast.success(`Added ${product.name} to cart`);
  };
  
  const increaseQuantity = (id: string) => {
    setCart(currentCart => 
      currentCart.map(item => {
        if (item.id === id) {
          if (item.quantity >= item.availableStock) {
            toast.error(`Cannot add more ${item.name}. Only ${item.availableStock} in stock.`);
            return item;
          }
          return { ...item, quantity: item.quantity + 1 };
        }
        return item;
      })
    );
  };
  
  const decreaseQuantity = (id: string) => {
    setCart(currentCart => 
      currentCart.map(item => 
        item.id === id && item.quantity > 1 
          ? { ...item, quantity: item.quantity - 1 } 
          : item
      )
    );
  };
  
  const removeFromCart = (id: string) => {
    setCart(currentCart => currentCart.filter(item => item.id !== id));
    toast.success("Item removed from cart");
  };
  
  const clearCart = () => {
    setCart([]);
    toast.success("Cart cleared");
  };
  
  const calculateSubtotal = () => {
    return cart.reduce((total, item) => total + (item.price * item.quantity), 0);
  };
  
  const calculateTax = () => {
    return calculateSubtotal() * 0.08; // 8% tax rate
  };
  
  const calculateTotal = () => {
    return calculateSubtotal() + calculateTax();
  };

  const handleCheckout = async () => {
    if (cart.length === 0) {
      toast.error("Cart is empty");
      return;
    }

    setIsProcessing(true);
    try {
      await createOrderMutation.mutateAsync();
    } finally {
      setIsProcessing(false);
    }
  };

  if (loadingProducts) {
    return (
      <div className="flex items-center justify-center h-48">
        <div className="text-center">
          <Package className="h-12 w-12 mx-auto mb-4 opacity-50" />
          <p>Loading products...</p>
        </div>
      </div>
    );
  }

  if (productsError) {
    return (
      <div className="flex items-center justify-center h-48">
        <div className="text-center text-red-500">
          <p>Error loading products</p>
          <p className="text-sm">{productsError.message}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Product Catalog */}
      <div className="lg:col-span-2">
        <Card className="h-full">
          <CardHeader className="pb-2">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <CardTitle className="text-lg">Products</CardTitle>
              <div className="relative flex-1 sm:flex-initial">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search products..."
                  className="pl-8 w-full sm:w-[250px]"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="rounded-md border overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Product</TableHead>
                    <TableHead>Price</TableHead>
                    <TableHead>Stock</TableHead>
                    <TableHead>Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredProducts.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={4} className="text-center h-24 text-muted-foreground">
                        {searchTerm ? "No products found matching your search" : "No products available"}
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredProducts.map((product) => (
                      <TableRow key={product.id}>
                        <TableCell className="font-medium">{product.name}</TableCell>
                        <TableCell>${product.price.toFixed(2)}</TableCell>
                        <TableCell>
                          {product.quantity <= 0 ? (
                            <Badge variant="destructive">Out of Stock</Badge>
                          ) : product.quantity <= product.threshold ? (
                            <Badge variant="outline" className="border-yellow-500 text-yellow-500">
                              Low Stock ({product.quantity})
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="border-green-500 text-green-500">
                              In Stock ({product.quantity})
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell>
                          <Button 
                            variant="default" 
                            size="sm" 
                            className="w-full"
                            disabled={product.quantity <= 0}
                            onClick={() => addToCart(product)}
                          >
                            <ShoppingCart className="h-4 w-4 mr-1" />
                            Add
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </div>
      
      {/* Shopping Cart */}
      <div className="lg:col-span-1">
        <Card className="h-full flex flex-col">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <ShoppingCart className="h-5 w-5" />
              Shopping Cart
            </CardTitle>
            <CardDescription>
              {cart.length === 0 
                ? "Cart is empty" 
                : `${cart.reduce((total, item) => total + item.quantity, 0)} items in cart`}
            </CardDescription>
          </CardHeader>
          <CardContent className="flex-grow overflow-auto">
            {cart.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-48 text-muted-foreground">
                <Package className="h-12 w-12 mb-4 opacity-20" />
                <p>Your cart is empty</p>
                <p className="text-sm">Add items from the product list</p>
              </div>
            ) : (
              <div className="space-y-4">
                {cart.map((item) => (
                  <div key={item.id} className="flex justify-between items-center p-3 border rounded-md">
                    <div className="flex-grow">
                      <p className="font-medium">{item.name}</p>
                      <p className="text-sm text-muted-foreground">
                        ${item.price.toFixed(2)} each • ${(item.price * item.quantity).toFixed(2)} total
                      </p>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Button 
                        variant="outline" 
                        size="icon"
                        className="h-6 w-6" 
                        onClick={() => decreaseQuantity(item.id)}
                        disabled={item.quantity <= 1}
                      >
                        <Minus className="h-3 w-3" />
                      </Button>
                      <span className="w-8 text-center">{item.quantity}</span>
                      <Button 
                        variant="outline" 
                        size="icon" 
                        className="h-6 w-6"
                        onClick={() => increaseQuantity(item.id)}
                        disabled={item.quantity >= item.availableStock}
                      >
                        <Plus className="h-3 w-3" />
                      </Button>
                      <Button 
                        variant="outline" 
                        size="icon" 
                        className="h-6 w-6 text-red-500"
                        onClick={() => removeFromCart(item.id)}
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
          
          <CardFooter className="flex-col border-t p-4">
            <div className="w-full space-y-2 mb-4">
              <div className="flex justify-between text-sm">
                <span>Subtotal</span>
                <span>${calculateSubtotal().toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span>Tax (8%)</span>
                <span>${calculateTax().toFixed(2)}</span>
              </div>
              <Separator />
              <div className="flex justify-between font-bold">
                <span>Total</span>
                <span>${calculateTotal().toFixed(2)}</span>
              </div>
            </div>
            
            <div className="flex w-full gap-2">
              <Button
                variant="outline"
                className="flex-1"
                onClick={clearCart}
                disabled={cart.length === 0}
              >
                Clear
              </Button>
              
              <Dialog open={showPaymentDialog} onOpenChange={setShowPaymentDialog}>
                <DialogTrigger asChild>
                  <Button
                    variant="default"
                    className="flex-1"
                    disabled={cart.length === 0}
                  >
                    <Receipt className="h-4 w-4 mr-1" />
                    Checkout
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Complete Purchase</DialogTitle>
                    <DialogDescription>
                      Enter customer information and select payment method
                    </DialogDescription>
                  </DialogHeader>
                  
                  <div className="grid gap-4 py-4">
                    <div className="grid grid-cols-4 items-center gap-4">
                      <label htmlFor="customer" className="text-right text-sm">Customer</label>
                      <div className="col-span-3">
                        <div className="relative">
                          <User className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                          <Input
                            id="customer"
                            placeholder="Customer name (optional)"
                            className="pl-8"
                            value={customerName}
                            onChange={(e) => setCustomerName(e.target.value)}
                          />
                        </div>
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-4 items-center gap-4">
                      <label className="text-right text-sm">Payment Method</label>
                      <div className="col-span-3 flex gap-2">
                        <Button
                          type="button"
                          variant={paymentMethod === "card" ? "default" : "outline"}
                          onClick={() => setPaymentMethod("card")}
                          className="flex-1"
                        >
                          <CreditCard className="h-4 w-4 mr-1" />
                          Card
                        </Button>
                        <Button
                          type="button"
                          variant={paymentMethod === "cash" ? "default" : "outline"}
                          onClick={() => setPaymentMethod("cash")}
                          className="flex-1"
                        >
                          <DollarSign className="h-4 w-4 mr-1" />
                          Cash
                        </Button>
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-4 items-center gap-4">
                      <div className="text-right text-sm">Total</div>
                      <div className="col-span-3 font-bold">
                        ${calculateTotal().toFixed(2)}
                      </div>
                    </div>
                  </div>
                  
                  <DialogFooter>
                    <Button 
                      variant="outline" 
                      onClick={() => setShowPaymentDialog(false)}
                      disabled={isProcessing}
                    >
                      Cancel
                    </Button>
                    <Button 
                      onClick={handleCheckout}
                      disabled={isProcessing}
                    >
                      {isProcessing ? "Processing..." : "Complete Purchase"}
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </div>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
}