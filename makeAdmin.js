import mongoose from "mongoose";
import dotenv from "dotenv";
import User from "./models/User.js";
import connectDB from "./config/database.js";

dotenv.config();

const makeUserAdmin = async () => {
    try {
        await connectDB();

        const email = "xxx@xxxx.com";
        const user = await User.findOne({ email });

        if (!user) {
            console.log(`Usuario ${email} no encontrado.`);
            process.exit(1);
        }

        user.isAdmin = true;
        await user.save();

        console.log(`Usuario ${email} actualizado a ADMIN.`);
        process.exit(0);
    } catch (error) {
        console.error("Error:", error);
        process.exit(1);
    }
};

makeUserAdmin();
