// Importar mongoose
import mongoose from "mongoose";

/**
 * Esquema de Producto (Product).
 * 
 * Representa un artículo disponible para la venta en la tienda.
 * Campos:
 * - nombre: Nombre del producto.
 * - descripcion: Detalle del producto.
 * - precio: Costo unitario.
 * - imagen: URL de la imagen representativa.
 * - stock: Cantidad disponible en inventario.
 */
const productSchema = new mongoose.Schema(
    {
        nombre: {
            type: String,
            required: true, // Nombre obligatorio
            trim: true,
        },
        descripcion: {
            type: String,
            required: true, // Descripción obligatoria
        },
        precio: {
            type: Number,
            required: true, // Precio obligatorio
            min: 0, // El precio no puede ser negativo
        },
        imagen: {
            type: String,
            required: true, // URL de la imagen obligatoria
        },
        stock: {
            type: Number,
            default: 0, // Stock por defecto 0
        },
    },
    {
        timestamps: true, // Timestamps automáticos (createdAt, updatedAt)
    }
);

// Exportar el modelo de Producto
export default mongoose.model("Product", productSchema);
