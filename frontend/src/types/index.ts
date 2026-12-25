// Video and Project Types
export interface VideoMetadata {
  filename: string;
  resolution: string;
  frameRate: number;
  duration: number;
  fileSize: number;
  codec: string;
  bitrate: string;
  colorSpace: string;
}

export interface VideoFile {
  id: string;
  file: File;
  metadata?: VideoMetadata;
  thumbnail?: string;
  uploadedAt: Date;
}

export interface ProjectState {
  id: string;
  name: string;
  originalVideo?: VideoFile;
  enhancedVideo?: VideoFile;
  settings: EnhancementSettings;
  status: 'idle' | 'uploading' | 'processing' | 'completed' | 'failed';
  progress: number;
  error?: string;
  createdAt: Date;
  updatedAt: Date;
}

// Enhancement Settings
export type EnhancementProfile =
  | 'auto'
  | 'screen-recording'
  | 'natural-footage'
  | 'low-light'
  | 'noise-reduction'
  | 'compression-recovery'
  | 'custom';

export type OutputResolution = 'original' | '720p' | '1080p' | '1440p' | '4k';

export interface EnhancementSettings {
  profile: EnhancementProfile;
  outputResolution: OutputResolution;
  sharpness: number; // 0-100
  noiseReduction: number; // 0-100
  brightness: number; // -50 to 50
  contrast: number; // -50 to 50
  saturation: number; // -50 to 50
  compressionArtifactReduction: number; // 0-100
  preserveOriginalAudio: boolean;
  preserveAspectRatio: boolean;
  contentPreservation: boolean;
  gpuAcceleration: boolean;
  customPrompt?: string;
}

export const DEFAULT_ENHANCEMENT_SETTINGS: EnhancementSettings = {
  profile: 'auto',
  outputResolution: 'original',
  sharpness: 50,
  noiseReduction: 50,
  brightness: 0,
  contrast: 0,
  saturation: 0,
  compressionArtifactReduction: 50,
  preserveOriginalAudio: true,
  preserveAspectRatio: true,
  contentPreservation: true,
  gpuAcceleration: true,
};

// AI Model Types
export interface AIModel {
  id: string;
  name: string;
  purpose: string;
  category: 'upscaling' | 'denoising' | 'artifact-removal' | 'prompt-interpretation';
  upscaleFactor?: number;
  availability: 'available' | 'installing' | 'unavailable' | 'not-installed';
  gpuCompatible: boolean;
  installed: boolean;
  sourceCodeLicense: string;
  documentation?: string;
  repository?: string;
}

export const AVAILABLE_MODELS: AIModel[] = [
  {
    id: 'realesrgan-x4v3',
    name: 'Real-ESRGAN General x4v3',
    purpose: 'General-purpose 4x upscaling',
    category: 'upscaling',
    upscaleFactor: 4,
    availability: 'available',
    gpuCompatible: true,
    installed: false,
    sourceCodeLicense: 'Apache 2.0',
    documentation: 'https://github.com/xinntao/Real-ESRGAN',
    repository: 'https://github.com/xinntao/Real-ESRGAN',
  },
  {
    id: 'realesrgan-x2plus',
    name: 'RealESRGAN x2plus',
    purpose: '2x upscaling for lower computational cost',
    category: 'upscaling',
    upscaleFactor: 2,
    availability: 'available',
    gpuCompatible: true,
    installed: false,
    sourceCodeLicense: 'Apache 2.0',
    documentation: 'https://github.com/xinntao/Real-ESRGAN',
  },
  {
    id: 'realesrnet-x4plus',
    name: 'RealESRNet x4plus',
    purpose: '4x upscaling with improved artifact reduction',
    category: 'upscaling',
    upscaleFactor: 4,
    availability: 'available',
    gpuCompatible: true,
    installed: false,
    sourceCodeLicense: 'Apache 2.0',
    documentation: 'https://github.com/xinntao/Real-ESRGAN',
  },
  {
    id: 'swinir',
    name: 'SwinIR',
    purpose: 'Efficient image restoration and enhancement',
    category: 'artifact-removal',
    availability: 'available',
    gpuCompatible: true,
    installed: false,
    sourceCodeLicense: 'Apache 2.0',
    documentation: 'https://github.com/JingyunLiang/SwinIR',
  },
  {
    id: 'qwen-2b',
    name: 'Qwen 2B (via Ollama)',
    purpose: 'Prompt interpretation and analysis',
    category: 'prompt-interpretation',
    availability: 'available',
    gpuCompatible: true,
    installed: false,
    sourceCodeLicense: 'Apache 2.0',
    documentation: 'https://ollama.ai/library/qwen',
  },
];

// System Status Types
export interface SystemStatus {
  connected: boolean;
  cpuUsage: number;
  ramUsage: number;
  ramTotal: number;
  gpuUsage: number;
  gpuTemperature: number;
  vramUsage: number;
  vramTotal: number;
  diskFree: number;
  diskTotal: number;
  cudaAvailable: boolean;
  pytorchVersion?: string;
  ffmpegVersion?: string;
  ollamaConnected: boolean;
  gpuDevice?: string;
}

// Processing Types
export type ProcessingStage =
  | 'video-validation'
  | 'video-analysis'
  | 'enhancement-planning'
  | 'model-loading'
  | 'frame-processing'
  | 'video-reconstruction'
  | 'audio-sync'
  | 'quality-verification'
  | 'export';

export interface ProcessingProgress {
  jobId: string;
  stage: ProcessingStage;
  stageIndex: number;
  totalStages: number;
  framesCurrent: number;
  framesTotal: number;
  elapsedSeconds: number;
  estimatedRemainingSeconds?: number;
  gpuUtilization: number;
  vramUsage: number;
  overallProgress: number;
}

// Job History Types
export interface ProcessingJob {
  id: string;
  videoFileName: string;
  videoThumbnail?: string;
  model: string;
  profile: EnhancementProfile;
  originalResolution: string;
  outputResolution: string;
  processingDuration: number;
  status: 'completed' | 'failed' | 'cancelled';
  completedAt: Date;
  outputVideoPath?: string;
}

// API Response Types
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  timestamp?: Date;
}

// Backend Connection Status
export interface BackendStatus {
  connected: boolean;
  apiUrl: string;
  lastChecked: Date;
  error?: string;
}
