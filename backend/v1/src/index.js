import * as http from 'http';
import { createApp } from './app.js';
import config  from './config.js';
import logger from './utils/logger.js';
import { connectDB } from './config/db.config.js';


const app = createApp();
const server = http.createServer(app);

await connectDB();

server.listen(config.PORT, () => {
    logger.info(`Listening on the port [${config.PORT}] and [${config.NODE_ENV}]`);
});

// Gracefull shutdown
const shutdown = () => {
    logger.info(`Shutdown signal recieved, closing server...`);
    server.close(err => {
        if (err) {
            logger.error(`Error in closing server `, err);
            process.exit(1);
        }
        logger.info(`server closed cleanly`);
        process.exit(0);
    });
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown)