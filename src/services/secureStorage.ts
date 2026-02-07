import keytar from 'keytar';
import Store from 'electron-store';
import { z } from 'zod';

const SERVICE_NAME = 'CrackCoder';
const ACCOUNT_NAME = 'openai-api-key';

// Schema validation for config
const ConfigSchema = z.object({
  apiKey: z.string().min(1, 'API key is required'),
  language: z.string().min(1, 'Language is required'),
  timestamp: z.number().optional(),
});

type ConfigType = z.infer<typeof ConfigSchema>;

class SecureStorage {
  private store: Store;

  constructor() {
    // Initialize electron-store with encryption for metadata
    this.store = new Store({
      name: 'crackcoder-config',
      encryptionKey: this.getEncryptionKey(),
    });
  }

  /**
   * Generate a deterministic encryption key from machine info
   * This provides basic encryption without requiring user input
   */
  private getEncryptionKey(): string {
    const baseKey = 'crackcoder-secure-v1';
    // In production, consider using machine-specific identifiers
    return baseKey;
  }

  /**
   * Save API Key securely using system keychain
   */
  async saveApiKey(apiKey: string): Promise<void> {
    try {
      if (!apiKey || apiKey.trim().length === 0) {
        throw new Error('API key cannot be empty');
      }

      // Save to system keychain (more secure)
      await keytar.setPassword(SERVICE_NAME, ACCOUNT_NAME, apiKey.trim());
    } catch (error) {
      console.error('Error saving API key to keychain:', error);
      throw new Error('Failed to save API key securely');
    }
  }

  /**
   * Retrieve API Key from system keychain
   */
  async getApiKey(): Promise<string | null> {
    try {
      const password = await keytar.getPassword(SERVICE_NAME, ACCOUNT_NAME);
      return password || null;
    } catch (error) {
      console.error('Error retrieving API key from keychain:', error);
      return null;
    }
  }

  /**
   * Remove API Key from system keychain
   */
  async removeApiKey(): Promise<void> {
    try {
      await keytar.deletePassword(SERVICE_NAME, ACCOUNT_NAME);
    } catch (error) {
      console.error('Error removing API key from keychain:', error);
    }
  }

  /**
   * Save language preference (non-sensitive)
   */
  saveLanguage(language: string): void {
    try {
      if (!language || language.trim().length === 0) {
        throw new Error('Language cannot be empty');
      }
      this.store.set('language', language.trim());
    } catch (error) {
      console.error('Error saving language:', error);
      throw error;
    }
  }

  /**
   * Get language preference
   */
  getLanguage(): string {
    return (this.store.get('language') as string) || 'Python';
  }

  /**
   * Get full config (API key from keychain + language from store)
   */
  async getConfig(): Promise<ConfigType | null> {
    try {
      const apiKey = await this.getApiKey();
      const language = this.getLanguage();

      if (!apiKey) {
        return null;
      }

      const config: ConfigType = {
        apiKey,
        language,
        timestamp: Date.now(),
      };

      // Validate config schema
      return ConfigSchema.parse(config);
    } catch (error) {
      console.error('Error getting config:', error);
      return null;
    }
  }

  /**
   * Save full config with validation
   */
  async saveConfig(config: ConfigType): Promise<void> {
    try {
      // Validate config
      const validatedConfig = ConfigSchema.parse(config);

      // Save API key to keychain
      await this.saveApiKey(validatedConfig.apiKey);

      // Save language to encrypted store
      this.saveLanguage(validatedConfig.language);
    } catch (error) {
      if (error instanceof z.ZodError) {
        throw new Error(`Invalid configuration: ${error.errors[0].message}`);
      }
      throw error;
    }
  }

  /**
   * Clear all stored configuration
   */
  async clearConfig(): Promise<void> {
    try {
      await this.removeApiKey();
      this.store.clear();
    } catch (error) {
      console.error('Error clearing config:', error);
      throw error;
    }
  }
}

export default new SecureStorage();
