import mongoose from "mongoose";
import {MONGO_DB_URI, PORT} from "./config";
import {createServer} from "./server";

const {server} = createServer();

mongoose.connect(MONGO_DB_URI, {
    useNewUrlParser: true,
    useUnifiedTopology: true,
    useFindAndModify: false,
    useCreateIndex: true,
})
    .then(() => {
        console.log("MongoDB connected");
        server.listen(PORT, () => console.log(`Study cards backend listening on port ${PORT}`));
    })
    .catch(e => {
        console.error("MongoDB connection error:", e.message);
        process.exit(1);
    });

process.on("unhandledRejection", reason => {
    console.error("Unhandled rejection:", reason);
});
