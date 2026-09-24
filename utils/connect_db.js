const mongoose = require('mongoose');

// resolvers that refuse SRV queries can't expand an atlas "mongodb+srv" uri, so the
// lookup is pointed at a public one. It has to stay off the client bundle, which this
// module still reaches through the helpers in cyphers.
if (typeof window === "undefined") {
  const dns = require('dns');
  dns.setServers(['8.8.8.8', '8.8.4.4']);
}

const ConnectDB = async () => {
  if (mongoose.connections[0].readyState) return console.log("Success! Connection already exists\n");
  mongoose.set('strictQuery', false);
  try {
    console.log("Connecting to the database...\n");
    await mongoose.connect(process.env.NEXT_PUBLIC_MONGO_URI + process.env.NEXT_PUBLIC_DB_NAME + "?tls=true");
    console.log("Connected to the MongoDB successfully!\n");
  } catch (error) {
    console.error("Error connecting to MongoDB:", error);
  }
}
export const immutableCondition = (doc) => {
  const { _immutability } = doc.options;
  return !(_immutability && _immutability === "disable")
}
export default ConnectDB;