import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import morgan from 'morgan';
import config from './config.js';
import apiRouter from './routes/index.js';
import healthRouter from './routes/health.route.js';
import { notFoundHandler, errorHandler } from './middlewares/errorHandlers.js';
import authRoutes from './routes/auth.route.js';
import { itemRoutes } from './routes/item.route.js';
import {customerRoute} from "./routes/customer.route.js";
import {cartRoutes} from "./routes/cart.route.js";
import {orderRoutes} from "./routes/order.route.js";
import scanRoutes from "./routes/scan.route.js";
import { analysisRoutes } from "./routes/analysis.route.js";



export function createApp() {
  const app = express();

  // Security headers
  app.use(helmet());

  // CORS
  app.use(
    cors({
      origin: "http://localhost:8080" || config.CORS_ORIGIN,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
      credentials: true,
    })
  );
  // Logging
  if (config.NODE_ENV !== 'test') {
    app.use(morgan('combined'));
  }

  // Body parsing
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // Health check
  app.use('/health', healthRouter);

  // API routes
  app.use(`/api/${config.API_VERSION}`, apiRouter);

  // mount auth routes
  app.use("/api/auth", authRoutes);

  // mount item routes
  app.use("/api/items", itemRoutes);

  // mount customer routes
  app.use("/api/customer", customerRoute);

  // mount cart routes
  app.use("/api/cart", cartRoutes);

  // mount order routes
  app.use("/api/orders", orderRoutes);

  app.use("/api/scans", scanRoutes);

  // mount analysis routes
  app.use("/api/analysis", analysisRoutes);

  // Error handling
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
