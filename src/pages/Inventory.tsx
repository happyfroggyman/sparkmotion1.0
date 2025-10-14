
import { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { InventoryTracker } from "@/components/inventory/InventoryTracker";
import { POSSystem } from "@/components/inventory/POSSystem";
import { InventoryTransactionLog } from "@/components/inventory/InventoryTransactionLog";
import { InventoryCountManager } from "@/components/inventory/InventoryCountManager";
import { CountHistory } from "@/components/inventory/CountHistory";
import { VarianceResolution } from "@/components/inventory/VarianceResolution";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Package, ShoppingCart, History, ClipboardCheck, FileCheck, AlertCircle } from "lucide-react";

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
              <TabsList className="grid w-full grid-cols-6 mb-6">
                <TabsTrigger value="inventory" className="flex items-center gap-2">
                  <Package className="h-4 w-4" />
                  <span>Inventory</span>
                </TabsTrigger>
                <TabsTrigger value="pos" className="flex items-center gap-2">
                  <ShoppingCart className="h-4 w-4" />
                  <span>POS</span>
                </TabsTrigger>
                <TabsTrigger value="count" className="flex items-center gap-2">
                  <ClipboardCheck className="h-4 w-4" />
                  <span>Count</span>
                </TabsTrigger>
                <TabsTrigger value="variances" className="flex items-center gap-2">
                  <AlertCircle className="h-4 w-4" />
                  <span>Variances</span>
                </TabsTrigger>
                <TabsTrigger value="history" className="flex items-center gap-2">
                  <FileCheck className="h-4 w-4" />
                  <span>History</span>
                </TabsTrigger>
                <TabsTrigger value="transactions" className="flex items-center gap-2">
                  <History className="h-4 w-4" />
                  <span>Transactions</span>
                </TabsTrigger>
              </TabsList>
              
              <TabsContent value="inventory" className="w-full">
                <InventoryTracker />
              </TabsContent>
              
              <TabsContent value="pos" className="w-full">
                <POSSystem />
              </TabsContent>
              
              <TabsContent value="count" className="w-full">
                <InventoryCountManager />
              </TabsContent>
              
              <TabsContent value="variances" className="w-full">
                <VarianceResolution />
              </TabsContent>
              
              <TabsContent value="history" className="w-full">
                <CountHistory />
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
