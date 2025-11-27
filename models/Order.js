// Importar mongoose
import mongoose from "mongoose";

// Definir el esquema de Orden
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
                    required: true,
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
        timestamps: true,
    }
);

// Exportar el modelo de Orden
export default mongoose.model("Order", orderSchema);
