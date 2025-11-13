import config  from '../config.js';
import logger from '../utils/logger.js';

export function notFoundHandler(_req, res) {
    res.status(404).json({ message: 'Not found' })
}

export function errorHandler(err, _req, res, _next) {
    logger.error(err.stack);
    res.status(500).json({
        message: 'Internal serer error',
        ...(config.NODE_ENV === 'development' && { error: err })
    });
}