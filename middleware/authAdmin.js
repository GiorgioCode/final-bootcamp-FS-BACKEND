import User from "../models/User.js";

// Middleware para verificar si el usuario es administrador
// Middleware para verificar si el usuario es administrador
// Este middleware se debe ejecutar DESPUÉS de authenticateToken, ya que depende de req.user
export const authAdmin = async (req, res, next) => {
    try {
        // Paso 1: Verificar si existe el usuario en la request
        // authenticateToken debería haber agregado el usuario a req.user
        if (!req.user) {
            return res.status(401).json({
                success: false,
                message: "Acceso denegado. Usuario no autenticado.",
            });
        }

        // Paso 2: Verificar si el usuario tiene el rol de administrador
        // La propiedad isAdmin es un booleano en el modelo de User
        if (req.user.isAdmin) {
            // Si es admin, permitir continuar a la siguiente función/controlador
            next();
        } else {
            // Si no es admin, denegar acceso con código 403 (Prohibido)
            return res.status(403).json({
                success: false,
                message: "Acceso denegado. Se requieren privilegios de administrador.",
            });
        }
    } catch (error) {
        // Manejo de errores inesperados
        console.error("Error en middleware admin:", error);
        res.status(500).json({
            success: false,
            message: "Error al verificar privilegios de administrador",
        });
    }
};
