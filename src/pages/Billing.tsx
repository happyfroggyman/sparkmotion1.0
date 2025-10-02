import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { MassBillingManager } from "@/components/billing/MassBillingManager";

const Billing = () => {
  return (
    <DashboardLayout>
      <MassBillingManager />
    </DashboardLayout>
  );
};

export default Billing;
