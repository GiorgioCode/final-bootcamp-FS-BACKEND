// Importar mongoose
import mongoose from "mongoose";

/**
 * Esquema de Orden (Order).
 * 
 * Representa una compra realizada por un usuario.
 * Campos:
 * - usuario: Referencia al usuario que realizó la orden.
 * - productos: Array de sub-documentos con detalles de cada producto comprado.
 * - total: Monto total de la orden.
 * - estado: Estado actual del pedido (pendiente, pagado, etc.).
 * - direccionEnvio: Datos de envío (opcional en esta versión).
 * - metodoPago: Método utilizado (por defecto tarjeta).
 */
const orderSchema = new mongoose.Schema(
    {
        usuario: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User", // Referencia al modelo User
            required: true,
        },
        productos: [
            {
                producto: {
                    type: mongoose.Schema.Types.ObjectId,
                    ref: "Product", // Referencia al modelo Product
                    required: true,
                },
                cantidad: {
                    type: Number,
                    required: true,
                    min: 1,
                },
                precio: {
                    type: Number,
                    required: true, // Precio al momento de la compra (snapshot)
                },
            },
        ],
        total: {
            type: Number,
            required: true,
        },
        estado: {
            type: String,
            enum: ["pendiente", "pagado", "enviado", "entregado", "cancelado"],
            default: "pendiente",
        },
        direccionEnvio: {
            calle: String,
            ciudad: String,
            codigoPostal: String,
            pais: String,
        },
        metodoPago: {
            type: String,
            default: "tarjeta",
        },
    },
    {
        timestamps: true, // Crea automáticamente createdAt y updatedAt
    }
);

// Exportar el modelo de Orden
export default mongoose.model("Order", orderSchema);
