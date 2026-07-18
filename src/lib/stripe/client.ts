import "server-only";
import Stripe from "stripe";

export function isStripeConfigured() {
  return !!process.env.STRIPE_SECRET_KEY;
}

// Lazy: il client viene costruito solo quando serve davvero, così importare
// questo modulo non fa crashare l'app quando STRIPE_SECRET_KEY non è
// configurata (come in questo ambiente di sviluppo).
export function getStripe() {
  if (!process.env.STRIPE_SECRET_KEY) {
    throw new Error("STRIPE_SECRET_KEY non impostata");
  }
  return new Stripe(process.env.STRIPE_SECRET_KEY);
}
