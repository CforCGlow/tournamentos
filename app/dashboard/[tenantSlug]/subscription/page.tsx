import { getFees } from "@/lib/subscriptions";
import { PlanCards } from "@/components/plan-cards";

export default async function SubscriptionPage() {
  const fees = await getFees();
  return (
    <>
      <h1 className="font-display text-3xl font-semibold">Workspace subscription</h1>
      <p className="mb-6 mt-2 text-sm text-muted-foreground">Fees are per workspace in Bangladeshi taka. Team entry fees are separate.</p>
      {fees ? <PlanCards fees={fees} /> : <p role="alert">Unable to load subscription fees. Please try again.</p>}
    </>
  );
}
