export function notFoundHandler(req, res) {
  res.status(404).json({
    error: 'Not Found',
    message: `Route ${req.method} ${req.originalUrl} does not exist.`,
  });
}

export function errorHandler(error, _req, res, _next) {
  if (res.headersSent) return;
  const status = Number(error.status || error.statusCode) ||
    (error.code === 'LIMIT_FILE_SIZE' ? 413 : error.code?.startsWith('LIMIT_') ? 400 : 500);
  if (status >= 500) console.error('[FuelGuard API Error]', error);
  res.status(status).json({
    error: status >= 500 ? 'Internal Server Error' : 'Request Error',
    message: status >= 500 && process.env.NODE_ENV === 'production'
      ? 'The request could not be completed.'
      : error.message || 'The request could not be completed.',
  });
}
