import express from 'express';
import Stripe from 'stripe';
import dotenv from 'dotenv';
import Subscription from '../models/Subscription.js';

dotenv.config();

const router = express.Router();
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

/**
 * POST /api/subscription/create-checkout
 * Crea una sesión de Stripe Checkout para suscripción con trial de 15 días
 */
router.post('/create-checkout', async (req, res) => {
  try {
    const { email, priceId, trialDays = 15 } = req.body;

    if (!email) {
      return res.status(400).json({ error: 'Email es requerido' });
    }

    // Crear o recuperar cliente de Stripe
    let customer;
    const existingCustomers = await stripe.customers.list({
      email: email,
      limit: 1
    });

    if (existingCustomers.data.length > 0) {
      customer = existingCustomers.data[0];
    } else {
      customer = await stripe.customers.create({
        email: email,
      });
    }

    // Crear sesión de Checkout con suscripción y trial
    const session = await stripe.checkout.sessions.create({
      customer: customer.id,
      payment_method_types: ['card'],
      mode: 'subscription',
      line_items: [
        {
          price: priceId || process.env.STRIPE_PRICE_ID, // Price ID del producto
          quantity: 1,
        },
      ],
      subscription_data: {
        trial_period_days: trialDays, // 15 días de trial
        metadata: {
          customer_email: email,
        },
      },
      success_url: `${process.env.FRONTEND_URL}/subscription-success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${process.env.FRONTEND_URL}/subscription-cancel`,
      metadata: {
        customer_email: email,
      },
    });

    res.json({ 
      sessionId: session.id,
      url: session.url 
    });

  } catch (error) {
    console.error('Error al crear checkout session:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/subscription/webhook
 * Webhook para recibir eventos de Stripe
 * (pagos completados, suscripciones canceladas, etc.)
 */
router.post('/webhook', express.raw({ type: 'application/json' }), async (req, res) => {
  const sig = req.headers['stripe-signature'];
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  let event;

  try {
    // Verificar que el webhook viene de Stripe
    event = stripe.webhooks.constructEvent(req.body, sig, webhookSecret);
  } catch (err) {
    console.error('⚠️ Webhook signature verification failed:', err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  // Manejar diferentes tipos de eventos
  switch (event.type) {
    case 'checkout.session.completed':
      const session = event.data.object;
      await handleCheckoutSessionCompleted(session);
      break;

    case 'customer.subscription.created':
      const subscriptionCreated = event.data.object;
      await handleSubscriptionCreated(subscriptionCreated);
      break;

    case 'customer.subscription.updated':
      const subscriptionUpdated = event.data.object;
      await handleSubscriptionUpdated(subscriptionUpdated);
      break;

    case 'customer.subscription.deleted':
      const subscriptionDeleted = event.data.object;
      await handleSubscriptionDeleted(subscriptionDeleted);
      break;

    case 'invoice.payment_succeeded':
      const invoice = event.data.object;
      await handleInvoicePaymentSucceeded(invoice);
      break;

    case 'invoice.payment_failed':
      const invoiceFailed = event.data.object;
      await handleInvoicePaymentFailed(invoiceFailed);
      break;

    default:
      console.log(`Evento no manejado: ${event.type}`);
  }

  res.json({ received: true });
});

/**
 * GET /api/subscription/customer/:email
 * Obtener suscripciones activas de un cliente
 */
router.get('/customer/:email', async (req, res) => {
  try {
    const { email } = req.params;

    const subscription = await Subscription.findOne({ 
      customerEmail: email,
      status: { $in: ['active', 'trialing'] }
    });

    if (!subscription) {
      return res.json({ hasActiveSubscription: false });
    }

    res.json({ 
      hasActiveSubscription: true,
      subscription: {
        status: subscription.status,
        trialEnd: subscription.trialEnd,
        currentPeriodEnd: subscription.currentPeriodEnd,
      }
    });

  } catch (error) {
    console.error('Error al obtener suscripción:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/subscription/cancel
 * Cancelar suscripción
 */
router.post('/cancel', async (req, res) => {
  try {
    const { subscriptionId } = req.body;

    const subscription = await stripe.subscriptions.cancel(subscriptionId);

    res.json({ 
      success: true,
      subscription 
    });

  } catch (error) {
    console.error('Error al cancelar suscripción:', error);
    res.status(500).json({ error: error.message });
  }
});

// ===== FUNCIONES AUXILIARES =====

async function handleCheckoutSessionCompleted(session) {
  console.log('✅ Checkout session completed:', session.id);
  
  // Guardar información de la sesión en la base de datos si es necesario
  // Aquí puedes enviar email de confirmación, etc.
}

async function handleSubscriptionCreated(subscription) {
  console.log('✅ Subscription created:', subscription.id);

  try {
    // Guardar suscripción en la base de datos
    const newSubscription = new Subscription({
      stripeSubscriptionId: subscription.id,
      stripeCustomerId: subscription.customer,
      customerEmail: subscription.metadata?.customer_email,
      status: subscription.status,
      priceId: subscription.items.data[0].price.id,
      amount: subscription.items.data[0].price.unit_amount / 100, // Convertir de centavos a dólares
      currency: subscription.items.data[0].price.currency,
      trialEnd: subscription.trial_end ? new Date(subscription.trial_end * 1000) : null,
      currentPeriodStart: new Date(subscription.current_period_start * 1000),
      currentPeriodEnd: new Date(subscription.current_period_end * 1000),
    });

    await newSubscription.save();
    console.log('💾 Suscripción guardada en la base de datos');

  } catch (error) {
    console.error('Error al guardar suscripción:', error);
  }
}

async function handleSubscriptionUpdated(subscription) {
  console.log('🔄 Subscription updated:', subscription.id);

  try {
    await Subscription.findOneAndUpdate(
      { stripeSubscriptionId: subscription.id },
      {
        status: subscription.status,
        trialEnd: subscription.trial_end ? new Date(subscription.trial_end * 1000) : null,
        currentPeriodStart: new Date(subscription.current_period_start * 1000),
        currentPeriodEnd: new Date(subscription.current_period_end * 1000),
      }
    );

  } catch (error) {
    console.error('Error al actualizar suscripción:', error);
  }
}

async function handleSubscriptionDeleted(subscription) {
  console.log('❌ Subscription deleted:', subscription.id);

  try {
    await Subscription.findOneAndUpdate(
      { stripeSubscriptionId: subscription.id },
      { 
        status: 'canceled',
        canceledAt: new Date()
      }
    );

  } catch (error) {
    console.error('Error al marcar suscripción como cancelada:', error);
  }
}

async function handleInvoicePaymentSucceeded(invoice) {
  console.log('💰 Invoice payment succeeded:', invoice.id);
  
  // Aquí puedes enviar un email de confirmación de pago
  // O actualizar el estado del usuario en tu aplicación
}

async function handleInvoicePaymentFailed(invoice) {
  console.log('⚠️ Invoice payment failed:', invoice.id);
  
  // Aquí puedes enviar un email notificando el fallo en el pago
  // O suspender el acceso del usuario
}

export default router;
