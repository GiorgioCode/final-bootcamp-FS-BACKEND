import express from "express";
import { body, validationResult } from "express-validator";
import Order from "../models/Order.js";
import { authenticateToken } from "../middleware/auth.js";
import { authAdmin } from "../middleware/authAdmin.js";
import { sendOrderConfirmationEmail } from "../services/emailService.js";

const router = express.Router();

// Validaciones para crear una orden
const orderValidation = [
    body("productos")
        .isArray({ min: 1 })
        .withMessage("Debe haber al menos un producto"),
    body("productos.*.id")
        .notEmpty()
        .withMessage("El ID del producto es requerido"),
    body("productos.*.nombre")
        .trim()
        .notEmpty()
        .withMessage("El nombre del producto es requerido"),
    body("productos.*.precio")
        .custom((value) => {
            const num = Number(value);
            return !isNaN(num) && num >= 0;
        })
        .withMessage("El precio debe ser un número mayor o igual a 0"),
    body("productos.*.cantidad")
        .custom((value) => {
            const num = Number(value);
            return !isNaN(num) && Number.isInteger(num) && num >= 1;
        })
        .withMessage("La cantidad debe ser un número entero mayor a 0"),
    body("total")
        .custom((value) => {
            const num = Number(value);
            return !isNaN(num) && num >= 0;
        })
        .withMessage("El total debe ser un número mayor o igual a 0"),
];

/**
 * GET /api/orders/admin/all
 * 
 * Obtiene todas las órdenes de todos los usuarios.
 * Ruta protegida: Solo administradores.
 */
router.get("/admin/all", authenticateToken, authAdmin, async (req, res) => {
    try {
        // Buscar todas las órdenes, ordenadas por fecha reciente
        // Popular los datos del usuario asociado
        const orders = await Order.find()
            .sort({ createdAt: -1 })
            .populate("usuario", "email nombre apellido");

        res.json({
            success: true,
            data: orders,
        });
    } catch (error) {
        console.error("Error al obtener todas las órdenes:", error);
        res.status(500).json({
            success: false,
            message: "Error al obtener todas las órdenes",
            error: error.message,
        });
    }
});

router.post("/", authenticateToken, orderValidation, async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                message: "Errores de validación",
                errors: errors.array(),
            });
        }

        const { productos, total } = req.body;


        const order = new Order({
            usuario: req.user._id,
            productos,
            total,
            fecha: new Date(),
        });

        await order.save();


        await order.populate("usuario", "email nombre apellido");

        // Enviar correo de confirmación
        try {
            // Adaptar estructura de productos para el email si es necesario
            // El modelo espera { items: [{ title, quantity, unit_price }] }
            // El body tiene { productos: [{ nombre, cantidad, precio }] }
            const emailOrder = {
                _id: order._id,
                total: order.total,
                items: productos.map(p => ({
                    title: p.nombre,
                    quantity: p.cantidad,
                    unit_price: p.precio
                }))
            };

            // req.user tiene el id, pero necesitamos el email y nombre que ya populamos en order.usuario
            // O podemos usar req.user si el middleware authenticateToken ya lo populó (generalmente solo trae id)
            // Usaremos order.usuario que acabamos de popular
            await sendOrderConfirmationEmail(order.usuario, emailOrder);
        } catch (emailError) {
            console.error("Error enviando email de confirmación de orden:", emailError);
        }

        res.status(201).json({
            success: true,
            message: "Orden creada exitosamente",
            data: order,
        });
    } catch (error) {
        console.error("Error al crear orden:", error);
        console.error("Error details:", {
            message: error.message,
            stack: error.stack,
            name: error.name,
        });
        res.status(500).json({
            success: false,
            message: "Error al crear orden",
            error:
                process.env.NODE_ENV === "development"
                    ? error.message
                    : "Error interno del servidor",
        });
    }
});


router.get("/", authenticateToken, async (req, res) => {
    try {
        const orders = await Order.find({ usuario: req.user._id })
            .sort({ createdAt: -1 })
            .populate("usuario", "email nombre apellido");

        res.json({
            success: true,
            data: orders,
        });
    } catch (error) {
        console.error("Error al obtener órdenes:", error);
        res.status(500).json({
            success: false,
            message: "Error al obtener órdenes",
            error: error.message,
        });
    }
});

// GET /api/orders/:id - Get a specific order by ID for the authenticated user
router.get("/:id", authenticateToken, async (req, res) => {
    try {
        // Find a specific order by ID and user ID, then populate user details
        const order = await Order.findOne({
            _id: req.params.id,
            usuario: req.user._id,
        }).populate("usuario", "email nombre apellido");

        // If order not found, return 404
        if (!order) {
            return res.status(404).json({
                success: false,
                message: "Orden no encontrada",
            });
        }

        res.json({
            success: true,
            data: order,
        });
    } catch (error) {
        console.error("Error al obtener orden:", error);
        res.status(500).json({
            success: false,
            message: "Error al obtener orden",
            error: error.message,
        });
    }
});


// DELETE /api/orders/:id - Delete an order by ID (Admin only)
router.delete("/:id", authenticateToken, authAdmin, async (req, res) => {
    try {
        // Find the order by ID
        const order = await Order.findById(req.params.id);

        // If order not found, return 404
        if (!order) {
            return res.status(404).json({
                success: false,
                message: "Orden no encontrada",
            });
        }

        // Delete the order
        await order.deleteOne();

        res.json({
            success: true,
            message: "Orden eliminada exitosamente",
        });
    } catch (error) {
        console.error("Error al eliminar orden:", error);
        res.status(500).json({
            success: false,
            message: "Error al eliminar orden",
            error: error.message,
        });
    }
});

export default router;
