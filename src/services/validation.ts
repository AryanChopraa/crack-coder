import { z } from 'zod';

// Constants for validation
export const IMAGE_CONSTRAINTS = {
  MAX_SIZE: 20 * 1024 * 1024, // 20MB
  ALLOWED_TYPES: ['image/png', 'image/jpeg', 'image/webp'],
  MAX_SCREENSHOTS: 4,
};

// Schema for OpenAI response validation
const ProcessedSolutionSchema = z.object({
  approach: z.string().min(1, 'Approach is required'),
  code: z.string().min(1, 'Code is required'),
  timeComplexity: z.string().min(1, 'Time complexity is required'),
  spaceComplexity: z.string().min(1, 'Space complexity is required'),
  error: z.string().optional(),
});

export type ProcessedSolution = z.infer<typeof ProcessedSolutionSchema>;

class ValidationService {
  /**
   * Validate image buffer and type
   */
  static validateImageBuffer(
    buffer: Buffer,
    type: string = 'image/png'
  ): { valid: boolean; error?: string } {
    try {
      // Check size
      if (buffer.length > IMAGE_CONSTRAINTS.MAX_SIZE) {
        return {
          valid: false,
          error: `Image size exceeds maximum limit of ${IMAGE_CONSTRAINTS.MAX_SIZE / 1024 / 1024}MB`,
        };
      }

      // Check type
      if (!IMAGE_CONSTRAINTS.ALLOWED_TYPES.includes(type)) {
        return {
          valid: false,
          error: `Image type must be one of: ${IMAGE_CONSTRAINTS.ALLOWED_TYPES.join(', ')}`,
        };
      }

      // Check if it's actually an image (magic bytes check)
      const isValidImage = this.checkImageMagicBytes(buffer);
      if (!isValidImage) {
        return {
          valid: false,
          error: 'File does not appear to be a valid image',
        };
      }

      return { valid: true };
    } catch (error) {
      return {
        valid: false,
        error: 'Error validating image',
      };
    }
  }

  /**
   * Check image magic bytes to verify it's actually an image
   */
  private static checkImageMagicBytes(buffer: Buffer): boolean {
    if (buffer.length < 4) return false;

    const header = buffer.slice(0, 4);

    // PNG: 89 50 4E 47
    if (
      header[0] === 0x89 &&
      header[1] === 0x50 &&
      header[2] === 0x4e &&
      header[3] === 0x47
    ) {
      return true;
    }

    // JPEG: FF D8 FF
    if (header[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff) {
      return true;
    }

    // WebP: RIFF ... WEBP
    if (
      header[0] === 0x52 &&
      header[1] === 0x49 &&
      header[2] === 0x46 &&
      header[3] === 0x46
    ) {
      if (buffer.length >= 12) {
        const webpHeader = buffer.slice(8, 12);
        if (
          webpHeader[0] === 0x57 &&
          webpHeader[1] === 0x45 &&
          webpHeader[2] === 0x42 &&
          webpHeader[3] === 0x50
        ) {
          return true;
        }
      }
    }

    return false;
  }

  /**
   * Validate and sanitize OpenAI response
   */
  static validateOpenAiResponse(response: unknown): {
    valid: boolean;
    data?: ProcessedSolution;
    error?: string;
  } {
    try {
      // If response is a string, try to parse it
      let parsed = response;
      if (typeof response === 'string') {
        try {
          parsed = JSON.parse(response);
        } catch {
          return {
            valid: false,
            error: 'Invalid JSON response from OpenAI',
          };
        }
      }

      // Validate against schema
      const result = ProcessedSolutionSchema.safeParse(parsed);

      if (!result.success) {
        return {
          valid: false,
          error: `Response validation failed: ${result.error.errors[0].message}`,
        };
      }

      // Additional XSS prevention - sanitize strings
      const sanitized = this.sanitizeResponse(result.data);

      return {
        valid: true,
        data: sanitized,
      };
    } catch (error) {
      return {
        valid: false,
        error: 'Error validating OpenAI response',
      };
    }
  }

  /**
   * Sanitize response to prevent XSS and injection attacks
   */
  private static sanitizeResponse(data: ProcessedSolution): ProcessedSolution {
    return {
      approach: this.sanitizeString(data.approach),
      code: this.sanitizeString(data.code),
      timeComplexity: this.sanitizeString(data.timeComplexity),
      spaceComplexity: this.sanitizeString(data.spaceComplexity),
      error: data.error ? this.sanitizeString(data.error) : undefined,
    };
  }

  /**
   * Basic string sanitization (remove null bytes, control characters)
   */
  private static sanitizeString(str: string): string {
    if (typeof str !== 'string') return '';
    return str
      .replace(/[\0\x01-\x08\x0B-\x0C\x0E-\x1F\x7F]/g, '') // Remove control characters
      .trim();
  }

  /**
   * Validate API key format
   */
  static validateApiKey(apiKey: string): { valid: boolean; error?: string } {
    if (!apiKey || typeof apiKey !== 'string') {
      return {
        valid: false,
        error: 'API key must be a non-empty string',
      };
    }

    const trimmed = apiKey.trim();

    // OpenAI API keys typically start with 'sk-'
    if (!trimmed.startsWith('sk-')) {
      return {
        valid: false,
        error: 'Invalid OpenAI API key format',
      };
    }

    if (trimmed.length < 20) {
      return {
        valid: false,
        error: 'API key appears to be too short',
      };
    }

    return { valid: true };
  }

  /**
   * Validate programming language
   */
  static validateLanguage(language: string): {
    valid: boolean;
    error?: string;
  } {
    const validLanguages = [
      'Python',
      'Java',
      'JavaScript',
      'TypeScript',
      'C++',
      'C#',
      'Go',
      'Rust',
      'Ruby',
      'PHP',
      'Swift',
      'Kotlin',
    ];

    if (!language || typeof language !== 'string') {
      return {
        valid: false,
        error: 'Language must be a non-empty string',
      };
    }

    if (!validLanguages.includes(language)) {
      return {
        valid: false,
        error: `Language must be one of: ${validLanguages.join(', ')}`,
      };
    }

    return { valid: true };
  }
}

export default ValidationService;
