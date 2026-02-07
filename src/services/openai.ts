import OpenAI from 'openai';
import dotenv from 'dotenv';
import fs from 'fs/promises';
import ValidationService from './validation';
import type { ProcessedSolution } from './validation';

dotenv.config();

let openai: OpenAI | null = null;
let language = process.env.LANGUAGE || 'Python';

interface Config {
  apiKey: string;
  language: string;
}

function updateConfig(config: Config) {
  // Validate API key format
  const apiKeyValidation = ValidationService.validateApiKey(config.apiKey);
  if (!apiKeyValidation.valid) {
    throw new Error(apiKeyValidation.error || 'Invalid API key');
  }

  // Validate language
  const languageValidation = ValidationService.validateLanguage(
    config.language
  );
  if (!languageValidation.valid) {
    throw new Error(languageValidation.error || 'Invalid language');
  }

  try {
    openai = new OpenAI({
      apiKey: config.apiKey.trim(),
    });
    language = config.language || 'Python';
  } catch (error) {
    console.error('Error initializing OpenAI client:', error);
    throw error;
  }
}

// Initialize with environment variables if available
if (process.env.OPENAI_API_KEY) {
  try {
    updateConfig({
      apiKey: process.env.OPENAI_API_KEY,
      language: process.env.LANGUAGE || 'Python',
    });
  } catch (error) {
    console.error(
      'Error initializing OpenAI with environment variables:',
      error
    );
  }
}

type MessageContent =
  | { type: 'text'; text: string }
  | { type: 'image_url'; image_url: { url: string } };

export async function processScreenshots(
  screenshots: { path: string }[]
): Promise<ProcessedSolution> {
  if (!openai) {
    throw new Error(
      'OpenAI client not initialized. Please configure API key first. Click CTRL/CMD + P to open settings and set the API key.'
    );
  }

  try {
    // Validate screenshots before processing
    if (screenshots.length === 0) {
      throw new Error('No screenshots provided for processing');
    }

    if (screenshots.length > 4) {
      throw new Error(
        `Too many screenshots. Maximum is 4, provided: ${screenshots.length}`
      );
    }

    const messages = [
      {
        role: 'system' as const,
        content: `You are an expert coding interview assistant. Analyze the coding question from the screenshots and provide a solution in ${language}.
                 Return the response in the following JSON format:
                 {
                   "approach": "Detailed approach to solve the problem on how are we solving the problem, that the interviewee will speak out loud and in easy explainatory words",
                   "code": "The complete solution code",
                   "timeComplexity": "Big O analysis of time complexity with the reason",
                   "spaceComplexity": "Big O analysis of space complexity with the reason"
                 }`,
      },
      {
        role: 'user' as const,
        content: [
          {
            type: 'text',
            text: 'Here is a coding interview question. Please analyze and provide a solution.',
          } as MessageContent,
        ],
      },
    ];

    // Add screenshots as image URLs with validation
    for (const screenshot of screenshots) {
      try {
        const buffer = await fs.readFile(screenshot.path);

        // Validate image before adding
        const validation = ValidationService.validateImageBuffer(
          buffer,
          'image/png'
        );
        if (!validation.valid) {
          throw new Error(`Invalid image: ${validation.error}`);
        }

        const base64Image = buffer.toString('base64');
        messages.push({
          role: 'user' as const,
          content: [
            {
              type: 'image_url',
              image_url: {
                url: `data:image/png;base64,${base64Image}`,
              },
            } as MessageContent,
          ],
        });
      } catch (error) {
        console.error(`Error processing screenshot ${screenshot.path}:`, error);
        throw new Error(
          `Failed to process one or more screenshots: ${error instanceof Error ? error.message : 'Unknown error'}`
        );
      }
    }

    // Get response from OpenAI
    const response = await openai.chat.completions.create({
      model: 'gpt-4o',
      messages: messages as any,
      max_tokens: 2000,
      temperature: 0.7,
      response_format: { type: 'json_object' },
    });

    const content = response.choices[0].message.content || '{}';

    // Validate and sanitize OpenAI response
    const validation = ValidationService.validateOpenAiResponse(content);
    if (!validation.valid) {
      throw new Error(validation.error);
    }

    return validation.data!;
  } catch (error) {
    console.error('Error processing screenshots:', error);
    throw error;
  }
}

export default {
  processScreenshots,
  updateConfig,
};
