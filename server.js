// Importar express para crear el servidor
import express from "express";
// Importar mongoose para conectar con MongoDB
import mongoose from "mongoose";
// Importar cors para permitir peticiones de otros dominios
import cors from "cors";
// Importar dotenv para manejar variables de entorno
import dotenv from "dotenv";
// Importar la función de conexión a la base de datos
import connectDB from "./config/database.js";

// Importar rutas
import authRoutes from "./routes/auth.js";
import productRoutes from "./routes/products.js";
import orderRoutes from "./routes/orders.js";
import userRoutes from "./routes/users.js";
import paymentRoutes from "./routes/paymentRoutes.js";

// Cargar variables de entorno desde el archivo .env
dotenv.config();

/**
 * Configuración del Servidor Express.
 * 
 * Este archivo es el punto de entrada de la aplicación backend.
 * Se encarga de:
 * 1. Conectar a la base de datos MongoDB.
 * 2. Configurar middleware global (CORS, JSON parsing).
 * 3. Definir las rutas de la API.
 * 4. Manejar errores globales.
 * 5. Iniciar el servidor en el puerto especificado.
 */

// Crear la aplicación de Express
const app = express();

// Conectar a la base de datos
connectDB();

// Middleware para habilitar CORS (Cross-Origin Resource Sharing)
// Permite que el frontend (en otro dominio/puerto) haga peticiones a este backend
app.use(cors());

// Middleware para parsear JSON en el cuerpo de las peticiones
// Convierte el body de las requests a objetos JS accesibles en req.body
app.use(express.json());

// Definir ruta de chequeo de salud del servidor
// Útil para verificar que el servidor está respondiendo correctamente
app.get("/api/health", (req, res) => {
    // Responder con estado 200 y mensaje de éxito
    res.status(200).json({ status: "OK", message: "Server is running" });
});

// Registrar rutas de la API
// Cada grupo de rutas se monta bajo un prefijo específico
app.use("/api/auth", authRoutes);       // Rutas de autenticación (login, registro)
app.use("/api/products", productRoutes); // Rutas de productos (CRUD)
app.use("/api/orders", orderRoutes);     // Rutas de órdenes
app.use("/api/users", userRoutes);       // Rutas de gestión de usuarios
app.use("/api/payment", paymentRoutes);  // Rutas de pasarela de pago

// Middleware para manejar rutas no encontradas (404)
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: "Ruta no encontrada",
    });
});

// Middleware de manejo de errores global
// Captura cualquier error que ocurra en las rutas y envía una respuesta estructurada
app.use((err, req, res, next) => {
    console.error("Error:", err);
    res.status(err.status || 500).json({
        success: false,
        message: err.message || "Error interno del servidor",
        // Mostrar stack trace solo en desarrollo para debugging
        ...(process.env.NODE_ENV === "development" && { stack: err.stack }),
    });
});

// Definir el puerto del servidor
const PORT = process.env.PORT || 3001;

// Iniciar el servidor
app.listen(PORT, () => {
    console.log(`🚀 Servidor corriendo en puerto ${PORT}`);
    console.log(`📡 Ambiente: ${process.env.NODE_ENV || "development"}`);
});
