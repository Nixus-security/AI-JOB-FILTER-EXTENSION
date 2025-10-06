export interface Settings {
  model: string;
  threshold: number;
  autoFilter: boolean;
}

export interface Filters {
  jobTitle: string;
  skills: string[];
  exclude: string[];
  experience: string;
}

export interface JobHistory {
  title: string;
  company: string;
  score: number;
  reasoning: string;
  analyzedAt: string;
  url: string;
}

export interface HistoryData {
  jobs: JobHistory[];
  threshold: number;
}

export class StorageService {
  private readonly KEYS = {
    API_KEY: 'openai_api_key',
    SETTINGS: 'settings',
    FILTERS: 'filters',
    HISTORY: 'history'
  };

  // API Key Management
  async getApiKey(): Promise<string | null> {
    const result = await chrome.storage.local.get(this.KEYS.API_KEY);
    return result[this.KEYS.API_KEY] || null;
  }

  async setApiKey(apiKey: string): Promise<void> {
    await chrome.storage.local.set({ [this.KEYS.API_KEY]: apiKey });
  }

  async hasApiKey(): Promise<boolean> {
    const apiKey = await this.getApiKey();
    return !!apiKey;
  }

  async removeApiKey(): Promise<void> {
    await chrome.storage.local.remove(this.KEYS.API_KEY);
  }

  // Settings Management
  async getSettings(): Promise<Settings | null> {
    const result = await chrome.storage.local.get(this.KEYS.SETTINGS);
    return result[this.KEYS.SETTINGS] || null;
  }

  async setSettings(settings: Partial<Settings>): Promise<void> {
    const currentSettings = await this.getSettings();
    const updatedSettings = { ...currentSettings, ...settings };
    await chrome.storage.local.set({ [this.KEYS.SETTINGS]: updatedSettings });
  }

  // Filters Management
  async getFilters(): Promise<Filters | null> {
    const result = await chrome.storage.local.get(this.KEYS.FILTERS);
    return result[this.KEYS.FILTERS] || null;
  }

  async setFilters(filters: Filters): Promise<void> {
    await chrome.storage.local.set({ [this.KEYS.FILTERS]: filters });
  }

  // History Management
  async getHistory(): Promise<HistoryData | null> {
    const result = await chrome.storage.local.get(this.KEYS.HISTORY);
    return result[this.KEYS.HISTORY] || { jobs: [], threshold: 70 };
  }

  async addJobToHistory(job: JobHistory): Promise<void> {
    const history = await this.getHistory();
    
    if (!history) {
      await chrome.storage.local.set({ 
        [this.KEYS.HISTORY]: { 
          jobs: [job], 
          threshold: 70 
        } 
      });
      return;
    }

    // Add new job at the beginning
    history.jobs.unshift(job);

    // Keep only last 100 jobs
    if (history.jobs.length > 100) {
      history.jobs = history.jobs.slice(0, 100);
    }

    await chrome.storage.local.set({ [this.KEYS.HISTORY]: history });
  }

  async clearHistory(): Promise<void> {
    await chrome.storage.local.set({ 
      [this.KEYS.HISTORY]: { 
        jobs: [], 
        threshold: 70 
      } 
    });
  }

  // Clear all data
  async clearAll(): Promise<void> {
    await chrome.storage.local.clear();
  }

  // Export data
  async exportData(): Promise<any> {
    const data = await chrome.storage.local.get(null);
    return data;
  }

  // Import data
  async importData(data: any): Promise<void> {
    await chrome.storage.local.set(data);
  }
}