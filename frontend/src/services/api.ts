import type {
  VideoMetadata,
  SystemStatus,
  ProcessingProgress,
  ProcessingJob,
  EnhancementSettings,
  AIModel,
} from '@/types';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';
const API_TIMEOUT = import.meta.env.VITE_API_TIMEOUT || 30000;

class ApiClient {
  private baseUrl: string;
  private timeout: number;

  constructor(baseUrl: string, timeout: number) {
    this.baseUrl = baseUrl;
    this.timeout = timeout;
  }

  private async fetch<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const url = `${this.baseUrl}${endpoint}`;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeout);

    try {
      const response = await fetch(url, {
        ...options,
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          ...options.headers,
        },
      });

      if (!response.ok) {
        const error = await response.text();
        throw new Error(`API Error: ${response.status} - ${error}`);
      }

      return response.json() as Promise<T>;
    } finally {
      clearTimeout(timeoutId);
    }
  }

  // Health and Connection
  async healthCheck(): Promise<boolean> {
    try {
      const response = await fetch(`${this.baseUrl}/health`, {
        method: 'GET',
        signal: AbortSignal.timeout(5000),
      });
      return response.ok;
    } catch {
      return false;
    }
  }

  async getSystemStatus(): Promise<SystemStatus> {
    try {
      return await this.fetch<SystemStatus>('/system/status');
    } catch (error) {
      console.error('Failed to fetch system status:', error);
      return {
        connected: false,
        cpuUsage: 0,
        ramUsage: 0,
        ramTotal: 0,
        gpuUsage: 0,
        gpuTemperature: 0,
        vramUsage: 0,
        vramTotal: 0,
        diskFree: 0,
        diskTotal: 0,
        cudaAvailable: false,
        ollamaConnected: false,
      };
    }
  }

  // Video Operations
  async uploadVideo(file: File): Promise<string> {
    const formData = new FormData();
    formData.append('file', file);

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeout);

    try {
      const response = await fetch(`${this.baseUrl}/videos/upload`, {
        method: 'POST',
        body: formData,
        signal: controller.signal,
      });

      if (!response.ok) {
        throw new Error(`Upload failed: ${response.status}`);
      }

      const data = (await response.json()) as { video_id: string };
      return data.video_id;
    } finally {
      clearTimeout(timeoutId);
    }
  }

  async getVideoMetadata(videoId: string): Promise<VideoMetadata> {
    return this.fetch<VideoMetadata>(`/videos/${videoId}/metadata`);
  }

  async generateThumbnail(videoId: string): Promise<string> {
    const response = await this.fetch<{ thumbnail_base64: string }>(
      `/videos/${videoId}/thumbnail`
    );
    return response.thumbnail_base64;
  }

  // Enhancement Processing
  async startEnhancement(
    videoId: string,
    settings: EnhancementSettings,
    modelId: string
  ): Promise<string> {
    const response = await this.fetch<{ job_id: string }>(
      '/process/enhance',
      {
        method: 'POST',
        body: JSON.stringify({
          video_id: videoId,
          model_id: modelId,
          settings,
        }),
      }
    );
    return response.job_id;
  }

  async getProcessingProgress(jobId: string): Promise<ProcessingProgress> {
    return this.fetch<ProcessingProgress>(`/process/progress/${jobId}`);
  }

  async cancelProcessing(jobId: string): Promise<void> {
    await this.fetch(`/process/cancel/${jobId}`, {
      method: 'POST',
    });
  }

  async downloadProcessedVideo(jobId: string): Promise<Blob> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeout);

    try {
      const response = await fetch(`${this.baseUrl}/process/download/${jobId}`, {
        signal: controller.signal,
      });

      if (!response.ok) {
        throw new Error(`Download failed: ${response.status}`);
      }

      return await response.blob();
    } finally {
      clearTimeout(timeoutId);
    }
  }

  // AI Models
  async getAvailableModels(): Promise<AIModel[]> {
    try {
      return await this.fetch<AIModel[]>('/models/available');
    } catch (error) {
      console.error('Failed to fetch models:', error);
      return [];
    }
  }

  async installModel(modelId: string): Promise<void> {
    await this.fetch(`/models/install/${modelId}`, {
      method: 'POST',
    });
  }

  // Job History
  async getJobHistory(limit: number = 50, offset: number = 0): Promise<ProcessingJob[]> {
    return this.fetch<ProcessingJob[]>(
      `/jobs/history?limit=${limit}&offset=${offset}`
    );
  }

  async getJobDetails(jobId: string): Promise<ProcessingJob> {
    return this.fetch<ProcessingJob>(`/jobs/${jobId}`);
  }

  // Prompt Analysis
  async analyzePrompt(prompt: string): Promise<{
    supportedOperations: string[];
    unsupportedOperations: string[];
    suggestedSettings: Partial<EnhancementSettings>;
  }> {
    return this.fetch(
      '/analysis/prompt',
      {
        method: 'POST',
        body: JSON.stringify({ prompt }),
      }
    );
  }
}

export const apiClient = new ApiClient(API_URL, Number(API_TIMEOUT));
