import express from "express";
import { body, validationResult } from "express-validator";
import User from "../models/User.js";
import { generateToken } from "../middleware/auth.js";
import { sendWelcomeEmail, sendPasswordResetEmail, sendEmailVerification } from "../services/emailService.js";
import crypto from "crypto";
import { v4 as uuidv4 } from "uuid";

const router = express.Router();

// Validaciones para el registro de usuario
const registerValidation = [
    body("email")
        .isEmail()
        .withMessage("Debe ser un email válido")
        .normalizeEmail(),
    body("password")
        .isLength({ min: 6 })
        .withMessage("La contraseña debe tener al menos 6 caracteres"),
    body("nombre")
        .trim()
        .notEmpty()
        .withMessage("El nombre es requerido")
        .isLength({ min: 2 })
        .withMessage("El nombre debe tener al menos 2 caracteres"),
];

// Validaciones para el inicio de sesión
const loginValidation = [
    body("email")
        .isEmail()
        .withMessage("Debe ser un email válido")
        .normalizeEmail(),
    body("password").notEmpty().withMessage("La contraseña es requerida"),
];

/**
 * POST /api/auth/register
 * 
 * Registra un nuevo usuario en el sistema.
 * 1. Valida los datos de entrada.
 * 2. Verifica si el email ya existe.
 * 3. Crea el usuario con estado no verificado.
 * 4. Genera token de verificación y envía email.
 */
router.post("/register", registerValidation, async (req, res) => {
    try {
        // Validar los resultados de la validación
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                message: "Errores de validación",
                errors: errors.array(),
            });
        }

        const { email, password, nombre, apellido } = req.body;

        // Verificar si el usuario ya existe
        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return res.status(400).json({
                success: false,
                message: "El email ya está registrado",
            });
        }

        // Crear un nuevo usuario
        const user = new User({
            email,
            password,
            nombre,
            apellido: apellido || "",
            isEmailVerified: false, // Email no verificado inicialmente
        });

        // Generar token de verificación de email
        const verificationToken = uuidv4();
        user.emailVerificationToken = verificationToken;
        user.emailVerificationExpires = Date.now() + (Number(process.env.OTP_EXPIRATION_MINUTES) || 15) * 60 * 1000;

        // Guardar el usuario en la base de datos
        await user.save();

        // Construir URL de verificación usando la URL del backend (desarrollo o producción)
        const backendUrl = process.env.BACKEND_URL || `http://localhost:${process.env.PORT || 3001}`;
        const verifyUrl = `${backendUrl}/api/auth/verify-email/${verificationToken}`;

        // Enviar email de verificación
        try {
            await sendEmailVerification(user, verifyUrl);
        } catch (emailError) {
            console.error("Error enviando email de verificación:", emailError);
            // Si falla el envío del email, eliminar el usuario y devolver error
            await User.findByIdAndDelete(user._id);
            return res.status(500).json({
                success: false,
                message: "Error al enviar email de verificación. Por favor intenta de nuevo.",
            });
        }

        // Responder con éxito, SIN token (usuario debe verificar email primero)
        res.status(201).json({
            success: true,
            message: "Registro exitoso. Por favor verifica tu email para activar tu cuenta.",
            data: {
                email: user.email,
                nombre: user.nombre,
            },
        });
    } catch (error) {
        console.error("Error en registro:", error);
        res.status(500).json({
            success: false,
            message: "Error al registrar usuario",
            error: error.message,
        });
    }
});


// Ruta para iniciar sesión
router.post("/login", loginValidation, async (req, res) => {
    try {
        // Validar los resultados de la validación
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                message: "Errores de validación",
                errors: errors.array(),
            });
        }

        const { email, password } = req.body;

        // Buscar usuario por email y seleccionar la contraseña
        const user = await User.findOne({ email }).select("+password");

        // Verificar si el usuario existe
        if (!user) {
            return res.status(401).json({
                success: false,
                message: "Credenciales inválidas",
            });
        }

        // Comparar la contraseña proporcionada con la almacenada
        const isPasswordValid = await user.comparePassword(password);

        if (!isPasswordValid) {
            return res.status(401).json({
                success: false,
                message: "Credenciales inválidas",
            });
        }

        // Verificar que el email esté verificado
        if (!user.isEmailVerified) {
            return res.status(403).json({
                success: false,
                message: "Por favor verifica tu email antes de iniciar sesión. Revisa tu bandeja de entrada.",
                emailNotVerified: true,
            });
        }

        // Generar token de autenticación
        const token = generateToken(user._id);

        // Responder con éxito y los datos del usuario
        res.json({
            success: true,
            message: "Login exitoso",
            data: {
                user: {
                    id: user._id,
                    email: user.email,
                    nombre: user.nombre,
                    apellido: user.apellido,
                    isAdmin: user.isAdmin || false, // Asegurar que isAdmin se devuelva
                },
                token,
            },
        });
    } catch (error) {
        console.error("Error en login:", error);
        res.status(500).json({
            success: false,
            message: "Error al iniciar sesión",
            error: error.message,
        });
    }
});


