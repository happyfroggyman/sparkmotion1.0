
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

// Mock data for available products
const availableProducts = [
  { id: 1, name: "SparkMotion T-Shirt", category: "Apparel", price: 24.99, available: 45 },
  { id: 2, name: "Water Bottle", category: "Accessories", price: 12.99, available: 32 },
  { id: 3, name: "Resistance Bands", category: "Equipment", price: 19.99, available: 18 },
  { id: 4, name: "Yoga Mat", category: "Equipment", price: 29.99, available: 8 },
  { id: 5, name: "Protein Powder", category: "Nutrition", price: 39.99, available: 12 },
  { id: 6, name: "Gym Bag", category: "Accessories", price: 34.99, available: 7 },
  { id: 7, name: "Jump Rope", category: "Equipment", price: 14.99, available: 22 },
  { id: 8, name: "Workout Gloves", category: "Accessories", price: 19.99, available: 4 },
];

// Cart item interface
interface CartItem {
  id: number;
  name: string;
  price: number;
  quantity: number;
}

export function POSSystem() {
  const [searchTerm, setSearchTerm] = useState("");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [showPaymentDialog, setShowPaymentDialog] = useState(false);
  const [customerName, setCustomerName] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"card" | "cash">("card");
  
  const filteredProducts = availableProducts.filter(product => 
    product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    product.category.toLowerCase().includes(searchTerm.toLowerCase())
  );
  
  const addToCart = (product: typeof availableProducts[0]) => {
    setCart(currentCart => {
      const itemInCart = currentCart.find(item => item.id === product.id);
      
      if (itemInCart) {
        // Item already in cart, increase quantity
        return currentCart.map(item => 
          item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item
        );
      } else {
        // Item not in cart, add it
        return [...currentCart, { id: product.id, name: product.name, price: product.price, quantity: 1 }];
      }
    });
    
    toast.success(`Added ${product.name} to cart`);
  };
  
  const increaseQuantity = (id: number) => {
    setCart(currentCart => 
      currentCart.map(item => 
        item.id === id ? { ...item, quantity: item.quantity + 1 } : item
      )
    );
  };
  
  const decreaseQuantity = (id: number) => {
    setCart(currentCart => 
      currentCart.map(item => 
        item.id === id && item.quantity > 1 ? { ...item, quantity: item.quantity - 1 } : item
      ).filter(item => item.quantity > 0)
    );
  };
  
  const removeFromCart = (id: number) => {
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

  const handleCheckout = () => {
    // Process payment
    toast.success(`Payment successful! Total: $${calculateTotal().toFixed(2)}`);
    
    // Generate receipt number
    const receiptNumber = Math.floor(100000 + Math.random() * 900000);
    
    // Print receipt (in a real app, this would trigger a receipt printer or generate a PDF)
    toast.success(`Receipt #${receiptNumber} generated`);
    
    // Clear cart and close payment dialog
    setCart([]);
    setShowPaymentDialog(false);
    setCustomerName("");
  };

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
                    <TableHead>Category</TableHead>
                    <TableHead>Price</TableHead>
                    <TableHead>Stock</TableHead>
                    <TableHead>Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredProducts.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center h-24 text-muted-foreground">
                        No products found
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredProducts.map((product) => (
                      <TableRow key={product.id}>
                        <TableCell className="font-medium">{product.name}</TableCell>
                        <TableCell>{product.category}</TableCell>
                        <TableCell>${product.price.toFixed(2)}</TableCell>
                        <TableCell>
                          {product.available <= 0 ? (
                            <Badge variant="destructive">Out of Stock</Badge>
                          ) : product.available <= 5 ? (
                            <Badge variant="outline" className="border-yellow-500 text-yellow-500">Low Stock</Badge>
                          ) : (
                            <Badge variant="outline" className="border-green-500 text-green-500">In Stock</Badge>
                          )}
                        </TableCell>
                        <TableCell>
                          <Button 
                            variant="default" 
                            size="sm" 
                            className="w-full"
                            disabled={product.available <= 0}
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
              {cart.length === 0 ? "Cart is empty" : `${cart.reduce((total, item) => total + item.quantity, 0)} items in cart`}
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
                      <p className="text-sm text-muted-foreground">${item.price.toFixed(2)} each</p>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Button 
                        variant="outline" 
                        size="icon"
                        className="h-6 w-6" 
                        onClick={() => decreaseQuantity(item.id)}
                      >
                        <Minus className="h-3 w-3" />
                      </Button>
                      <span className="w-8 text-center">{item.quantity}</span>
                      <Button 
                        variant="outline" 
                        size="icon" 
                        className="h-6 w-6"
                        onClick={() => increaseQuantity(item.id)}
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
                            placeholder="Customer name"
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
                    <Button variant="outline" onClick={() => setShowPaymentDialog(false)}>
                      Cancel
                    </Button>
                    <Button onClick={handleCheckout}>
                      Complete Purchase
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
