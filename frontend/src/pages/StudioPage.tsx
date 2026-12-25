import { useState } from 'react'
import { motion } from 'framer-motion'
import { Upload, ArrowRight } from 'lucide-react'
import { Button, Panel } from '@/components/shared'
import { useVideoUpload } from '@/hooks'

export const StudioPage: React.FC = () => {
  const { video, isUploading, uploadProgress, error, uploadVideo, clearVideo } = useVideoUpload()
  const [comparisonMode, setComparisonMode] = useState<'split' | 'original' | 'enhanced'>('split')

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      await uploadVideo(file)
    }
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    e.currentTarget.classList.add('bg-studio-bg-primary')
  }

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault()
    e.currentTarget.classList.remove('bg-studio-bg-primary')
  }

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault()
    e.currentTarget.classList.remove('bg-studio-bg-primary')
    const file = e.dataTransfer.files?.[0]
    if (file) {
      await uploadVideo(file)
    }
  }

  return (
    <div className="h-full flex flex-col overflow-hidden">
      {/* Header */}
      <div className="border-b-3 border-studio-border p-6 bg-studio-bg-secondary">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
        >
          <h1 className="text-title font-display mb-2">Enhance Video.</h1>
          <p className="text-body-lg text-studio-text-secondary">
            Transform existing footage with locally running AI models.
          </p>
        </motion.div>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto p-6">
        {!video ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.3 }}
            className="max-w-2xl mx-auto"
          >
            {/* Upload Area */}
            <Panel animate className="text-center">
              <div
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                className="transition-colors duration-200 p-16 cursor-pointer"
              >
                <div className="flex justify-center mb-6">
                  <div className="p-6 bg-studio-bg-primary border-3 border-studio-border">
                    <Upload size={48} className="text-studio-text-primary" />
                  </div>
                </div>

                <h2 className="text-heading font-display mb-2">
                  Upload Your Video
                </h2>
                <p className="text-body text-studio-text-secondary mb-6">
                  Drag and drop your video file or click to browse
                </p>

                <label>
                  <input
                    type="file"
                    accept="video/*"
                    onChange={handleFileSelect}
                    disabled={isUploading}
                    className="hidden"
                  />
                  <Button
                    as="span"
                    variant="primary"
                    size="lg"
                    disabled={isUploading}
                    className="cursor-pointer"
                  >
                    {isUploading ? 'Uploading...' : 'Choose Video'}
                  </Button>
                </label>

                <p className="text-caption text-studio-text-secondary mt-6">
                  Supported formats: MP4, MOV, AVI, WebM • Max size: 10GB
                </p>
              </div>

              {error && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mt-6 p-4 bg-studio-bg-primary border-3 border-studio-border"
                >
                  <p className="text-body text-studio-text-primary font-mono">
                    Error: {error}
                  </p>
                </motion.div>
              )}

              {isUploading && uploadProgress > 0 && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="mt-6"
                >
                  <div className="relative h-2 bg-studio-bg-primary border-3 border-studio-border overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${uploadProgress}%` }}
                      transition={{ duration: 0.3 }}
                      className="h-full bg-studio-text-primary"
                    />
                  </div>
                  <p className="text-mono-sm text-studio-text-secondary mt-2">
                    {Math.round(uploadProgress)}%
                  </p>
                </motion.div>
              )}
            </Panel>
          </motion.div>
        ) : (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.3 }}
            className="space-y-6"
          >
            {/* Video Information */}
            <Panel>
              <div className="flex justify-between items-start mb-6">
                <div>
                  <h2 className="text-heading font-display mb-4">
                    {video.metadata?.filename || 'Video Loaded'}
                  </h2>
                  
                  {video.metadata && (
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      <div>
                        <p className="text-mono-sm text-studio-text-secondary mb-1">
                          RESOLUTION
                        </p>
                        <p className="text-body font-mono font-bold">
                          {video.metadata.resolution}
                        </p>
                      </div>
                      <div>
                        <p className="text-mono-sm text-studio-text-secondary mb-1">
                          FRAME RATE
                        </p>
                        <p className="text-body font-mono font-bold">
                          {video.metadata.frameRate} fps
                        </p>
                      </div>
                      <div>
                        <p className="text-mono-sm text-studio-text-secondary mb-1">
                          DURATION
                        </p>
                        <p className="text-body font-mono font-bold">
                          {Math.floor(video.metadata.duration / 60)}m {Math.floor(video.metadata.duration % 60)}s
                        </p>
                      </div>
                      <div>
                        <p className="text-mono-sm text-studio-text-secondary mb-1">
                          FILE SIZE
                        </p>
                        <p className="text-body font-mono font-bold">
                          {(video.metadata.fileSize / (1024 * 1024)).toFixed(1)} MB
                        </p>
                      </div>
                    </div>
                  )}
                </div>

                <Button
                  variant="outline"
                  onClick={clearVideo}
                >
                  Change Video
                </Button>
              </div>
            </Panel>

            {/* Video Preview Placeholder */}
            <Panel variant="dark">
              <div className="bg-studio-workspace aspect-video border-3 border-studio-border flex items-center justify-center">
                <div className="text-center">
                  {video.thumbnail ? (
                    <img
                      src={`data:image/jpeg;base64,${video.thumbnail}`}
                      alt="Video thumbnail"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <p className="text-studio-text-secondary text-mono-sm font-mono">
                      Video Preview
                    </p>
                  )}
                </div>
              </div>

              {/* Comparison Mode Controls */}
              <div className="flex gap-2 mt-4">
                <Button
                  variant={comparisonMode === 'split' ? 'primary' : 'outline'}
                  size="sm"
                  onClick={() => setComparisonMode('split')}
                >
                  Split View
                </Button>
                <Button
                  variant={comparisonMode === 'original' ? 'primary' : 'outline'}
                  size="sm"
                  onClick={() => setComparisonMode('original')}
                >
                  Original
                </Button>
                <Button
                  variant={comparisonMode === 'enhanced' ? 'primary' : 'outline'}
                  size="sm"
                  onClick={() => setComparisonMode('enhanced')}
                >
                  Enhanced
                </Button>
              </div>
            </Panel>

            {/* Enhancement Controls */}
            <Panel>
              <h3 className="text-subheading font-display mb-6">
                Enhancement Settings
              </h3>

              <div className="space-y-4">
                <div>
                  <label className="text-body font-medium mb-2 block">
                    Enhancement Profile
                  </label>
                  <select className="w-full px-4 py-3 border-3 border-studio-border bg-studio-bg-secondary text-studio-text-primary font-body">
                    <option>Auto Enhance</option>
                    <option>Screen Recording</option>
                    <option>Natural Footage</option>
                    <option>Low Light</option>
                    <option>Noise Reduction</option>
                    <option>Compression Recovery</option>
                    <option>Custom</option>
                  </select>
                </div>

                <div>
                  <label className="text-body font-medium mb-2 block">
                    Output Resolution
                  </label>
                  <select className="w-full px-4 py-3 border-3 border-studio-border bg-studio-bg-secondary text-studio-text-primary font-body">
                    <option>Original</option>
                    <option>720p</option>
                    <option>1080p</option>
                    <option>1440p</option>
                    <option>4K</option>
                  </select>
                </div>

                <div className="pt-4">
                  <Button variant="primary" size="lg" className="w-full gap-3">
                    Start Enhancement
                    <ArrowRight size={18} />
                  </Button>
                </div>
              </div>
            </Panel>
          </motion.div>
        )}
      </div>
    </div>
  )
}
