import { StorageService } from '../utils/storage.js';
import { validateApiKey } from '../utils/validation.js';

class PopupController {
  private storage: StorageService;
  private currentTab: string = 'config';

  constructor() {
    this.storage = new StorageService();
    this.init();
  }

  private async init(): Promise<void> {
    await this.loadSettings();
    this.setupEventListeners();
    this.updateStatusIndicator();
  }

  private setupEventListeners(): void {
    // Tab Navigation
    document.querySelectorAll('.tab').forEach(tab => {
      tab.addEventListener('click', (e) => {
        const target = e.currentTarget as HTMLElement;
        const tabName = target.dataset.tab;
        if (tabName) this.switchTab(tabName);
      });
    });

    // API Key Management
    const saveApiKeyBtn = document.getElementById('saveApiKey');
    const toggleApiKeyBtn = document.getElementById('toggleApiKey');
    const apiKeyInput = document.getElementById('apiKeyInput') as HTMLInputElement;

    saveApiKeyBtn?.addEventListener('click', () => this.saveApiKey());
    toggleApiKeyBtn?.addEventListener('click', () => this.toggleApiKeyVisibility());
    
    apiKeyInput?.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') this.saveApiKey();
    });

    // Settings
    const modelSelect = document.getElementById('modelSelect') as HTMLSelectElement;
    const thresholdSlider = document.getElementById('thresholdSlider') as HTMLInputElement;
    const autoFilterCheckbox = document.getElementById('autoFilterCheckbox') as HTMLInputElement;

    modelSelect?.addEventListener('change', () => this.saveSettings());
    thresholdSlider?.addEventListener('input', (e) => {
      const value = (e.target as HTMLInputElement).value;
      const display = document.getElementById('thresholdValue');
      if (display) display.textContent = value;
    });
    thresholdSlider?.addEventListener('change', () => this.saveSettings());
    autoFilterCheckbox?.addEventListener('change', () => this.saveSettings());

    // Filters
    const saveFiltersBtn = document.getElementById('saveFilters');
    saveFiltersBtn?.addEventListener('click', () => this.saveFilters());

    // History
    const clearHistoryBtn = document.getElementById('clearHistory');
    clearHistoryBtn?.addEventListener('click', () => this.clearHistory());
  }

  private switchTab(tabName: string): void {
    // Update tab buttons
    document.querySelectorAll('.tab').forEach(tab => {
      tab.classList.toggle('active', tab.getAttribute('data-tab') === tabName);
    });

    // Update tab content
    document.querySelectorAll('.tab-content').forEach(content => {
      content.classList.toggle('active', content.id === `${tabName}Tab`);
    });

    this.currentTab = tabName;

    // Load tab-specific data
    if (tabName === 'history') {
      this.loadHistory();
    }
  }

  private async saveApiKey(): Promise<void> {
    const input = document.getElementById('apiKeyInput') as HTMLInputElement;
    const alert = document.getElementById('apiKeyAlert');
    const apiKey = input.value.trim();

    if (!apiKey) {
      this.showAlert(alert, 'Veuillez entrer une clé API', 'error');
      return;
    }

    if (!validateApiKey(apiKey)) {
      this.showAlert(alert, 'Format de clé API invalide. La clé doit commencer par "sk-"', 'error');
      return;
    }

    try {
      await this.storage.setApiKey(apiKey);
      this.showAlert(alert, 'Clé API enregistrée avec succès ! ✅', 'success');
      this.updateStatusIndicator();
      
      // Clear input after 2 seconds
      setTimeout(() => {
        input.value = '';
        input.type = 'password';
      }, 2000);
    } catch (error) {
      this.showAlert(alert, 'Erreur lors de l\'enregistrement', 'error');
      console.error('Error saving API key:', error);
    }
  }

  private toggleApiKeyVisibility(): void {
    const input = document.getElementById('apiKeyInput') as HTMLInputElement;
    const icon = document.querySelector('#toggleApiKey .icon');
    
    if (input.type === 'password') {
      input.type = 'text';
      if (icon) icon.textContent = '🙈';
    } else {
      input.type = 'password';
      if (icon) icon.textContent = '👁️';
    }
  }

  private async saveSettings(): Promise<void> {
    const model = (document.getElementById('modelSelect') as HTMLSelectElement).value;
    const threshold = parseInt((document.getElementById('thresholdSlider') as HTMLInputElement).value);
    const autoFilter = (document.getElementById('autoFilterCheckbox') as HTMLInputElement).checked;

    await this.storage.setSettings({
      model,
      threshold,
      autoFilter
    });
  }

  private async saveFilters(): Promise<void> {
    const alert = document.getElementById('filtersAlert');
    
    const jobTitle = (document.getElementById('jobTitleInput') as HTMLInputElement).value.trim();
    const skills = (document.getElementById('skillsInput') as HTMLTextAreaElement).value.trim();
    const exclude = (document.getElementById('excludeInput') as HTMLTextAreaElement).value.trim();
    const experience = (document.getElementById('experienceSelect') as HTMLSelectElement).value;

    if (!jobTitle && !skills) {
      this.showAlert(alert, 'Veuillez renseigner au moins le poste ou les compétences', 'error');
      return;
    }

    try {
      await this.storage.setFilters({
        jobTitle,
        skills: skills.split(',').map(s => s.trim()).filter(Boolean),
        exclude: exclude.split(',').map(s => s.trim()).filter(Boolean),
        experience
      });

      this.showAlert(alert, 'Filtres enregistrés avec succès ! 🎯', 'success');
    } catch (error) {
      this.showAlert(alert, 'Erreur lors de l\'enregistrement', 'error');
      console.error('Error saving filters:', error);
    }
  }

  private async loadSettings(): Promise<void> {
    const settings = await this.storage.getSettings();
    const filters = await this.storage.getFilters();

    // Load settings
    if (settings) {
      const modelSelect = document.getElementById('modelSelect') as HTMLSelectElement;
      const thresholdSlider = document.getElementById('thresholdSlider') as HTMLInputElement;
      const thresholdValue = document.getElementById('thresholdValue');
      const autoFilterCheckbox = document.getElementById('autoFilterCheckbox') as HTMLInputElement;

      if (modelSelect) modelSelect.value = settings.model || 'gpt-4o';
      if (thresholdSlider) thresholdSlider.value = String(settings.threshold || 70);
      if (thresholdValue) thresholdValue.textContent = String(settings.threshold || 70);
      if (autoFilterCheckbox) autoFilterCheckbox.checked = settings.autoFilter ?? true;
    }

    // Load filters
    if (filters) {
      const jobTitleInput = document.getElementById('jobTitleInput') as HTMLInputElement;
      const skillsInput = document.getElementById('skillsInput') as HTMLTextAreaElement;
      const excludeInput = document.getElementById('excludeInput') as HTMLTextAreaElement;
      const experienceSelect = document.getElementById('experienceSelect') as HTMLSelectElement;

      if (jobTitleInput) jobTitleInput.value = filters.jobTitle || '';
      if (skillsInput) skillsInput.value = filters.skills?.join(', ') || '';
      if (excludeInput) excludeInput.value = filters.exclude?.join(', ') || '';
      if (experienceSelect) experienceSelect.value = filters.experience || '';
    }
  }

  private async updateStatusIndicator(): Promise<void> {
    const hasApiKey = await this.storage.hasApiKey();
    const indicator = document.getElementById('statusIndicator');
    const statusText = indicator?.querySelector('.status-text');

    if (hasApiKey) {
      indicator?.classList.add('active');
      if (statusText) statusText.textContent = 'Actif';
    } else {
      indicator?.classList.remove('active');
      if (statusText) statusText.textContent = 'Non configuré';
    }
  }

  private async loadHistory(): Promise<void> {
    const history = await this.storage.getHistory();
    
    // Update statistics
    const totalAnalyzed = document.getElementById('totalAnalyzed');
    const totalFiltered = document.getElementById('totalFiltered');
    const avgScore = document.getElementById('avgScore');

    if (history && history.jobs.length > 0) {
      const filtered = history.jobs.filter(j => j.score < (history.threshold || 70));
      const avg = history.jobs.reduce((sum, j) => sum + j.score, 0) / history.jobs.length;

      if (totalAnalyzed) totalAnalyzed.textContent = String(history.jobs.length);
      if (totalFiltered) totalFiltered.textContent = String(filtered.length);
      if (avgScore) avgScore.textContent = avg.toFixed(1);

      // Display recent jobs
      this.displayRecentJobs(history.jobs.slice(0, 5));
    } else {
      if (totalAnalyzed) totalAnalyzed.textContent = '0';
      if (totalFiltered) totalFiltered.textContent = '0';
      if (avgScore) avgScore.textContent = '-';
    }
  }

  private displayRecentJobs(jobs: any[]): void {
    const container = document.getElementById('recentJobs');
    if (!container) return;

    if (jobs.length === 0) {
      container.innerHTML = '<p class="empty-state">Aucune analyse récente</p>';
      return;
    }

    container.innerHTML = jobs.map(job => `
      <div class="job-item" style="
        padding: 12px;
        margin-bottom: 8px;
        background: var(--bg-secondary);
        border-radius: var(--radius);
        border-left: 3px solid ${job.score >= 70 ? 'var(--success)' : 'var(--danger)'};
      ">
        <div style="display: flex; justify-content: space-between; align-items: start; margin-bottom: 4px;">
          <strong style="font-size: 13px; color: var(--text-primary);">${this.truncate(job.title, 35)}</strong>
          <span style="
            font-weight: 700;
            color: ${job.score >= 70 ? 'var(--success)' : 'var(--danger)'};
            font-size: 14px;
          ">${job.score}%</span>
        </div>
        <div style="font-size: 11px; color: var(--text-secondary);">
          ${job.company || 'Entreprise inconnue'} • ${this.formatDate(job.analyzedAt)}
        </div>
      </div>
    `).join('');
  }

  private async clearHistory(): Promise<void> {
    if (confirm('Êtes-vous sûr de vouloir réinitialiser l\'historique ?')) {
      await this.storage.clearHistory();
      await this.loadHistory();
    }
  }

  private showAlert(element: HTMLElement | null, message: string, type: 'success' | 'error'): void {
    if (!element) return;

    element.textContent = message;
    element.className = `alert ${type}`;
    element.style.display = 'block';

    setTimeout(() => {
      element.style.display = 'none';
    }, 5000);
  }

  private truncate(str: string, length: number): string {
    return str.length > length ? str.substring(0, length) + '...' : str;
  }

  private formatDate(date: string | Date): string {
    const d = new Date(date);
    const now = new Date();
    const diff = now.getTime() - d.getTime();
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));

    if (hours < 1) return 'Il y a quelques minutes';
    if (hours < 24) return `Il y a ${hours}h`;
    if (days < 7) return `Il y a ${days}j`;
    return d.toLocaleDateString('fr-FR');
  }
}

// Initialize popup
new PopupController();