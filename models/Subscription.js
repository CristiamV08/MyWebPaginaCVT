import mongoose from 'mongoose';

const subscriptionSchema = new mongoose.Schema({
  stripeSubscriptionId: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  stripeCustomerId: {
    type: String,
    required: true,
    index: true
  },
  customerEmail: {
    type: String,
    required: true,
    lowercase: true,
    trim: true,
    index: true
  },
  status: {
    type: String,
    enum: ['incomplete', 'incomplete_expired', 'trialing', 'active', 'past_due', 'canceled', 'unpaid'],
    required: true,
    default: 'incomplete'
  },
  priceId: {
    type: String,
    required: true
  },
  amount: {
    type: Number,
    required: true
  },
  currency: {
    type: String,
    required: true,
    default: 'usd'
  },
  trialEnd: {
    type: Date,
    default: null
  },
  currentPeriodStart: {
    type: Date,
    required: true
  },
  currentPeriodEnd: {
    type: Date,
    required: true
  },
  canceledAt: {
    type: Date,
    default: null
  },
  metadata: {
    type: Map,
    of: String,
    default: {}
  }
}, {
  timestamps: true
});

// Índices compuestos para consultas eficientes
subscriptionSchema.index({ customerEmail: 1, status: 1 });
subscriptionSchema.index({ stripeCustomerId: 1, status: 1 });

// Métodos virtuales
subscriptionSchema.virtual('isActive').get(function() {
  return ['trialing', 'active'].includes(this.status);
});

subscriptionSchema.virtual('isInTrial').get(function() {
  return this.status === 'trialing' && this.trialEnd && new Date() < this.trialEnd;
});

subscriptionSchema.virtual('daysRemainingInTrial').get(function() {
  if (!this.isInTrial) return 0;
  const diff = this.trialEnd - new Date();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
});

// Método de instancia para verificar si la suscripción está activa
subscriptionSchema.methods.checkStatus = function() {
  if (this.status === 'canceled' || this.status === 'unpaid') {
    return false;
  }
  
  if (this.status === 'trialing') {
    return this.trialEnd && new Date() < this.trialEnd;
  }
  
  return ['active', 'past_due'].includes(this.status);
};

// Método estático para buscar suscripción activa por email
subscriptionSchema.statics.findActiveByEmail = function(email) {
  return this.findOne({
    customerEmail: email.toLowerCase(),
    status: { $in: ['trialing', 'active'] }
  });
};

// Método estático para buscar suscripciones que expiran pronto
subscriptionSchema.statics.findExpiringTrials = function(daysBeforeExpiry = 3) {
  const startDate = new Date();
  const endDate = new Date();
  endDate.setDate(endDate.getDate() + daysBeforeExpiry);
  
  return this.find({
    status: 'trialing',
    trialEnd: {
      $gte: startDate,
      $lte: endDate
    }
  });
};

const Subscription = mongoose.model('Subscription', subscriptionSchema);

export default Subscription;
