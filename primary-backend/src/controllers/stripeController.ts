import { Request, Response } from "express";
import { supabaseAdmin } from "../services/supabase";
import Stripe from "stripe";
import dotenv from "dotenv";

dotenv.config();

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: "2025-05-28.basil",
});

export const createCheckoutSession = async (
  req: Request,
  res: Response
): Promise<any> => {
  try {
    const { priceId, planName, charms, userId } = req.body;

    if (!priceId || !planName || !charms) {
      return res.status(400).json({
        error: "Missing required fields: priceId, planName, charms",
      });
    }

    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      payment_method_types: ["card"],
      line_items: [
        {
          price: priceId,
          quantity: 1,
        },
      ],
      success_url: `${process.env.FRONTEND_URL}/boost?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${process.env.FRONTEND_URL}/boost?canceled=true`,
      metadata: {
        planName,
        charms: charms.toString(),
        userId: userId || "anonymous",
      },
    });

    res.json({
      url: session.url,
      sessionId: session.id,
    });
  } catch (error: any) {
    console.error("Error creating checkout session:", error);
    res.status(500).json({
      error: "Failed to create checkout session",
      details: error.message,
    });
  }
};

export const handleStripeWebhook = async (
  req: Request,
  res: Response
): Promise<any> => {
  const sig = req.headers["stripe-signature"] as string;
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET!;

  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(req.body, sig, webhookSecret);
  } catch (err: any) {
    console.error(`Webhook signature verification failed: ${err.message}`);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  console.log("Received webhook event:", event.type);

  // Handle different event types
  switch (event.type) {
    case "checkout.session.completed":
      const session = event.data.object as Stripe.Checkout.Session;
      await handleSuccessfulPayment(session);
      break;

    case "payment_intent.succeeded":
      const paymentIntent = event.data.object as Stripe.PaymentIntent;
      console.log("Payment succeeded:", paymentIntent.id);
      break;

    case "payment_intent.payment_failed":
      const failedPayment = event.data.object as Stripe.PaymentIntent;
      console.log("Payment failed:", failedPayment.id);
      // TODO: Handle failed payment (notify user, etc.)
      break;

    default:
      console.log(`Unhandled event type: ${event.type}`);
  }

  // Always respond with 200 to acknowledge receipt
  res.json({ received: true });
};

// Get session details for success page
export const getSessionDetails = async (
  req: Request,
  res: Response
): Promise<any> => {
  try {
    const { sessionId } = req.params;

    const session = await stripe.checkout.sessions.retrieve(sessionId);

    res.json({
      customer_email: session.customer_details?.email,
      payment_status: session.payment_status,
      metadata: session.metadata,
    });
  } catch (error: any) {
    console.error("Error retrieving session:", error);
    res.status(500).json({
      error: "Failed to retrieve session",
      details: error.message,
    });
  }
};

async function handleSuccessfulPayment(session: Stripe.Checkout.Session) {
  try {
    console.log("🎉 Payment successful!");
    console.log("Session ID:", session.id);
    console.log("Customer Email:", session.customer_details?.email);
    console.log(
      "Amount Paid:",
      (session.amount_subtotal ?? 0) / 100,
      (session.currency ?? "usd").toUpperCase()
    );
    console.log("Payment Status:", session.payment_status);
    console.log("Payment Method:", session.payment_method_types[0]);
    console.log(
      "Customer Country:",
      session.customer_details?.address?.country
    );
    console.log("Customer Name:", session.customer_details?.name);

    const { planName, charms, userId } = session.metadata!;

    console.log(`📊 Plan: ${planName}`);
    console.log(`✨ Charms to add: ${charms}`);
    console.log(`👤 User ID: ${userId}`);

    console.log("Session Data:", session);

    // 1. Create payment record in payments table
    type PaymentRecord = {
      id: number;
      user_id: string;
      stripe_payment_intent_id: string;
      amount_paise: number;
      stripe_customer_di: string;
      currency: string;
      credits_purchased: number;
      payment_method: string;
      status: string;
      description: string;
      completed_at: string;
    };

    const { data: paymentData, error: paymentError } = await supabaseAdmin
      .from("payments")
      .insert({
        user_id: userId,
        stripe_payment_intent_id: session.payment_intent,
        amount_paise: session.amount_total,
        stripe_customer_di:
          session.customer || session.customer_details?.email || "",
        currency: session.currency,
        credits_purchased: parseInt(charms),
        payment_method: session.payment_method_types[0],
        status:
          session.payment_status === "paid"
            ? "completed"
            : session.payment_status,
        description: `${planName} - ${charms} charms purchased`,
        completed_at: new Date(session.created * 1000).toISOString(),
      })
      .select()
      .returns<PaymentRecord[]>();

    if (paymentError) {
      console.error("❌ Error creating payment record:", paymentError);
      throw new Error(
        `Payment record creation failed: ${paymentError.message}`
      );
    }

    console.log("✅ Payment record created:", paymentData);

    const { data: existingCredits, error: fetchError } = await supabaseAdmin
      .from("user_credits")
      .select("*")
      .eq("user_id", userId)
      .single();

    if (fetchError && fetchError.code !== "PGRST116") {
      console.error("❌ Error fetching user credits:", fetchError);
      throw new Error(`Credits fetch failed: ${fetchError.message}`);
    }

    if (existingCredits) {
      const { data: updatedCredits, error: updateError } = await supabaseAdmin
        .from("user_credits")
        .update({
          current_credits: existingCredits.current_credits + parseInt(charms),
          updated_at: new Date().toISOString(),
        })
        .eq("user_id", userId)
        .select();

      if (updateError) {
        console.error("❌ Error updating user credits:", updateError);
        throw new Error(`Credits update failed: ${updateError.message}`);
      }

      console.log("✅ User credits updated:", updatedCredits);
    } else {
      const { data: newCredits, error: insertError } = await supabaseAdmin
        .from("user_credits")
        .insert({
          user_id: userId,
          current_credits: parseInt(charms),
        })
        .select();

      if (insertError) {
        console.error("❌ Error creating user credits:", insertError);
        throw new Error(`Credits creation failed: ${insertError.message}`);
      }

      console.log("✅ User credits created:", newCredits);
    }
    console.log("✅ Payment processing completed successfully");

    return {
      success: true,
      paymentId: paymentData?.[0]?.id,
      creditsAdded: parseInt(charms),
      totalAmount: session.amount_total! / 100,
    };
  } catch (error) {
    console.error("❌ Error handling successful payment:", error);
    throw error;
  }
}
