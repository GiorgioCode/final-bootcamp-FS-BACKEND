import mongoose from "mongoose";
import dotenv from "dotenv";

// Cargar variables de entorno
dotenv.config({ path: "./.env" });

/**
 * Script de Verificación de Usuarios Legacy (verifyLegacyUsers).
 * 
 * Script especial para verificar usuarios antiguos que no cumplen con las validaciones
 * actuales del esquema de Mongoose.
 * Utiliza `updateOne` directo de MongoDB para evitar errores de validación.
 */
const verifyLegacyUsers = async () => {
    try {
        // Conectar a MongoDB
        await mongoose.connect(process.env.MONGODB_URI);
        console.log("✅ Conectado a MongoDB\n");

        // Acceder directamente a la colección de usuarios (sin validaciones de Mongoose)
        const db = mongoose.connection.db;
        const usersCollection = db.collection('users');

        // Buscar usuarios no verificados
        const unverifiedUsers = await usersCollection.find({
            $or: [
                { isEmailVerified: false },
                { isEmailVerified: { $exists: false } }
            ]
        }).toArray();

        console.log(`📊 Usuarios sin verificar encontrados: ${unverifiedUsers.length}\n`);

        if (unverifiedUsers.length === 0) {
            console.log("✨ Todos los usuarios ya están verificados.");
            await mongoose.connection.close();
            process.exit(0);
        }

        console.log("Verificando usuarios...\n");

        // Actualizar cada usuario sin pasar por validaciones
        let successCount = 0;
        for (const user of unverifiedUsers) {
            try {
                await usersCollection.updateOne(
                    { _id: user._id },
                    {
                        $set: { isEmailVerified: true },
                        $unset: {
                            emailVerificationToken: "",
                            emailVerificationExpires: ""
                        }
                    }
                );
                successCount++;
                console.log(`  ✅ ${user.email || user._id} - Verificado`);
            } catch (error) {
                console.log(`  ❌ ${user.email || user._id} - Error: ${error.message}`);
            }
        }

        console.log(`\n🎉 Proceso completado!`);
        console.log(`   ${successCount} de ${unverifiedUsers.length} usuarios actualizados exitosamente.\n`);

        await mongoose.connection.close();
        process.exit(0);
    } catch (error) {
        console.error("❌ Error al verificar usuarios:", error);
        process.exit(1);
    }
};

// Ejecutar el script
verifyLegacyUsers();
