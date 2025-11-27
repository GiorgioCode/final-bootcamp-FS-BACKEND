// Importar jsonwebtoken para manejo de tokens
import jwt from "jsonwebtoken";
// Importar el modelo de Usuario
import User from "../models/User.js";

/**
 * Middleware de Autenticación (authenticateToken).
 * 
 * Verifica la validez del token JWT enviado en los headers de la petición.
 * Si es válido, adjunta el usuario decodificado al objeto `req` y permite continuar.
 * Si no es válido o no existe, retorna un error.
 */
export const authenticateToken = async (req, res, next) => {
    // Obtener el header de autorización
    const authHeader = req.headers["authorization"];
    // Extraer el token del header (formato esperado: "Bearer TOKEN")
    const token = authHeader && authHeader.split(" ")[1];

    // Si no hay token, retornar error 401 (No autorizado)
    if (!token) {
        return res
            .status(401)
            .json({ message: "Acceso denegado. Token no proporcionado." });
    }

    try {
        // Verificar el token usando la clave secreta del servidor
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        // Buscar el usuario en la base de datos usando el ID extraído del token
        // Excluir el campo de contraseña por seguridad
        const user = await User.findById(decoded.id).select("-password");

        // Si el usuario no existe (ej: fue eliminado), retornar error 404
        if (!user) {
            return res.status(404).json({ message: "Usuario no encontrado." });
        }

        // Adjuntar el objeto usuario completo a la request para que los siguientes
        // middlewares o controladores puedan acceder a él (ej: req.user.id)
        req.user = user;

        // Continuar al siguiente middleware o controlador
        next();
    } catch (error) {
        // Si el token es inválido, expiró o fue manipulado, retornar error 403 (Prohibido)
        return res.status(403).json({ message: "Token inválido o expirado." });
    }
};

// Función para generar un nuevo token JWT
export const generateToken = (id) => {
    // Firmar el token con el ID del usuario, la clave secreta y tiempo de expiración
    return jwt.sign({ id }, process.env.JWT_SECRET, {
        expiresIn: process.env.JWT_EXPIRES_IN,
    });
};
