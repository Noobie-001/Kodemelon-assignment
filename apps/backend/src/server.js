import app from "./app.js";
import env from "./config/env.js";
import { initializeRepository } from "./lib/repository.js";

await initializeRepository();

app.listen(env.port, () => {
  console.log(`CRM backend listening on http://localhost:${env.port}`);
});
