import { useState, useEffect, useCallback } from 'react';
import type { SystemStatus, BackendStatus } from '@/types';
import { apiClient } from '@/services/api';

export function useBackendStatus() {
  const [backendStatus, setBackendStatus] = useState<BackendStatus>({
    connected: false,
    apiUrl: import.meta.env.VITE_API_URL || 'http://localhost:8000',
    lastChecked: new Date(),
  });

  const [systemStatus, setSystemStatus] = useState<SystemStatus | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const checkConnection = useCallback(async () => {
    setIsLoading(true);
    try {
      const isHealthy = await apiClient.healthCheck();
      
      if (isHealthy) {
        const status = await apiClient.getSystemStatus();
        setSystemStatus(status);
        setBackendStatus((prev) => ({
          ...prev,
          connected: true,
          lastChecked: new Date(),
          error: undefined,
        }));
      } else {
        setBackendStatus((prev) => ({
          ...prev,
          connected: false,
          lastChecked: new Date(),
          error: 'Backend health check failed',
        }));
      }
    } catch (error) {
      setBackendStatus((prev) => ({
        ...prev,
        connected: false,
        lastChecked: new Date(),
        error: error instanceof Error ? error.message : 'Connection error',
      }));
      setSystemStatus(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    // Initial check
    checkConnection();

    // Poll every 5 seconds
    const interval = setInterval(checkConnection, 5000);

    return () => clearInterval(interval);
  }, [checkConnection]);

  return {
    backendStatus,
    systemStatus,
    isLoading,
    checkConnection,
  };
}
