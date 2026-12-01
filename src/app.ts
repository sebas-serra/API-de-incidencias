import express, { type Request, type Response } from 'express';
import incidentRouter from "./routes/incident.routes.js";
import { errorHandler } from "./middlewares/error.middleware.js";

const app = express();

app.use(express.json());

app.get('/health', (_req: Request, res: Response): void => {
  res.status(200).json({ status: 'ok' });
});

app.use("/api/v1/incidents", incidentRouter);

// El middleware de errores siempre va el último
app.use(errorHandler);

export default app;
