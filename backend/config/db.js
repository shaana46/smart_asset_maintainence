const mongoose = require("mongoose");

async function connectDB() {
  const uri = process.env.MONGO_URI;
  if (!uri) {
    throw new Error("MONGO_URI is not set in environment variables");
  }
  mongoose.set("strictQuery", true);
  await mongoose.connect(uri);
  console.log("[db] connected to MongoDB");
}

module.exports = connectDB;















//  Done. Demo login credentials (all use password: Password123!):
//   platform_manager     platformmanager@demo.novalearn.com
//   maintenance_admin    maintenanceadmin@demo.novalearn.com
//   operations_manager   opsmanager@demo.novalearn.com
//   technician           technician1@demo.novalearn.com
//   technician           technician2@demo.novalearn.com
//   vendor               vendor@demo.novalearn.com
//   instructor           instructor@demo.novalearn.com
//   content_team         contentteam@demo.novalearn.com
//   mentor               mentor@demo.novalearn.com
//   enterprise_client    enterpriseclient@demo.novalearn.com
//   learner              learner1@demo.novalearn.com
//   learner              learner2@demo.novalearn.com
