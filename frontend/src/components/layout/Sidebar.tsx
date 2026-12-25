import React from 'react';
import { motion } from 'framer-motion';
import {
  Video,
  History,
  Zap,
  BarChart3,
  Settings,
  Square,
  Wifi,
  WifiOff,
} from 'lucide-react';
import clsx from 'clsx';
import type { BackendStatus, SystemStatus } from '@/types';

interface SidebarProps {
  backendStatus: BackendStatus;
  systemStatus: SystemStatus | null;
}

export const Sidebar: React.FC<SidebarProps> = ({ backendStatus, systemStatus }) => {

  const navItems = [
    { path: '/', label: 'Studio', icon: Video },
    { path: '/queue', label: 'Enhancement Queue', icon: Zap },
    { path: '/history', label: 'Processing History', icon: History },
    { path: '/models', label: 'AI Models', icon: Square },
    { path: '/monitor', label: 'System Monitor', icon: BarChart3 },
    { path: '/settings', label: 'Settings', icon: Settings },
  ];

  return (
    <motion.div
      initial={{ x: -300 }}
      animate={{ x: 0 }}
      transition={{ duration: 0.3 }}
      className="w-64 h-screen bg-studio-bg-secondary border-r-3 border-studio-border flex flex-col overflow-hidden"
    >
      {/* Logo */}
      <div className="p-6 border-b-3 border-studio-border">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-studio-text-primary flex items-center justify-center">
            <div className="w-5 h-5 border-2 border-studio-bg-secondary" />
          </div>
          <div>
            <div className="text-mono-sm font-mono font-bold tracking-wider">
              TRIKON
            </div>
            <div className="text-caption text-studio-text-secondary">
              Video AI
            </div>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-4 overflow-y-auto">
        <div className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = item.path === '/';

            return (
              <button
                key={item.path}
                type="button"
                onClick={() => undefined}
                className="relative block"
              >
                <div
                  className={clsx(
                    'flex items-center gap-3 px-4 py-3 rounded-sm transition-all duration-150',
                    isActive
                      ? 'bg-studio-text-primary text-studio-bg-secondary'
                      : 'text-studio-text-primary hover:bg-studio-bg-primary'
                  )}
                >
                  <Icon size={18} />
                  <span className="text-body font-medium">{item.label}</span>
                </div>

                {isActive && (
                  <motion.div
                    layoutId="activeIndicator"
                    className="absolute left-0 top-0 bottom-0 w-1 bg-studio-text-primary"
                  />
                )}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Backend Status Footer */}
      <div className="border-t-3 border-studio-border p-4 space-y-3">
        {/* Connection Status */}
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            {backendStatus.connected ? (
              <Wifi size={14} className="text-studio-text-primary" />
            ) : (
              <WifiOff size={14} className="text-studio-text-secondary" />
            )}
            <span className="text-mono-sm font-mono text-studio-text-secondary">
              Backend
            </span>
          </div>
          <div
            className={clsx(
              'px-2 py-1.5 border-3 rounded-sm text-mono-sm font-mono',
              backendStatus.connected
                ? 'bg-studio-bg-primary border-studio-border text-studio-text-primary'
                : 'bg-studio-bg-primary border-studio-border text-studio-text-secondary'
            )}
          >
            {backendStatus.connected ? 'Connected' : 'Not connected'}
          </div>
        </div>

        {/* GPU Status */}
        {systemStatus && (
          <div className="space-y-2">
            <div className="text-mono-sm font-mono text-studio-text-secondary">
              GPU: {systemStatus.gpuDevice || 'N/A'}
            </div>
            <div className="text-mono-sm font-mono text-studio-text-secondary">
              VRAM: {systemStatus.vramUsage}MB / {systemStatus.vramTotal}MB
            </div>
          </div>
        )}
      </div>
    </motion.div>
  );
};
