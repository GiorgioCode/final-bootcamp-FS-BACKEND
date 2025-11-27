// Importar express para crear el router
import express from "express";
// Importar el modelo de Usuario
import User from "../models/User.js";
// Importar middleware de autenticación y admin
import { authenticateToken } from "../middleware/auth.js";
import { authAdmin } from "../middleware/authAdmin.js";

// Crear el router
const router = express.Router();

/**
 * GET /api/users
 * 
 * Obtiene la lista de todos los usuarios registrados.
 * Ruta protegida: Solo administradores.
 */
router.get("/", authenticateToken, authAdmin, async (req, res) => {
    try {
        // Buscar todos los usuarios y excluir contraseñas por seguridad
        const users = await User.find().select("-password");
        res.json({
            success: true,
            data: users,
        });
    } catch (error) {
        console.error("Error obteniendo usuarios:", error);
        res.status(500).json({ message: "Error al obtener usuarios" });
    }
});

// Ruta para actualizar un usuario (Solo Admin)
router.put("/:id", authenticateToken, authAdmin, async (req, res) => {
    try {
        const { isAdmin } = req.body;

        // Buscar y actualizar usuario
        const updatedUser = await User.findByIdAndUpdate(
            req.params.id,
            { isAdmin },
            { new: true } // Retornar el documento actualizado
        ).select("-password");

        if (!updatedUser) {
            return res.status(404).json({ message: "Usuario no encontrado" });
        }

        res.json({
            success: true,
            data: updatedUser,
        });
    } catch (error) {
        console.error("Error actualizando usuario:", error);
        res.status(500).json({ message: "Error al actualizar usuario" });
    }
});

// Ruta para eliminar un usuario (Solo Admin)
router.delete("/:id", authenticateToken, authAdmin, async (req, res) => {
    try {
        // Buscar y eliminar usuario
        const deletedUser = await User.findByIdAndDelete(req.params.id);

        if (!deletedUser) {
            return res.status(404).json({ message: "Usuario no encontrado" });
        }

        res.json({
            success: true,
            message: "Usuario eliminado exitosamente",
        });
    } catch (error) {
        console.error("Error eliminando usuario:", error);
        res.status(500).json({ message: "Error al eliminar usuario" });
    }
});

// Exportar el router
export default router;
