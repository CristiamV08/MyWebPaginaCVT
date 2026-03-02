# Tusoftwareya - Backend

Backend para el sistema de gestión de solicitudes de trial de Tusoftwareya.

## 🚀 Características

- **API REST** con Express.js
- **Base de datos** MongoDB para almacenar solicitudes
- **Envío de emails** automático con NodeMailer
- **Validación** de datos con express-validator
- **CORS** configurado para el frontend

## 📋 Requisitos Previos

- Node.js (v16 o superior)
- MongoDB (local o MongoDB Atlas)
- Cuenta de Gmail con contraseña de aplicación

## ⚙️ Configuración

### 1. Instalar dependencias

```bash
cd backend
npm install
```

### 2. Configurar MongoDB

**Opción A: MongoDB Local**
- Instala MongoDB: https://www.mongodb.com/try/download/community
- Deja la URL en `.env` como: `mongodb://localhost:27017/tusoftwareya`

**Opción B: MongoDB Atlas (Gratis en la nube)**
1. Crea cuenta en: https://www.mongodb.com/cloud/atlas/register
2. Crea un cluster gratuito
3. Obtén tu connection string
4. Actualiza `MONGODB_URI` en `.env`

### 3. Configurar Gmail para envío de emails

1. Ve a tu cuenta de Gmail
2. Activa la verificación en 2 pasos
3. Genera una "Contraseña de aplicación":
   - Ve a: https://myaccount.google.com/apppasswords
   - Selecciona "Correo" y "Otro dispositivo"
   - Copia la contraseña generada
4. Actualiza el archivo `.env`:
   ```
   EMAIL_USER=vegapercy629@gmail.com
   EMAIL_PASS=tu_contraseña_de_aplicacion_de_16_caracteres
   ```

### 4. Archivo `.env`

El archivo `.env` ya está creado, solo actualiza:
```env
EMAIL_PASS=xxxx xxxx xxxx xxxx  # Contraseña de aplicación de Gmail
```

## 🏃 Ejecutar el servidor

### Modo desarrollo (con auto-reload):
```bash
npm run dev
```

### Modo producción:
```bash
npm start
```

El servidor estará en: **http://localhost:3000**

## 📡 Endpoints de la API

### Solicitar Trial
```
POST /api/trial/solicitar
Content-Type: application/json

{
  "nombre": "Juan Pérez",
  "empresa": "Mi Empresa",
  "email": "juan@empresa.com",
  "telefono": "+123456789",
  "empleados": "11-50",
  "mensaje": "Estoy interesado en el sistema"
}
```

### Listar Solicitudes (Admin)
```
GET /api/trial/solicitudes?estado=pendiente&page=1&limit=50
```

### Ver Solicitud por ID
```
GET /api/trial/solicitudes/:id
```

### Actualizar Estado
```
PUT /api/trial/solicitudes/:id
Content-Type: application/json

{
  "estado": "trial_activo",
  "notas": "Trial configurado el 03/02/2026"
}
```

## 📧 Emails Automáticos

El sistema envía 2 emails cuando se solicita un trial:

1. **Al cliente**: Email de confirmación con información de próximos pasos
2. **A ti (interno)**: Notificación con los datos del cliente

## 🗃️ Estados de Solicitud

- `pendiente`: Solicitud recibida
- `contactado`: Cliente contactado
- `trial_activo`: Trial en curso
- `convertido`: Cliente pagó
- `rechazado`: No interesado

## 🔒 Seguridad

- Variables de entorno en `.env` (no subir a Git)
- Validación de datos con express-validator
- CORS configurado solo para tu dominio
- Prevención de solicitudes duplicadas

## 📦 Estructura del Proyecto

```
backend/
├── config/
│   └── emailConfig.js      # Configuración de NodeMailer
├── models/
│   └── TrialRequest.js     # Modelo de MongoDB
├── routes/
│   └── trialRoutes.js      # Rutas de la API
├── .env                    # Variables de entorno
├── .gitignore             
├── package.json           
├── server.js               # Servidor principal
└── README.md
```

## 🐛 Troubleshooting

### MongoDB no conecta
- Verifica que MongoDB esté corriendo: `mongod`
- Revisa el URI en `.env`

### No se envían emails
- Verifica que EMAIL_PASS sea la contraseña de aplicación (no tu contraseña de Gmail)
- Activa la verificación en 2 pasos en Gmail
- Revisa la consola por errores

### CORS Error
- Verifica que FRONTEND_URL en `.env` coincida con la URL de tu frontend

## 📝 Próximos Pasos

1. Instala las dependencias: `npm install`
2. Configura MongoDB (local o Atlas)
3. Configura la contraseña de aplicación de Gmail
4. Ejecuta: `npm run dev`
5. Prueba desde el frontend

¡Listo para recibir solicitudes! 🎉
