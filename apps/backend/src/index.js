import app from "./app.js";
import { initializeRepository } from "./lib/repository.js";

await initializeRepository();

export default app;
