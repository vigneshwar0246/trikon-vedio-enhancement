import { useState, useCallback } from 'react';
import type { VideoFile } from '@/types';
import { apiClient } from '@/services/api';

export function useVideoUpload() {
  const [video, setVideo] = useState<VideoFile | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const validateVideoFile = (file: File): boolean => {
    const supportedFormats = ['video/mp4', 'video/quicktime', 'video/x-msvideo', 'video/webm'];
    const maxSize = 10 * 1024 * 1024 * 1024; // 10GB

    if (!supportedFormats.includes(file.type)) {
      setError('Unsupported video format. Please use MP4, MOV, AVI, or WebM.');
      return false;
    }

    if (file.size > maxSize) {
      setError('File size exceeds 10GB limit.');
      return false;
    }

    return true;
  };

  const uploadVideo = useCallback(
    async (file: File) => {
      setError(null);

      if (!validateVideoFile(file)) {
        return;
      }

      setIsUploading(true);
      setUploadProgress(0);
      let progressInterval: ReturnType<typeof setInterval> | undefined;

      try {
        // Simulate progress
        progressInterval = setInterval(() => {
          setUploadProgress((prev) => {
            if (prev >= 90) {
              clearInterval(progressInterval);
              return prev;
            }
            return prev + Math.random() * 20;
          });
        }, 500);

        const videoId = await apiClient.uploadVideo(file);

        // Fetch metadata and thumbnail
        const [metadata, thumbnail] = await Promise.all([
          apiClient.getVideoMetadata(videoId),
          apiClient.generateThumbnail(videoId),
        ]);

        if (progressInterval) clearInterval(progressInterval);
        setUploadProgress(100);

        const newVideo: VideoFile = {
          id: videoId,
          file,
          metadata,
          thumbnail,
          uploadedAt: new Date(),
        };

        setVideo(newVideo);
        return newVideo;
      } catch (err) {
        if (progressInterval) clearInterval(progressInterval);
        const message = err instanceof Error ? err.message : 'Upload failed';
        setError(message);
      } finally {
        setIsUploading(false);
      }
    },
    []
  );

  const clearVideo = useCallback(() => {
    setVideo(null);
    setUploadProgress(0);
    setError(null);
  }, []);

  return {
    video,
    isUploading,
    uploadProgress,
    error,
    uploadVideo,
    clearVideo,
  };
}
