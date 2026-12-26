import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { env } from './config/env.js';
import { errorHandler } from './middleware/errorHandler.js';
import { notFound } from './middleware/notFound.js';
import authRoutes from './routes/auth.routes.js';
import billsRoutes from './routes/bills.routes.js';
import walletRoutes from './routes/wallet.routes.js';

const app = express();

app.use(helmet());
app.use(cors({ origin: env.corsOrigins }));
app.use('/api/bills/bulk', express.json({ limit: '1mb' }));
app.use(express.json({ limit: '10kb' }));

app.get('/health', (_req, res) => {
  res.status(200).json({ status: 'ok' });
});

app.use('/api/auth', authRoutes);
app.use('/api/bills', billsRoutes);
app.use('/api/wallets', walletRoutes);
app.use(notFound);
app.use(errorHandler);

export default app;