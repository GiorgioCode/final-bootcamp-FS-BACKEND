// Importar mongoose para la conexión a MongoDB
import mongoose from "mongoose";

/**
 * Configuración de la Base de Datos.
 * 
 * Establece la conexión con MongoDB utilizando Mongoose.
 * Lee la URI de conexión desde las variables de entorno.
 */

// Función asíncrona para conectar a la base de datos
const connectDB = async () => {
    try {
        // Intentar conectar usando la URI definida en las variables de entorno
        await mongoose.connect(process.env.MONGODB_URI);
        // Loguear éxito en la conexión
        console.log("MongoDB Connected");
    } catch (error) {
        // Loguear error si falla la conexión
        console.error("MongoDB Connection Error:", error);
        // Salir del proceso con código de error 1
        process.exit(1);
    }
};

// Exportar la función de conexión
export default connectDB;
