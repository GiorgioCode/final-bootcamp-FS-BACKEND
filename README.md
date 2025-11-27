# GameHub - Backend Technical Documentation

Este documento detalla la arquitectura interna, modelos de datos y flujos de seguridad de la API RESTful de GameHub.

## 🏗️ Arquitectura del Sistema

El backend sigue una arquitectura **MVC (Model-View-Controller)** adaptada a Express.js:
-   **Routes (`/routes`):** Definen los endpoints y delegan la lógica.
-   **Controllers (Inline/Services):** Lógica de negocio (actualmente implementada dentro de las rutas y servicios auxiliares).
-   **Models (`/models`):** Esquemas de datos Mongoose.
-   **Middleware:** Funciones interceptoras para validación y seguridad.

### Stack Tecnológico
-   **Runtime:** Node.js
-   **Framework:** Express.js
-   **Database:** MongoDB Atlas (Mongoose ODM)
-   **Auth:** JWT + Bcrypt
-   **Validation:** Express Validator

## 🗄️ Modelado de Datos (MongoDB Schemas)

### 1. User Schema (`models/User.js`)
-   **Campos:** `nombre`, `apellido`, `email` (unique), `password` (hashed), `isAdmin` (boolean), `isVerified` (boolean).
-   **Hooks:** `pre('save')` para hashear la contraseña automáticamente con bcrypt si ha sido modificada.
-   **Métodos:** `matchPassword` para comparar contraseñas en el login.

### 2. Product Schema (`models/Product.js`)
-   **Campos:** `nombre`, `descripcion`, `precio` (Number), `categoria`, `imagen` (URL), `stock`.
-   **Timestamps:** `createdAt`, `updatedAt` automáticos.

### 3. Order Schema (`models/Order.js`)
-   **Relaciones:** `user` (ObjectId ref: 'User').
-   **Estructura:** Array de `items` (con copias de precio/nombre para historial inmutable), `total`, `status` (pending, completed, cancelled), `paymentId` (MercadoPago ID).

## 🔐 Seguridad y Autenticación

### Middleware de Autenticación (`middleware/auth.js`)
El middleware `verifyToken` protege las rutas privadas:
1.  Extrae el token del header `Authorization: Bearer <token>`.
2.  Verifica la firma usando `jwt.verify(token, process.env.JWT_SECRET)`.
3.  Decodifica el payload (ID de usuario).
4.  Busca el usuario en DB (sin password) y lo adjunta a `req.user`.
5.  Si falla algo, retorna `401 Unauthorized`.

### Middleware de Admin (`middleware/admin.js`)
Verifica `req.user.isAdmin === true`. Se ejecuta *después* de `verifyToken`.

### Sanitización
Todas las entradas de usuario pasan por `express-validator` en las rutas para prevenir inyección NoSQL y asegurar tipos de datos correctos.

## 💳 Integración de Pagos (MercadoPago)

### Flujo de Creación (`routes/paymentRoutes.js`)
1.  Recibe array de items del frontend.
2.  Construye el objeto `preference` de MP:
    -   `items`: Mapeo de productos.
    -   `back_urls`: URLs dinámicas basadas en `process.env.CLIENT_URL` (/success, /failure).
    -   `auto_return`: "approved".
3.  Retorna el `init_point` al frontend.

### Webhooks (Opcional/Futuro)
Actualmente el sistema confía en el redirect (`back_urls`), pero está preparado para recibir notificaciones IPN para confirmar pagos asincrónicos.

## 📧 Sistema de Emails (`services/emailService.js`)

Utiliza **Nodemailer** con transporte SMTP (Gmail).
-   **Templates:** HTML strings inyectados con variables dinámicas.
-   **Casos de Uso:**
    -   `sendWelcomeEmail`: Al registrarse.
    -   `sendPasswordResetEmail`: Con token temporal.
    -   `sendVerificationEmail`: Para validar cuenta.

## ⚙️ Configuración y Despliegue

### Variables de Entorno Críticas (`.env`)
-   `JWT_SECRET`: Llave para firmar tokens.
-   `CORS_ORIGIN`: Dominios permitidos (Frontend URL).
-   `MONGODB_URI`: Connection string de Atlas.

### Scripts
-   `npm run seed`: Ejecuta `scripts/seed.js` para limpiar la DB y cargar productos/usuarios iniciales (admin/admin).
-   `npm start`: Ejecuta `node server.js` (Producción).
-   `npm run dev`: Ejecuta `nodemon server.js` (Desarrollo).

## 🌳 Árbol del Proyecto

```
/
├── server.js               # Punto de entrada de la aplicación Express
├── .env.example            # Plantilla de variables de entorno
├── routes/
│   ├── auth.js             # Rutas de autenticación (Login, Register, Verify)
│   ├── products.js         # CRUD de productos
│   ├── orders.js           # Gestión de órdenes
│   ├── users.js            # Gestión de usuarios (Admin)
│   └── paymentRoutes.js    # Integración con MercadoPago
├── models/
│   ├── User.js             # Esquema Mongoose de Usuario
│   ├── Product.js          # Esquema Mongoose de Producto
│   └── Order.js            # Esquema Mongoose de Orden
├── middleware/
│   ├── auth.js             # Middleware de verificación JWT
│   └── admin.js            # Middleware de verificación de rol Admin
├── services/
│   └── emailService.js     # Servicio de envío de emails (Nodemailer)
└── scripts/
    └── seed.js             # Script para poblar la base de datos
```
