import express from 'express';
import { body, validationResult } from 'express-validator';
import TrialRequest from '../models/TrialRequest.js';
import { sendTrialConfirmationEmail, sendInternalNotification } from '../config/emailConfig.js';

const router = express.Router();

// Validaciones
const trialValidation = [
  body('nombre').trim().notEmpty().withMessage('El nombre es requerido'),
  body('empresa').trim().notEmpty().withMessage('La empresa es requerida'),
  body('email').isEmail().withMessage('Email inválido').normalizeEmail(),
  body('telefono').optional().trim(),
  body('empleados').optional().trim(),
  body('mensaje').optional().trim()
];

// POST - Crear nueva solicitud de trial
router.post('/solicitar', trialValidation, async (req, res) => {
  try {
    // Validar datos
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        success: false, 
        errors: errors.array() 
      });
    }

    const { nombre, empresa, email, telefono, empleados, mensaje } = req.body;

    // Verificar si ya existe una solicitud reciente con este email
    const existingRequest = await TrialRequest.findOne({
      email,
      fechaSolicitud: { $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) } // Últimos 30 días
    });

    if (existingRequest) {
      return res.status(409).json({
        success: false,
        message: 'Ya existe una solicitud reciente con este email. Nuestro equipo se pondrá en contacto pronto.'
      });
    }

    // Crear nueva solicitud
    const newTrialRequest = new TrialRequest({
      nombre,
      empresa,
      email,
      telefono,
      empleados,
      mensaje
    });

    await newTrialRequest.save();

    // Enviar emails de forma asíncrona
    try {
      await Promise.all([
        sendTrialConfirmationEmail(newTrialRequest),
        sendInternalNotification(newTrialRequest)
      ]);
      
      // Actualizar que el email fue enviado
      newTrialRequest.emailEnviado = true;
      await newTrialRequest.save();
    } catch (emailError) {
      console.error('Error al enviar emails:', emailError);
      // No fallar la solicitud si hay error en el email
    }

    res.status(201).json({
      success: true,
      message: 'Solicitud de trial recibida exitosamente. Revisa tu email.',
      data: {
        id: newTrialRequest._id,
        nombre: newTrialRequest.nombre,
        empresa: newTrialRequest.empresa,
        email: newTrialRequest.email
      }
    });

  } catch (error) {
    console.error('Error al procesar solicitud:', error);
    res.status(500).json({
      success: false,
      message: 'Error al procesar la solicitud. Intenta nuevamente.'
    });
  }
});

// GET - Obtener todas las solicitudes (para admin)
router.get('/solicitudes', async (req, res) => {
  try {
    const { estado, limit = 50, page = 1 } = req.query;
    
    const query = estado ? { estado } : {};
    const skip = (page - 1) * limit;

    const solicitudes = await TrialRequest.find(query)
      .sort({ fechaSolicitud: -1 })
      .limit(parseInt(limit))
      .skip(skip);

    const total = await TrialRequest.countDocuments(query);

    res.json({
      success: true,
      data: solicitudes,
      pagination: {
        total,
        page: parseInt(page),
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Error al obtener solicitudes:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener solicitudes'
    });
  }
});

// GET - Obtener una solicitud por ID
router.get('/solicitudes/:id', async (req, res) => {
  try {
    const solicitud = await TrialRequest.findById(req.params.id);
    
    if (!solicitud) {
      return res.status(404).json({
        success: false,
        message: 'Solicitud no encontrada'
      });
    }

    res.json({
      success: true,
      data: solicitud
    });
  } catch (error) {
    console.error('Error al obtener solicitud:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener la solicitud'
    });
  }
});

// PUT - Actualizar estado de solicitud
router.put('/solicitudes/:id', async (req, res) => {
  try {
    const { estado, notas } = req.body;
    
    const solicitud = await TrialRequest.findByIdAndUpdate(
      req.params.id,
      { estado, notas },
      { new: true, runValidators: true }
    );

    if (!solicitud) {
      return res.status(404).json({
        success: false,
        message: 'Solicitud no encontrada'
      });
    }

    res.json({
      success: true,
      message: 'Solicitud actualizada exitosamente',
      data: solicitud
    });
  } catch (error) {
    console.error('Error al actualizar solicitud:', error);
    res.status(500).json({
      success: false,
      message: 'Error al actualizar la solicitud'
    });
  }
});

export default router;
