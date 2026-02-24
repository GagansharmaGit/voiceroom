import { connectMongoDB } from "./db/mongodb.js";
import { User } from "./models/User.js";
import dotenv from "dotenv";

dotenv.config();

async function checkUsers() {
    await connectMongoDB();
    const users = await User.find().select("name email provider").sort({ createdAt: -1 }).limit(10);
    console.log("Recent Users:", JSON.stringify(users, null, 2));
    process.exit(0);
}

checkUsers();
