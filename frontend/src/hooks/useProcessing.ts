import { useState, useEffect, useCallback } from 'react';
import type { ProcessingProgress } from '@/types';
import { apiClient } from '@/services/api';

export function useProcessing(jobId: string | null) {
  const [progress, setProgress] = useState<ProcessingProgress | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pollProgress = useCallback(async (id: string) => {
    try {
      const data = await apiClient.getProcessingProgress(id);
      setProgress(data);

      if (data.overallProgress < 100) {
        // Continue polling
        const timer = setTimeout(() => pollProgress(id), 1000);
        return () => clearTimeout(timer);
      } else {
        setIsProcessing(false);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to fetch progress';
      setError(message);
      setIsProcessing(false);
    }
  }, []);

  useEffect(() => {
    if (!jobId) {
      setProgress(null);
      setIsProcessing(false);
      return;
    }

    setIsProcessing(true);
    setError(null);

    // Initial poll
    const cleanup = pollProgress(jobId);

    return () => {
      if (cleanup instanceof Function) {
        cleanup();
      }
    };
  }, [jobId, pollProgress]);

  const cancel = useCallback(async () => {
    if (!jobId) return;

    try {
      await apiClient.cancelProcessing(jobId);
      setIsProcessing(false);
      setProgress(null);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to cancel';
      setError(message);
    }
  }, [jobId]);

  return {
    progress,
    isProcessing,
    error,
    cancel,
  };
}