// Ruta para obtener el perfil del usuario autenticado
router.get("/me", async (req, res) => {
    try {
        // Obtener el token del encabezado de autorización
        const authHeader = req.headers["authorization"];
        const token = authHeader && authHeader.split(" ")[1];

        if (!token) {
            return res.status(401).json({
                success: false,
                message: "Token no proporcionado",
            });
        }

        // Importar jsonwebtoken dinámicamente
        const jwt = await import("jsonwebtoken");
        // Verificar y decodificar el token
        const decoded = jwt.default.verify(token, process.env.JWT_SECRET);

        // Buscar el usuario por ID (excluyendo la contraseña)
        const user = await User.findById(decoded.userId).select("-password");

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "Usuario no encontrado",
            });
        }

        // Responder con los datos del usuario
        res.json({
            success: true,
            data: {
                user: {
                    id: user._id,
                    email: user.email,
                    nombre: user.nombre,
                    apellido: user.apellido,
                    isAdmin: user.isAdmin || false,
                },
            },
        });
    } catch (error) {
        // Manejar errores de token (expirado o inválido)
        if (error.name === "TokenExpiredError") {
            return res.status(401).json({
                success: false,
                message: "Token expirado",
            });
        }

        res.status(401).json({
            success: false,
            message: "Token inválido",
        });
    }
});

// Ruta para solicitar recuperación de contraseña
router.post("/forgot-password", async (req, res) => {
    try {
        const { email } = req.body;
        const user = await User.findOne({ email });

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "No existe un usuario con ese email",
            });
        }

        // Generar token de reset
        const resetToken = crypto.randomBytes(20).toString("hex");
        user.resetPasswordToken = crypto
            .createHash("sha256")
            .update(resetToken)
            .digest("hex");
        user.resetPasswordExpires = Date.now() + 10 * 60 * 1000; // 10 minutos

        await user.save();

        // Crear URL de reset
        const resetUrl = `${process.env.CLIENT_URL || "http://localhost:5173"}/reset-password/${resetToken}`;

        try {
            // Corregido: pasar el objeto user y la URL
            await sendPasswordResetEmail(user, resetUrl);
            res.json({
                success: true,
                message: "Email de recuperación enviado",
            });
        } catch (error) {
            user.resetPasswordToken = undefined;
            user.resetPasswordExpires = undefined;
            await user.save();
            return res.status(500).json({
                success: false,
                message: "Error al enviar el email",
            });
        }
    } catch (error) {
        console.error("Error en forgot-password:", error);
        res.status(500).json({
            success: false,
            message: "Error al procesar la solicitud",
            error: error.message,
        });
    }
});

// Ruta para verificar email con token
router.get("/verify-email/:token", async (req, res) => {
    try {
        const { token } = req.params;

        // Buscar usuario con este token que no haya expirado
        const user = await User.findOne({
            emailVerificationToken: token,
            emailVerificationExpires: { $gt: Date.now() },
        });

        if (!user) {
            // Token inválido o expirado
            const clientUrl = process.env.CLIENT_URL || "http://localhost:5173";
            return res.redirect(`${clientUrl}/verify-email?status=invalid`);
        }

        // Marcar email como verificado
        user.isEmailVerified = true;
        user.emailVerificationToken = undefined;
        user.emailVerificationExpires = undefined;
        await user.save();

        // Enviar email de bienvenida ahora que el usuario está verificado
        try {
            await sendWelcomeEmail(user);
        } catch (emailError) {
            console.error("Error enviando email de bienvenida:", emailError);
            // No fallar la verificación si el email de bienvenida falla
        }

        // Redirigir al frontend con éxito
        const clientUrl = process.env.CLIENT_URL || "http://localhost:5173";
        return res.redirect(
            `${clientUrl}/verify-email?status=success&email=${encodeURIComponent(user.email)}`
        );
    } catch (error) {
        console.error("Error en verify-email:", error);
        const clientUrl = process.env.CLIENT_URL || "http://localhost:5173";
        return res.redirect(`${clientUrl}/verify-email?status=error`);
    }
});

// Ruta para restablecer contraseña
router.post("/reset-password/:token", async (req, res) => {
    try {
        const resetPasswordToken = crypto
            .createHash("sha256")
            .update(req.params.token)
            .digest("hex");

        const user = await User.findOne({
            resetPasswordToken,
            resetPasswordExpires: { $gt: Date.now() },
        });

        if (!user) {
            return res.status(400).json({
                success: false,
                message: "Token inválido o expirado",
            });
        }

        // Establecer nueva contraseña
        user.password = req.body.password;
        user.resetPasswordToken = undefined;
        user.resetPasswordExpires = undefined;

        await user.save();

        res.json({
            success: true,
            message: "Contraseña restablecida exitosamente",
        });
    } catch (error) {
        console.error("Error en reset-password:", error);
        res.status(500).json({
            success: false,
            message: "Error al restablecer la contraseña",
            error: error.message,
        });
    }
});

export default router;
