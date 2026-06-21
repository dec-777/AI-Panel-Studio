import express from "express";
import cors from "cors";
import { createDiscussionRoutes } from "./interfaces/http/routes/discussion_routes.js";

const app = express();
const PORT = process.env.API_PORT || 3000;

app.use(cors());
app.use(express.json());
app.use("/api", createDiscussionRoutes());

app.listen(PORT, () => {
  console.log(`🎙️  AI Panel Studio API running at http://localhost:${PORT}`);
});
