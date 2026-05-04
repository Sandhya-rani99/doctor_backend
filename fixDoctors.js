// fixDoctors.js
import mongoose from "mongoose";
import doctorModel from "./models/doctorModel.js"; // make sure this path is correct

// Your MongoDB Atlas connection string
const MONGO_URI = "mongodb+srv://sandhyarani2022_db_user:7NSlzF9G7sY86LRn@cluster0.vn5w3we.mongodb.net/Doctor";

const fixDoctors = async () => {
  try {
    // Connect to MongoDB
    await mongoose.connect(MONGO_URI);
    console.log("✅ Connected to MongoDB");

    // Update all doctors to have available: true
    const result = await doctorModel.updateMany({}, { available: true });
    console.log(`✅ Doctors updated: ${result.modifiedCount}`);

    process.exit();
  } catch (error) {
    console.error("❌ Error updating doctors:", error);
    process.exit(1);
  }
};

fixDoctors();