import mongoose from 'mongoose';

const trialRequestSchema = new mongoose.Schema({
  nombre: {
    type: String,
    required: true,
    trim: true
  },
  empresa: {
    type: String,
    required: true,
    trim: true
  },
  email: {
    type: String,
    required: true,
    trim: true,
    lowercase: true,
    match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/, 'Email inválido']
  },
  telefono: {
    type: String,
    trim: true
  },
  empleados: {
    type: String,
    trim: true
  },
  mensaje: {
    type: String,
    trim: true
  },
  estado: {
    type: String,
    enum: ['pendiente', 'contactado', 'trial_activo', 'convertido', 'rechazado'],
    default: 'pendiente'
  },
  fechaSolicitud: {
    type: Date,
    default: Date.now
  },
  emailEnviado: {
    type: Boolean,
    default: false
  },
  notas: {
    type: String
  }
}, {
  timestamps: true
});

// Índice para búsquedas rápidas por email
trialRequestSchema.index({ email: 1 });
trialRequestSchema.index({ estado: 1 });
trialRequestSchema.index({ fechaSolicitud: -1 });

const TrialRequest = mongoose.model('TrialRequest', trialRequestSchema);

export default TrialRequest;
