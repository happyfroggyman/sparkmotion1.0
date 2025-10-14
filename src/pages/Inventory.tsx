
import { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { InventoryTracker } from "@/components/inventory/InventoryTracker";
import { POSSystem } from "@/components/inventory/POSSystem";
import { InventoryTransactionLog } from "@/components/inventory/InventoryTransactionLog";
import { InventoryCountManager } from "@/components/inventory/InventoryCountManager";
import { CountHistory } from "@/components/inventory/CountHistory";
import { VarianceResolution } from "@/components/inventory/VarianceResolution";
import { SupplierManager } from "@/components/inventory/SupplierManager";
import { ReorderAlerts } from "@/components/inventory/ReorderAlerts";
import { InventoryValuation } from "@/components/inventory/InventoryValuation";
import { InventoryAdjustment } from "@/components/inventory/InventoryAdjustment";
import { PurchaseOrderManager } from "@/components/inventory/PurchaseOrderManager";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Package, ShoppingCart, History, ClipboardCheck, FileCheck, AlertCircle, Building2, Bell, DollarSign, Settings, FileText } from "lucide-react";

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
              <TabsList className="grid w-full grid-cols-5 lg:grid-cols-11 mb-6">
                <TabsTrigger value="inventory" className="flex items-center gap-2">
                  <Package className="h-4 w-4" />
                  <span className="hidden sm:inline">Inventory</span>
                </TabsTrigger>
                <TabsTrigger value="pos" className="flex items-center gap-2">
                  <ShoppingCart className="h-4 w-4" />
                  <span className="hidden sm:inline">POS</span>
                </TabsTrigger>
                <TabsTrigger value="count" className="flex items-center gap-2">
                  <ClipboardCheck className="h-4 w-4" />
                  <span className="hidden sm:inline">Count</span>
                </TabsTrigger>
                <TabsTrigger value="variances" className="flex items-center gap-2">
                  <AlertCircle className="h-4 w-4" />
                  <span className="hidden sm:inline">Variances</span>
                </TabsTrigger>
                <TabsTrigger value="history" className="flex items-center gap-2">
                  <FileCheck className="h-4 w-4" />
                  <span className="hidden sm:inline">History</span>
                </TabsTrigger>
                <TabsTrigger value="transactions" className="flex items-center gap-2">
                  <History className="h-4 w-4" />
                  <span className="hidden sm:inline">Transactions</span>
                </TabsTrigger>
                <TabsTrigger value="suppliers" className="flex items-center gap-2">
                  <Building2 className="h-4 w-4" />
                  <span className="hidden sm:inline">Suppliers</span>
                </TabsTrigger>
                <TabsTrigger value="reorder" className="flex items-center gap-2">
                  <Bell className="h-4 w-4" />
                  <span className="hidden sm:inline">Reorder</span>
                </TabsTrigger>
                <TabsTrigger value="valuation" className="flex items-center gap-2">
                  <DollarSign className="h-4 w-4" />
                  <span className="hidden sm:inline">Valuation</span>
                </TabsTrigger>
                <TabsTrigger value="adjust" className="flex items-center gap-2">
                  <Settings className="h-4 w-4" />
                  <span className="hidden sm:inline">Adjust</span>
                </TabsTrigger>
                <TabsTrigger value="purchase-orders" className="flex items-center gap-2">
                  <FileText className="h-4 w-4" />
                  <span className="hidden sm:inline">PO</span>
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
              
              <TabsContent value="suppliers" className="w-full">
                <SupplierManager />
              </TabsContent>
              
              <TabsContent value="reorder" className="w-full">
                <ReorderAlerts />
              </TabsContent>
              
              <TabsContent value="valuation" className="w-full">
                <InventoryValuation />
              </TabsContent>
              
              <TabsContent value="adjust" className="w-full">
                <InventoryAdjustment />
              </TabsContent>
              
              <TabsContent value="purchase-orders" className="w-full">
                <PurchaseOrderManager />
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default Inventory;
