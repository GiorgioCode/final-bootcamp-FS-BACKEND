import mongoose from "mongoose";
import bcrypt from "bcryptjs";

/**
 * Esquema de Usuario (User).
 * 
 * Representa a un usuario registrado en la plataforma.
 * Incluye funcionalidades de seguridad como hasheo de contraseñas.
 * Campos principales:
 * - email: Identificador único.
 * - password: Contraseña encriptada.
 * - isAdmin: Rol de administrador.
 * - isEmailVerified: Estado de verificación de correo.
 */
const userSchema = new mongoose.Schema(
    {
        email: {
            type: String,
            required: [true, "El email es requerido"],
            unique: true, // El email debe ser único en la BD
            lowercase: true, // Normalizar a minúsculas
            trim: true, // Eliminar espacios
            match: [
                /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/,
                "Por favor ingrese un email válido",
            ],
        },
        password: {
            type: String,
            required: [true, "La contraseña es requerida"],
            minlength: [6, "La contraseña debe tener al menos 6 caracteres"],
            select: false, // Por seguridad, no devolver la contraseña en consultas por defecto
        },
        nombre: {
            type: String,
            required: [true, "El nombre es requerido"],
            trim: true,
        },
        apellido: {
            type: String,
            trim: true,
        },
        isAdmin: {
            type: Boolean,
            default: false, // Por defecto es usuario normal
        },
        isEmailVerified: {
            type: Boolean,
            default: false, // Requiere verificación por email
        },
        // Campos para gestión de tokens (verificación y recuperación)
        emailVerificationToken: String,
        emailVerificationExpires: Date,
        resetPasswordToken: String,
        resetPasswordExpires: Date,
    },
    {
        timestamps: true, // createdAt y updatedAt
    }
);


// Middleware pre-save para hashear la contraseña antes de guardar
userSchema.pre("save", async function (next) {

    // Si la contraseña no ha sido modificada, continuar
    if (!this.isModified("password")) {
        return next();
    }

    try {
        // Generar un salt de 10 rondas
        const salt = await bcrypt.genSalt(10);
        // Hashear la contraseña con el salt
        this.password = await bcrypt.hash(this.password, salt);
        next();
    } catch (error) {
        next(error);
    }
});


// Método para comparar contraseñas
userSchema.methods.comparePassword = async function (candidatePassword) {
    // Comparar la contraseña ingresada con la hasheada en la BD
    return await bcrypt.compare(candidatePassword, this.password);
};


// Método toJSON para excluir la contraseña al devolver el objeto usuario
userSchema.methods.toJSON = function () {
    const userObject = this.toObject();
    delete userObject.password; // Eliminar el campo password
    return userObject;
};

// Exportar el modelo de Usuario
const User = mongoose.model("User", userSchema);

export default User;
