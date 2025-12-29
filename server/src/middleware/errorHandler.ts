import { Request, Response, NextFunction } from 'express';

export interface ApiError extends Error {
  statusCode?: number;
  details?: string[];
}

export function errorHandler(
  err: ApiError,
  req: Request,
  res: Response,
  next: NextFunction
): void {
  console.error('Error:', err);

  const statusCode = err.statusCode || 500;
  const message = err.message || 'Internal server error';

  res.status(statusCode).json({
    success: false,
    error: message,
    details: err.details
  });
}

export function notFoundHandler(req: Request, res: Response): void {
  res.status(404).json({
    success: false,
    error: 'Endpoint not found'
  });
}

export class ValidationError extends Error implements ApiError {
  statusCode = 400;
  details: string[];

  constructor(message: string, details: string[] = []) {
    super(message);
    this.name = 'ValidationError';
    this.details = details;
  }
}

export class ApiKeyError extends Error implements ApiError {
  statusCode = 500;

  constructor() {
    super('API key not configured');
    this.name = 'ApiKeyError';
  }
}

export class ImageGenerationError extends Error implements ApiError {
  statusCode = 502;

  constructor(message: string) {
    super(`Image generation failed: ${message}`);
    this.name = 'ImageGenerationError';
  }
}

export class TimeoutError extends Error implements ApiError {
  statusCode = 504;

  constructor() {
    super('Request timeout, please retry');
    this.name = 'TimeoutError';
  }
}
