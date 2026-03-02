import nodemailer from 'nodemailer';
import dotenv from 'dotenv';

dotenv.config();

// Crear transportador de email
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

// Verificar configuración
transporter.verify((error, success) => {
  if (error) {
    console.error('❌ Error en configuración de email:', error);
  } else {
    console.log('✅ Servidor de email listo');
  }
});

// Función para enviar email de confirmación al cliente
export const sendTrialConfirmationEmail = async (trialData) => {
  const mailOptions = {
    from: `"${process.env.COMPANY_NAME}" <${process.env.EMAIL_USER}>`,
    to: trialData.email,
    subject: `¡Bienvenido a tu Trial de ${process.env.COMPANY_NAME}!`,
    html: `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: linear-gradient(135deg, #3b82f6 0%, #06b6d4 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
          .content { background: #f9fafb; padding: 30px; border-radius: 0 0 10px 10px; }
          .button { display: inline-block; padding: 12px 30px; background: #3b82f6; color: white; text-decoration: none; border-radius: 5px; margin: 20px 0; }
          .info-box { background: white; padding: 15px; border-left: 4px solid #3b82f6; margin: 20px 0; }
          .footer { text-align: center; margin-top: 30px; color: #666; font-size: 12px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>¡Gracias por tu interés!</h1>
            <p>Tu solicitud de trial ha sido recibida</p>
          </div>
          <div class="content">
            <h2>Hola ${trialData.nombre},</h2>
            <p>Hemos recibido tu solicitud para probar nuestro software. ¡Estamos emocionados de que quieras conocer nuestras soluciones!</p>
            
            <div class="info-box">
              <h3>📋 Información de tu solicitud:</h3>
              <p><strong>Empresa:</strong> ${trialData.empresa}</p>
              <p><strong>Email:</strong> ${trialData.email}</p>
              ${trialData.telefono ? `<p><strong>Teléfono:</strong> ${trialData.telefono}</p>` : ''}
              ${trialData.empleados ? `<p><strong>Tamaño de empresa:</strong> ${trialData.empleados}</p>` : ''}
            </div>

            <h3>🚀 Próximos Pasos:</h3>
            <ol>
              <li>Nuestro equipo revisará tu solicitud en las próximas 24 horas</li>
              <li>Te contactaremos para coordinar una demo personalizada</li>
              <li>Configuraremos tu acceso de trial por 30 días</li>
              <li>Recibirás capacitación y soporte completo</li>
            </ol>

            <p style="text-align: center;">
              <a href="${process.env.FRONTEND_URL}" class="button">Visitar nuestro sitio</a>
            </p>

            <p>Si tienes alguna pregunta inmediata, no dudes en responder este email.</p>
            
            <p>¡Gracias por confiar en ${process.env.COMPANY_NAME}!</p>
            
            <p>Saludos cordiales,<br><strong>Equipo ${process.env.COMPANY_NAME}</strong></p>
          </div>
          <div class="footer">
            <p>Este es un email automático, pero puedes responderlo directamente.</p>
            <p>${process.env.COMPANY_NAME} © ${new Date().getFullYear()}</p>
          </div>
        </div>
      </body>
      </html>
    `
  };

  return await transporter.sendMail(mailOptions);
};

// Función para enviar notificación interna
export const sendInternalNotification = async (trialData) => {
  const mailOptions = {
    from: process.env.EMAIL_USER,
    to: process.env.COMPANY_EMAIL,
    subject: `🔔 Nueva Solicitud de Trial - ${trialData.empresa}`,
    html: `
      <h2>Nueva Solicitud de Trial Recibida</h2>
      <p><strong>Nombre:</strong> ${trialData.nombre}</p>
      <p><strong>Empresa:</strong> ${trialData.empresa}</p>
      <p><strong>Email:</strong> ${trialData.email}</p>
      <p><strong>Teléfono:</strong> ${trialData.telefono || 'No proporcionado'}</p>
      <p><strong>Empleados:</strong> ${trialData.empleados || 'No especificado'}</p>
      <p><strong>Mensaje:</strong> ${trialData.mensaje || 'Sin mensaje'}</p>
      <p><strong>Fecha:</strong> ${new Date().toLocaleString('es-ES')}</p>
      <hr>
      <p><em>Contacta al cliente lo antes posible para configurar su trial.</em></p>
    `
  };

  return await transporter.sendMail(mailOptions);
};

export default transporter;
