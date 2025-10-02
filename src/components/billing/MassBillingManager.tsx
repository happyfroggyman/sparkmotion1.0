import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DollarSign, History, Repeat } from "lucide-react";
import { OneTimeMassCharge } from "./OneTimeMassCharge";
import { BatchHistoryTable } from "./BatchHistoryTable";

export const MassBillingManager = () => {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold tracking-tight">Mass Billing</h2>
        <p className="text-muted-foreground">
          Charge multiple students at once or set up recurring charges
        </p>
      </div>

      <Tabs defaultValue="one-time" className="space-y-4">
        <TabsList>
          <TabsTrigger value="one-time" className="gap-2">
            <DollarSign className="h-4 w-4" />
            One-Time Mass Charge
          </TabsTrigger>
          <TabsTrigger value="recurring" className="gap-2" disabled>
            <Repeat className="h-4 w-4" />
            Recurring Charges
          </TabsTrigger>
          <TabsTrigger value="history" className="gap-2">
            <History className="h-4 w-4" />
            Batch History
          </TabsTrigger>
        </TabsList>

        <TabsContent value="one-time" className="space-y-4">
          <OneTimeMassCharge />
        </TabsContent>

        <TabsContent value="recurring" className="space-y-4">
          <div className="text-center py-12 text-muted-foreground">
            Recurring charges coming soon
          </div>
        </TabsContent>

        <TabsContent value="history" className="space-y-4">
          <BatchHistoryTable />
        </TabsContent>
      </Tabs>
    </div>
  );
};
