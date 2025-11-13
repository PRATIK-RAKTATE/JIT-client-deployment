import mongoose from 'mongoose';
import logger from '../utils/logger.js';
import config from '../config.js';

export const connectDB = async () => {
    try {
        const conn = await mongoose.connect(config.MONGO_URI, {
            serverSelectionTimeoutMS: 5000, // fails fast if mongo unreachable
        });
        logger.info(`MongoDB Connected: ${conn.connection.host}`);
    } catch (err) {
        logger.error(`MongoDB connection error: ${err.message}`);
        process.exit(1);
    }
};