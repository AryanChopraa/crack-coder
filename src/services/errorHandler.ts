/**
 * Error handling utility service for secure error management
 * - Logs detailed errors internally
 * - Exposes safe user-friendly messages
 */

export enum ErrorSeverity {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  CRITICAL = 'critical',
}

export interface AppError {
  code: string;
  userMessage: string;
  technicalMessage: string;
  severity: ErrorSeverity;
  timestamp: number;
}

class ErrorHandler {
  private errorLog: AppError[] = [];
  private readonly MAX_LOGS = 100;

  /**
   * Handle and log errors safely
   */
  handle(error: unknown, context: string): AppError {
    const appError = this.createAppError(error, context);
    this.logError(appError);
    return appError;
  }

  /**
   * Create a standardized AppError from various error types
   */
  private createAppError(error: unknown, context: string): AppError {
    const timestamp = Date.now();

    if (error instanceof Error) {
      return {
        code: 'ERROR_' + error.name.toUpperCase(),
        userMessage: this.getUserMessage(error),
        technicalMessage: `[${context}] ${error.message}\n${error.stack || ''}`,
        severity: this.getSeverity(error),
        timestamp,
      };
    }

    if (typeof error === 'string') {
      return {
        code: 'ERROR_STRING',
        userMessage: 'An unexpected error occurred. Please try again.',
        technicalMessage: `[${context}] ${error}`,
        severity: ErrorSeverity.MEDIUM,
        timestamp,
      };
    }

    return {
      code: 'ERROR_UNKNOWN',
      userMessage: 'An unexpected error occurred. Please try again.',
      technicalMessage: `[${context}] ${JSON.stringify(error)}`,
      severity: ErrorSeverity.MEDIUM,
      timestamp,
    };
  }

  /**
   * Get user-friendly error messages (no technical details)
   */
  private getUserMessage(error: Error): string {
    const message = error.message.toLowerCase();

    // API Key errors
    if (
      message.includes('api key') ||
      message.includes('401') ||
      message.includes('unauthorized')
    ) {
      return 'Invalid API key. Please check your settings.';
    }

    // Rate limiting
    if (message.includes('429') || message.includes('rate limit')) {
      return 'Too many requests. Please wait a moment and try again.';
    }

    // Network errors
    if (
      message.includes('network') ||
      message.includes('econnrefused') ||
      message.includes('timeout')
    ) {
      return 'Network connection error. Please check your internet connection.';
    }

    // File/permission errors
    if (message.includes('eacces') || message.includes('permission denied')) {
      return 'Permission denied. The app needs access to perform this action.';
    }

    // Image processing errors
    if (message.includes('image') || message.includes('screenshot')) {
      return 'Error processing image. Please ensure the image is valid.';
    }

    // JSON/parsing errors
    if (message.includes('json')) {
      return 'Invalid response received. Please try again.';
    }

    // Default message
    return 'An error occurred. Please try again or contact support.';
  }

  /**
   * Determine error severity
   */
  private getSeverity(error: Error): ErrorSeverity {
    const message = error.message.toLowerCase();

    if (message.includes('critical') || message.includes('fatal')) {
      return ErrorSeverity.CRITICAL;
    }

    if (message.includes('api key') || message.includes('unauthorized')) {
      return ErrorSeverity.HIGH;
    }

    if (message.includes('timeout') || message.includes('network')) {
      return ErrorSeverity.MEDIUM;
    }

    return ErrorSeverity.LOW;
  }

  /**
   * Log error with rotating storage
   */
  private logError(error: AppError): void {
    this.errorLog.push(error);

    // Keep only recent errors
    if (this.errorLog.length > this.MAX_LOGS) {
      this.errorLog.shift();
    }

    // Log to console in development
    if (process.env.NODE_ENV === 'development') {
      console.error(`[${error.code}] ${error.technicalMessage}`);
    }
  }

  /**
   * Get recent errors (for debugging)
   */
  getRecentErrors(limit: number = 10): AppError[] {
    return this.errorLog.slice(-limit);
  }

  /**
   * Clear error log
   */
  clearLogs(): void {
    this.errorLog = [];
  }
}

export default new ErrorHandler();
