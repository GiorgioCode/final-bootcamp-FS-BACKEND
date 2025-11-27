import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const userSchema = new mongoose.Schema(
    {
        email: {
            type: String,
            required: [true, "El email es requerido"],
            unique: true, // El email debe ser único
            lowercase: true, // Guardar en minúsculas
            trim: true, // Eliminar espacios al inicio y final
            match: [
                /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/,
                "Por favor ingrese un email válido",
            ],
        },
        password: {
            type: String,
            required: [true, "La contraseña es requerida"],
            minlength: [6, "La contraseña debe tener al menos 6 caracteres"], // Longitud mínima de 6 caracteres
            select: false, // No seleccionar la contraseña por defecto en las consultas
        },
        nombre: {
            type: String,
            required: [true, "El nombre es requerido"], // Campo obligatorio
            trim: true, // Eliminar espacios al inicio y final
        },
        apellido: {
            type: String,
            trim: true, // Eliminar espacios al inicio y final
        },
        isAdmin: {
            type: Boolean,
            default: false, // Por defecto no es administrador
        },
        isEmailVerified: {
            type: Boolean,
            default: false, // Por defecto el email no está verificado
        },
        emailVerificationToken: String, // Token para verificación de email
        emailVerificationExpires: Date, // Fecha de expiración del token de verificación
        resetPasswordToken: String, // Token para recuperación de contraseña
        resetPasswordExpires: Date, // Fecha de expiración del token
    },
    {
        timestamps: true, // Agregar campos createdAt y updatedAt automáticamente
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
