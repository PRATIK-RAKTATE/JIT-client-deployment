import pino from 'pino';
import config  from '../config.js';

const logger = pino({
    level: config.NODE_ENV === 'development' ? 'debug' : 'info',
    transport: config.NODE_ENV === 'development'
    ? { target: 'pino-pretty' }
    : undefined
});

export default logger;