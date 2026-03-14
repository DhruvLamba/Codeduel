/**
 * 📚 DATABASE CONNECTION FILE
 * 
 * What is MongoDB?
 * ----------------
 * MongoDB is a "NoSQL" database - instead of tables with rows (like Excel),
 * it stores data as "documents" (like JSON objects).
 * 
 * Example of a User document:
 * {
 *   "_id": "abc123",
 *   "username": "coder1",
 *   "email": "coder1@email.com",
 *   "password": "hashedPassword123"
 * }
 * 
 * What is Mongoose?
 * -----------------
 * Mongoose is a library that makes working with MongoDB easier.
 * It lets us define "schemas" (templates) for our data.
 * 
 * Why a separate db.js file?
 * --------------------------
 * Separation of concerns - keeps our code organized.
 * If we need to change database settings, we only edit this file.
 */

const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    // mongoose.connect() returns a Promise
    // We use async/await to wait for the connection
    const conn = await mongoose.connect(process.env.MONGO_URI);
    
    console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`❌ MongoDB Error: ${error.message}`);
    // Exit the process with failure code (1)
    process.exit(1);
  }
};

// Export the function so other files can use it
module.exports = connectDB;
