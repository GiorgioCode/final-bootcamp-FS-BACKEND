import express from "express";
import { MercadoPagoConfig, Preference } from "mercadopago";
import { authenticateToken } from "../middleware/auth.js";

const router = express.Router();

// Configurar MercadoPago con el token de acceso
const client = new MercadoPagoConfig({
    accessToken: process.env.MP_ACCESS_TOKEN,
});

/**
 * POST /api/payment/create-preference
 * 
 * Crea una preferencia de pago en MercadoPago.
 * 1. Recibe los items del carrito.
 * 2. Configura la preferencia con items, moneda y URLs de retorno.
 * 3. Devuelve el ID de preferencia para iniciar el checkout en el frontend.
 */
router.post("/create-preference", authenticateToken, async (req, res) => {
    try {
        const { items } = req.body;

        // Paso 1: Validar que los items sean un array y existan
        if (!items || !Array.isArray(items)) {
            return res.status(400).json({
                success: false,
                message: "Items requeridos",
            });
        }

        // Paso 2: Crear objeto de preferencia de MercadoPago
        // Esto inicializa la configuración para esta transacción específica
        const preference = new Preference(client);

        // Paso 3: Definir URL del cliente (frontend) para redirecciones
        // Usar variable de entorno o fallback a localhost si no está definida
        const clientUrl = process.env.CLIENT_URL || "http://localhost:5173";

        console.log("CLIENT_URL from env:", process.env.CLIENT_URL);
        console.log("Using clientUrl:", clientUrl);

        // Paso 4: Crear la preferencia en MercadoPago con los detalles de la compra
        const result = await preference.create({
            body: {
                // Mapear los items del carrito al formato requerido por MercadoPago
                items: items.map((item) => ({
                    title: item.title,
                    unit_price: Number(item.unit_price),
                    quantity: Number(item.quantity),
                    currency_id: "ARS", // Moneda: Pesos Argentinos
                })),
                // Configurar URLs de retorno según el resultado del pago
                back_urls: {
                    success: `${clientUrl}/success`, // Pago exitoso
                    failure: `${clientUrl}/failure`, // Pago fallido
                    pending: `${clientUrl}/pending`, // Pago pendiente
                },
                // Sin auto_return, el usuario debe hacer clic para volver
            },
        });

        console.log("MercadoPago result:", result);
        console.log("Preference ID:", result.id);

        // Paso 5: Responder al frontend con el ID de la preferencia
        // El frontend usará este ID para mostrar el checkout de MercadoPago
        res.json({
            success: true,
            id: result.id,
            init_point: result.init_point
        });
    } catch (error) {
        console.error("Error creando preferencia:", error);
        res.status(500).json({
            success: false,
            message: "Error al crear preferencia de pago",
            error: error.message,
        });
    }
});

// Exportar el router
// Exportar el router
export default router;
