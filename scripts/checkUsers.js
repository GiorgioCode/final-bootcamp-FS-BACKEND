import mongoose from "mongoose";
import dotenv from "dotenv";
import User from "../models/User.js";

dotenv.config({ path: "./.env" });

/**
 * Script de diagnóstico para verificar el estado de los usuarios
 */
const checkUsers = async () => {
    try {
        await mongoose.connect(process.env.MONGODB_URI);
        console.log("✅ Conectado a MongoDB\n");

        // Obtener todos los usuarios
        const allUsers = await User.find({}).select("email isEmailVerified createdAt");

        console.log(`📊 Total de usuarios: ${allUsers.length}\n`);

        // Agrupar por estado de verificación
        const verified = allUsers.filter(u => u.isEmailVerified);
        const unverified = allUsers.filter(u => !u.isEmailVerified);

        console.log(`✅ Verificados: ${verified.length}`);
        console.log(`❌ No verificados: ${unverified.length}\n`);

        if (unverified.length > 0) {
            console.log("Usuarios no verificados:");
            unverified.forEach(user => {
                console.log(`  - ${user.email} (Creado: ${user.createdAt})`);
            });
        }

        console.log("\n--- Listado completo de usuarios ---");
        allUsers.forEach(user => {
            const status = user.isEmailVerified ? "✅" : "❌";
            console.log(`${status} ${user.email} (Verificado: ${user.isEmailVerified})`);
        });

        process.exit(0);
    } catch (error) {
        console.error("❌ Error:", error);
        process.exit(1);
    }
};

checkUsers();
