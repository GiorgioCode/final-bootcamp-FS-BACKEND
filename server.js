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

// Crear la aplicación de Express
const app = express();

// Conectar a la base de datos
connectDB();

// Middleware para habilitar CORS
app.use(cors());
// Middleware para parsear JSON en el cuerpo de las peticiones
app.use(express.json());

// Definir ruta de chequeo de salud del servidor
app.get("/api/health", (req, res) => {
    // Responder con estado 200 y mensaje de éxito
    res.status(200).json({ status: "OK", message: "Server is running" });
});

// Registrar rutas de autenticación en /api/auth
app.use("/api/auth", authRoutes);
// Registrar rutas de productos en /api/products
app.use("/api/products", productRoutes);
// Registrar rutas de órdenes en /api/orders
app.use("/api/orders", orderRoutes);
// Registrar rutas de usuarios en /api/users
app.use("/api/users", userRoutes);
// Registrar rutas de pagos en /api/payment
app.use("/api/payment", paymentRoutes);

app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: "Ruta no encontrada",
    });
});


app.use((err, req, res, next) => {
    console.error("Error:", err);
    res.status(err.status || 500).json({
        success: false,
        message: err.message || "Error interno del servidor",
        ...(process.env.NODE_ENV === "development" && { stack: err.stack }),
    });
});


const PORT = process.env.PORT || 3001;

app.listen(PORT, () => {
    console.log(`🚀 Servidor corriendo en puerto ${PORT}`);
    console.log(`📡 Ambiente: ${process.env.NODE_ENV || "development"}`);
});
