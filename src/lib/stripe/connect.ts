import "server-only";
import { getStripe } from "./client";

// Gli account collegati sono creati con le Accounts v2 (v2.core.accounts):
// le v1 non sono più disponibili per nuove integrazioni Connect su questo
// account Stripe. Per un account "recipient" la capacità che conta è
// stripe_transfers (riceve i trasferimenti dal conto della piattaforma).
export async function getStripeAccountStatus(accountId: string) {
  const stripe = getStripe();
  const account = await stripe.v2.core.accounts.retrieve(accountId, {
    include: ["configuration.recipient", "requirements"],
  });

  const transfersStatus =
    account.configuration?.recipient?.capabilities?.stripe_balance?.stripe_transfers?.status;
  const hasPendingRequirements = (account.requirements?.entries?.length ?? 0) > 0;

  return {
    detailsSubmitted: !hasPendingRequirements,
    chargesEnabled: transfersStatus === "active",
  };
}
