
import { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { InventoryTracker } from "@/components/inventory/InventoryTracker";
import { POSSystem } from "@/components/inventory/POSSystem";
import { InventoryTransactionLog } from "@/components/inventory/InventoryTransactionLog";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Package, ShoppingCart, History } from "lucide-react";

const Inventory = () => {
  const [activeTab, setActiveTab] = useState("inventory");

  useEffect(() => {
    document.title = "Inventory - SparkMotion";
  }, []);

  return (
    <DashboardLayout>
      <div className="container py-6 space-y-6">
        <div className="flex flex-col gap-2">
          <h1>Inventory Management</h1>
          <p className="text-muted-foreground">
            Track merchandise inventory and process point-of-sale transactions
          </p>
        </div>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle>Inventory & Sales</CardTitle>
            <CardDescription>
              Manage your merchandise inventory and process sales transactions
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs 
              defaultValue="inventory" 
              value={activeTab}
              onValueChange={setActiveTab}
              className="w-full"
            >
              <TabsList className="grid w-full grid-cols-3 mb-6">
                <TabsTrigger value="inventory" className="flex items-center gap-2">
                  <Package className="h-4 w-4" />
                  <span>Inventory Tracking</span>
                </TabsTrigger>
                <TabsTrigger value="pos" className="flex items-center gap-2">
                  <ShoppingCart className="h-4 w-4" />
                  <span>Point of Sale</span>
                </TabsTrigger>
                <TabsTrigger value="transactions" className="flex items-center gap-2">
                  <History className="h-4 w-4" />
                  <span>Transaction History</span>
                </TabsTrigger>
              </TabsList>
              
              <TabsContent value="inventory" className="w-full">
                <InventoryTracker />
              </TabsContent>
              
              <TabsContent value="pos" className="w-full">
                <POSSystem />
              </TabsContent>
              
              <TabsContent value="transactions" className="w-full">
                <InventoryTransactionLog />
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default Inventory;
