import { connectMongoDB } from "./db/mongodb.js";
import { Room } from "./models/Room.js";
import dotenv from "dotenv";

dotenv.config();

async function checkRooms() {
    await connectMongoDB();
    const rooms = await Room.find({ isDeleted: { $ne: true } }).limit(5);
    console.log("Current Rooms:", JSON.stringify(rooms, null, 2));
    process.exit(0);
}

checkRooms();
