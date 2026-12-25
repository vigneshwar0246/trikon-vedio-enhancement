import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Activity,
  ChevronDown,
  CircleHelp,
  CloudOff,
  Download,
  Film,
  Gauge,
  HardDrive,
  History,
  Info,
  Layers2,
  Maximize,
  MonitorPlay,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Settings2,
  SlidersHorizontal,
  Sparkles,
  Upload,
  Volume2,
  Wifi,
  X,
} from 'lucide-react'
import { motion, useReducedMotion } from 'framer-motion'
import { apiClient } from './services/api'
import { useBackendStatus } from './hooks/useBackendStatus'
import {
  AVAILABLE_MODELS,
  DEFAULT_ENHANCEMENT_SETTINGS,
  type EnhancementSettings,
  type ProcessingProgress,
  type ProcessingStage,
} from './types'
import './styles/globals.css'

type ViewMode = 'compare' | 'original' | 'enhanced'
type Page = 'Studio' | 'Enhancement Queue' | 'Processing History' | 'AI Models' | 'System Monitor' | 'Settings'
type JobState = 'idle' | 'planned' | 'uploading' | 'processing' | 'completed' | 'failed'
type StageState = 'pending' | 'ready' | 'active' | 'complete' | 'failed'

const PIPELINE_STAGES: Array<{ id: ProcessingStage; label: string; model?: string }> = [
  { id: 'video-validation', label: 'Validate input' },
  { id: 'video-analysis', label: 'Analyze source quality' },
  { id: 'enhancement-planning', label: 'Create enhancement plan' },
  { id: 'model-loading', label: 'Load selected models' },
  { id: 'frame-processing', label: 'Process frames' },
  { id: 'video-reconstruction', label: 'Reconstruct video' },
  { id: 'audio-sync', label: 'Preserve and sync audio' },
  { id: 'quality-verification', label: 'Verify output quality' },
  { id: 'export', label: 'Export MP4 and comparison' },
]

const modelPurpose: Record<string, string> = {
  'realesrgan-x4v3': 'Super-resolution upscaling',
  'realesrgan-x2plus': 'Lower-cost 2x upscaling',
  'scunet': 'Noise removal',
  'swinir': 'Compression artifact reduction',
  'zero-dce-plus-plus': 'Low-light enhancement',
  'rife': 'Optional frame interpolation',
}

const profileOptions: Array<{ value: EnhancementSettings['profile']; label: string }> = [
  { value: 'auto', label: 'Auto Enhance' },
  { value: 'screen-recording', label: 'Screen Recording' },
  { value: 'natural-footage', label: 'Natural Footage' },
  { value: 'low-light', label: 'Low Light' },
  { value: 'noise-reduction', label: 'Noise Reduction' },
  { value: 'compression-recovery', label: 'Compression Recovery' },
  { value: 'custom', label: 'Custom' },
]

const stageLabels: Record<ProcessingStage, string> = PIPELINE_STAGES.reduce(
  (labels, stage) => ({ ...labels, [stage.id]: stage.label }),
  {} as Record<ProcessingStage, string>,
)

function formatTime(seconds: number) {
  if (!Number.isFinite(seconds) || seconds < 0) return '00:00'
  return `${Math.floor(seconds / 60).toString().padStart(2, '0')}:${Math.floor(seconds % 60).toString().padStart(2, '0')}`
}

function formatBytes(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function isVideoFile(file: File) {
  return file.type.startsWith('video/') || /\.(mp4|mov|avi|webm|mkv)$/i.test(file.name)
}

function App() {
  const reduced = useReducedMotion()
  const inputRef = useRef<HTMLInputElement>(null)
  const mainVideoRef = useRef<HTMLVideoElement>(null)
  const comparisonVideoRef = useRef<HTMLVideoElement>(null)
  const [file, setFile] = useState<File | null>(null)
  const [url, setUrl] = useState('')
  const [enhancedUrl, setEnhancedUrl] = useState('')
  const [comparisonUrl, setComparisonUrl] = useState('')
  const [mode, setMode] = useState<ViewMode>('compare')
  const [playing, setPlaying] = useState(false)
  const [time, setTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [dimensions, setDimensions] = useState('')
  const [divider, setDivider] = useState(50)
  const [settings, setSettings] = useState<EnhancementSettings>(DEFAULT_ENHANCEMENT_SETTINGS)
  const [modelId, setModelId] = useState('realesrgan-x4v3')
  const [enabledStages, setEnabledStages] = useState({
    denoising: true,
    artifacts: true,
    lowLight: false,
    interpolation: false,
  })
  const [prompt, setPrompt] = useState('')
  const [notice, setNotice] = useState('')
  const [page, setPage] = useState<Page>('Studio')
  const [mobileControls, setMobileControls] = useState(false)
  const [jobState, setJobState] = useState<JobState>('idle')
  const [jobId, setJobId] = useState<string | null>(null)
  const [progress, setProgress] = useState<ProcessingProgress | null>(null)

  const { backendStatus, systemStatus } = useBackendStatus()
  const backend = backendStatus.connected
  const selectedModel = useMemo(
    () => AVAILABLE_MODELS.find((model) => model.id === modelId),
    [modelId],
  )

  useEffect(() => {
    if (!file) {
      setUrl('')
      return
    }

    const nextUrl = URL.createObjectURL(file)
    setUrl(nextUrl)
    return () => URL.revokeObjectURL(nextUrl)
  }, [file])

  useEffect(() => {
    return () => {
      if (enhancedUrl) URL.revokeObjectURL(enhancedUrl)
      if (comparisonUrl) URL.revokeObjectURL(comparisonUrl)
    }
  }, [enhancedUrl, comparisonUrl])

  useEffect(() => {
    if (!jobId) return

    let stopped = false
    let timer: number | undefined

    const poll = async () => {
      try {
        const nextProgress = await apiClient.getProcessingProgress(jobId)
        if (stopped) return
        setProgress(nextProgress)

        if (nextProgress.overallProgress >= 100) {
          const output = await apiClient.downloadProcessedVideo(jobId)
          if (stopped) return
          setEnhancedUrl(URL.createObjectURL(output))
          setMode('compare')
          setJobState('completed')
          setNotice('Enhancement completed. Review the comparison before exporting.')
          return
        }

        timer = window.setTimeout(() => void poll(), 1000)
      } catch (error) {
        if (stopped) return
        setJobState('failed')
        setNotice(error instanceof Error ? error.message : 'Processing progress is unavailable.')
      }
    }

    void poll()
    return () => {
      stopped = true
      if (timer !== undefined) window.clearTimeout(timer)
    }
  }, [jobId])

  const clearVideo = () => {
    setFile(null)
    setEnhancedUrl('')
    setComparisonUrl('')
    setJobId(null)
    setProgress(null)
    setJobState('idle')
    setTime(0)
    setDuration(0)
    setDimensions('')
    setMode('compare')
  }

  const chooseFile = (picked?: File) => {
    if (!picked) return
    if (!isVideoFile(picked)) {
      setNotice('Choose a supported video file: MP4, MOV, AVI, WEBM, or MKV.')
      return
    }

    setNotice('')
    setFile(picked)
    setEnhancedUrl('')
    setComparisonUrl('')
    setJobId(null)
    setProgress(null)
    setJobState('idle')
    setMode('original')
  }

  const handleLoadedMetadata = (video: HTMLVideoElement) => {
    setDuration(video.duration)
    setDimensions(`${video.videoWidth} x ${video.videoHeight}`)
  }

  const syncComparison = (nextTime: number) => {
    if (comparisonVideoRef.current && Math.abs(comparisonVideoRef.current.currentTime - nextTime) > 0.08) {
      comparisonVideoRef.current.currentTime = nextTime
    }
  }

  const togglePlayback = () => {
    if (!mainVideoRef.current) return
    if (mainVideoRef.current.paused) {
      void mainVideoRef.current.play()
      if (comparisonVideoRef.current) void comparisonVideoRef.current.play()
    } else {
      mainVideoRef.current.pause()
      comparisonVideoRef.current?.pause()
    }
  }

  const updateSetting = <K extends keyof EnhancementSettings>(key: K, value: EnhancementSettings[K]) => {
    setSettings((current) => ({ ...current, [key]: value }))
  }

  const startEnhancement = async () => {
    if (!file) return

    if (!backend) {
      setJobState('planned')
      setNotice('Plan ready. Connect the FastAPI backend to run the open-weight enhancement pipeline.')
      return
    }

    setNotice('Uploading the source video and preparing the enhancement job...')
    setJobState('uploading')

    try {
      const videoId = await apiClient.uploadVideo(file)
      const nextJobId = await apiClient.startEnhancement(videoId, settings, modelId)
      setJobId(nextJobId)
      setJobState('processing')
      setProgress(null)
      setNotice('Enhancement job started. Processing will continue stage by stage.')
    } catch (error) {
      setJobState('failed')
      setNotice(error instanceof Error ? error.message : 'Could not start the enhancement job.')
    }
  }

  const analyzePrompt = async () => {
    if (!prompt.trim()) return
    if (!backend) {
      setNotice('Prompt analysis needs the backend prompt parser. Your text remains in the plan.')
      return
    }

    try {
      const result = await apiClient.analyzePrompt(prompt)
      setSettings((current) => ({ ...current, ...result.suggestedSettings, customPrompt: prompt }))
      setNotice(result.supportedOperations.length ? `Added: ${result.supportedOperations.join(', ')}.` : 'No supported operations were found in this prompt.')
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Prompt analysis failed.')
    }
  }

  const getStageState = (stage: ProcessingStage, index: number): StageState => {
    if (!file) return 'pending'
    if (progress) {
      if (progress.stage === stage) return 'active'
      if (index < progress.stageIndex) return 'complete'
      return 'pending'
    }
    if (jobState === 'completed') return 'complete'
    if (stage === 'video-validation') return 'ready'
    if (jobState === 'planned' && stage === 'enhancement-planning') return 'ready'
    return 'pending'
  }

  const displayStatus = jobState === 'idle'
    ? (file ? 'Ready to configure' : 'Awaiting source video')
    : jobState === 'planned'
      ? 'Plan ready, backend required'
      : jobState === 'uploading'
        ? 'Uploading source'
        : jobState === 'processing'
          ? progress ? `${stageLabels[progress.stage]} ${Math.round(progress.overallProgress)}%` : 'Starting pipeline'
          : jobState === 'completed'
            ? 'Output ready for review'
            : 'Needs attention'

  const renderWorkspacePage = () => {
    const pageCopy: Record<Exclude<Page, 'Studio'>, { title: string; body: string }> = {
      'Enhancement Queue': { title: 'Enhancement Queue', body: backend ? 'Queue data will appear when the job API is available.' : 'Connect the backend to load active enhancement jobs.' },
      'Processing History': { title: 'Processing History', body: backend ? 'Completed jobs will appear when history is exposed.' : 'No local processing history is available yet.' },
      'AI Models': { title: 'AI Models', body: 'The architecture registry tracks open-weight models and their licenses.' },
      'System Monitor': { title: 'System Monitor', body: backend ? 'Live GPU and storage telemetry will appear here.' : 'Connect the backend to read GPU, VRAM, and storage telemetry.' },
      Settings: { title: 'Settings', body: 'Workspace defaults and export policies will be configurable here.' },
    }
    const copy = pageCopy[page as Exclude<Page, 'Studio'>]

    return <section className="empty-page">
      <span className="section-index">WORKSPACE / {page.toUpperCase()}</span>
      <h1>{copy.title}<span>.</span></h1>
      <div className="empty-page-box">
        <div className="empty-page-icon">{page === 'AI Models' ? <Layers2 size={22} /> : <Activity size={22} />}</div>
        <h2>{copy.title}</h2>
        <p>{copy.body}</p>
        {page === 'AI Models' ? <div className="model-inventory">
          {AVAILABLE_MODELS.map((model) => <div className="model-inventory-row" key={model.id}><div><b>{model.name}</b><span>{model.purpose}</span></div><small>{model.sourceCodeLicense}</small></div>)}
        </div> : <div className={`offline-tag ${backend ? 'online-tag' : ''}`}><span className={`status-dot ${backend ? 'online' : ''}`} /> {backend ? 'BACKEND CONNECTED' : 'BACKEND NOT CONNECTED'}</div>}
      </div>
    </section>
  }

  return <div className="app-shell">
    <aside className="sidebar">
      <div className="brand"><div className="brand-mark"><span /><span /><span /></div><div><b>TRIKON</b><small>VIDEO AI</small></div><span className="brand-version">STUDIO</span></div>
      <div className="nav-caption">WORKSPACE</div>
      <nav>{([
        ['Studio', MonitorPlay],
        ['Enhancement Queue', Layers2],
        ['Processing History', History],
        ['AI Models', Sparkles],
        ['System Monitor', Activity],
        ['Settings', Settings2],
      ] as Array<[Page, typeof MonitorPlay]>).map(([label, Icon]) => <button key={label} className={`nav-item ${page === label ? 'active' : ''}`} onClick={() => setPage(label)}><Icon size={17} /><span>{label}</span>{label === 'Enhancement Queue' && jobState === 'processing' && <i>1</i>}</button>)}</nav>
      <div className="sidebar-bottom"><div className="backend-line"><span className={`status-dot ${backend ? 'online' : ''}`} /><span>BACKEND</span><strong>{backend ? 'CONNECTED' : 'NOT CONNECTED'}</strong></div><div className="connection-url">{backendStatus.apiUrl.replace(/^https?:\/\//, '')}</div><div className="sidebar-help"><CircleHelp size={15} /> Help and documentation <span>↗</span></div><div className="user-chip"><div className="avatar">T</div><div><b>Local workstation</b><small>Personal workspace</small></div><ChevronDown size={14} /></div></div>
    </aside>

    <main className="main-area">
      <header className="topbar"><div className="breadcrumbs"><span>WORKSPACE</span><span className="slash">/</span><b>{page.toUpperCase()}</b></div><div className="top-actions"><div className={`connection-pill ${backend ? 'connected' : ''}`}><span className={`status-dot ${backend ? 'online' : ''}`} />{backend ? 'Backend online' : 'Backend offline'}</div><button className="icon-button" aria-label="Settings" onClick={() => setPage('Settings')}><Settings2 size={17} /></button><button className="avatar small" aria-label="Local workstation">T</button></div></header>

      {page !== 'Studio' ? renderWorkspacePage() : <motion.section className="studio" initial={reduced ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .3 }}>
        <div className="page-heading"><div><div className="eyebrow"><span>VIDEO WORKSPACE</span><span className="eyebrow-rule" /><span>PIPELINE READY</span></div><h1>Enhance Video<span>.</span></h1><p>Plan a staged enhancement that preserves the source, audio, and content.</p></div><div className="runtime"><div><span className="runtime-icon"><Gauge size={15} /></span><span>GPU DEVICE</span><b>{systemStatus?.gpuDevice || 'Not connected'}</b></div><div><span className="runtime-icon"><HardDrive size={15} /></span><span>AVAILABLE VRAM</span><b>{systemStatus?.vramTotal ? `${Math.round(systemStatus.vramTotal / 1024)} GB` : 'Not reported'}</b></div><div><span className="runtime-icon"><Sparkles size={15} /></span><span>ACTIVE MODEL</span><b>{selectedModel?.name || 'Not selected'}</b></div></div></div>

        <div className="workspace-grid">
          <section className="preview-column"><div className="section-head"><div><span className="section-index">01</span><h2>Preview</h2></div><span className="mono muted">{file ? displayStatus.toUpperCase() : 'AWAITING INPUT'}</span></div>
            <div className="preview-frame">
              <div className="preview-top"><div><span className="live-indicator" />{file ? 'SOURCE MONITOR' : 'NO SOURCE LOADED'}</div><div className="mono">{file ? `ORIGINAL / ${dimensions || 'READING METADATA'}` : 'READY'}</div></div>
              <div className="video-stage" onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); chooseFile(event.dataTransfer.files[0]) }}>
                {url ? <>
                  {mode === 'enhanced' && enhancedUrl ? <video ref={mainVideoRef} src={enhancedUrl} onLoadedMetadata={(event) => handleLoadedMetadata(event.currentTarget)} onTimeUpdate={(event) => { setTime(event.currentTarget.currentTime); syncComparison(event.currentTarget.currentTime) }} onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} playsInline /> : <video ref={mainVideoRef} src={url} onLoadedMetadata={(event) => handleLoadedMetadata(event.currentTarget)} onTimeUpdate={(event) => { setTime(event.currentTarget.currentTime); syncComparison(event.currentTarget.currentTime) }} onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} playsInline />}
                  {mode === 'compare' && enhancedUrl && <div className="comparison-overlay" style={{ clipPath: `inset(0 ${100 - divider}% 0 0)` }}><video ref={comparisonVideoRef} src={enhancedUrl} muted playsInline /></div>}
                  <div className="video-label left">{mode === 'enhanced' && enhancedUrl ? 'ENHANCED' : 'ORIGINAL'} <span>{dimensions || 'READING'}</span></div>
                  {mode === 'compare' && <div className="video-label right">ENHANCED <span>{enhancedUrl ? dimensions : 'OUTPUT PENDING'}</span></div>}
                  {mode === 'compare' && enhancedUrl && <><input className="divider-range" aria-label="Comparison divider" type="range" min="8" max="92" value={divider} onChange={(event) => setDivider(Number(event.target.value))} /><div className="divider-line" style={{ left: `${divider}%` }}><span>↔</span></div></>}
                </> : <button className="dropzone" onClick={() => inputRef.current?.click()}><div className="upload-symbol"><Upload size={23} /></div><b>Drop a video to begin</b><span>or browse your files</span><em>MP4 / MOV / AVI / WEBM / MKV</em></button>}
                <input ref={inputRef} hidden type="file" accept="video/*,.mkv" onChange={(event) => chooseFile(event.target.files?.[0])} />
                {file && <button className="fullscreen" aria-label="Fullscreen" onClick={() => mainVideoRef.current?.requestFullscreen()}><Maximize size={15} /></button>}
              </div>
              <div className="player-controls"><button className="play-button" onClick={togglePlayback} disabled={!file} aria-label={playing ? 'Pause' : 'Play'}>{playing ? <Pause size={14} fill="currentColor" /> : <Play size={14} fill="currentColor" />}</button><span className="timecode">{formatTime(time)} <i>/</i> {formatTime(duration)}</span><input aria-label="Video timeline" className="timeline" type="range" min="0" max={duration || 1} step=".1" value={time} disabled={!file} onChange={(event) => { const nextTime = Number(event.target.value); setTime(nextTime); if (mainVideoRef.current) mainVideoRef.current.currentTime = nextTime; syncComparison(nextTime) }} /><button className="icon-button player-icon" aria-label="Volume"><Volume2 size={16} /></button><button className="icon-button player-icon" aria-label="Fullscreen" onClick={() => mainVideoRef.current?.requestFullscreen()} disabled={!file}><Maximize size={15} /></button></div>
              <div className="compare-tabs"><span>VIEW</span>{(['compare', 'original', 'enhanced'] as ViewMode[]).map((view) => <button key={view} disabled={view === 'enhanced' && !enhancedUrl} className={mode === view ? 'selected' : ''} onClick={() => setMode(view)}>{view === 'compare' ? 'Compare' : view === 'original' ? 'Original' : 'Enhanced'}{view === 'enhanced' && !enhancedUrl && <span className="soon">PENDING</span>}</button>)}</div>
            </div>
            <div className="source-strip">{file ? <><div className="file-icon"><Film size={17} /></div><div className="file-details"><b>{file.name}</b><span>{dimensions || 'Reading dimensions'} <i>/</i> {duration ? formatTime(duration) : 'Reading duration'} <i>/</i> {formatBytes(file.size)}</span></div><span className="source-badge">SOURCE</span><button className="text-action" onClick={() => inputRef.current?.click()}>Replace</button><button className="text-action" onClick={clearVideo}>Remove</button></> : <div className="empty-source"><Film size={16} /> Your source video will appear here</div>}</div>
          </section>

          <aside className={`controls-column ${mobileControls ? 'show' : ''}`}><div className="section-head controls-title"><div><span className="section-index">02</span><h2>Configure</h2></div><button className="reset-button" onClick={() => setSettings(DEFAULT_ENHANCEMENT_SETTINGS)}><RotateCcw size={13} /> Reset</button></div>
            <div className="control-block"><label className="field-label" htmlFor="profile">ENHANCEMENT PROFILE</label><select id="profile" value={settings.profile} onChange={(event) => updateSetting('profile', event.target.value as EnhancementSettings['profile'])}>{profileOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select></div>
            <div className="control-block"><label className="field-label" htmlFor="resolution">OUTPUT RESOLUTION <span className="field-note">PRESERVES ASPECT RATIO</span></label><select id="resolution" value={settings.outputResolution} onChange={(event) => updateSetting('outputResolution', event.target.value as EnhancementSettings['outputResolution'])}>{(['original', '720p', '1080p', '1440p', '4k'] as EnhancementSettings['outputResolution'][]).map((resolution) => <option key={resolution} value={resolution}>{resolution === 'original' ? 'Original' : resolution.toUpperCase()}</option>)}</select></div>
            <div className="control-block model-block"><label className="field-label" htmlFor="model">UPSCALE MODEL</label><select id="model" value={modelId} onChange={(event) => setModelId(event.target.value)}>{AVAILABLE_MODELS.filter((model) => model.category === 'upscaling').map((model) => <option key={model.id} value={model.id}>{model.name}</option>)}</select><span className="model-foot"><span className={`status-dot ${backend ? 'online' : ''}`} />{backend ? 'Availability from backend' : 'Availability unverified'} <a href={selectedModel?.documentation} target="_blank" rel="noreferrer">Docs ↗</a></span></div>

            <div className="pipeline-config"><div className="field-label">ENHANCEMENT PIPELINE <span className="field-note">OPEN-WEIGHT</span></div>{[
              ['denoising', 'SCUNet', 'Noise removal'],
              ['artifacts', 'SwinIR', 'Artifact reduction'],
              ['lowLight', 'Zero-DCE++', 'Lighting improvement'],
              ['interpolation', 'RIFE', 'Optional frame interpolation'],
            ].map(([key, label, purpose]) => <label className="pipeline-config-row" key={key}><span className="pipeline-check"><input type="checkbox" checked={enabledStages[key as keyof typeof enabledStages]} onChange={(event) => setEnabledStages((current) => ({ ...current, [key]: event.target.checked }))} /><i /></span><span><b>{label}</b><small>{purpose}</small></span></label>)}</div>

            <div className="sliders-block"><div className="field-label">IMAGE ADJUSTMENTS <span className="field-note">MANUAL</span></div>{[
              ['Sharpness', 'sharpness', 100, 0],
              ['Noise reduction', 'noiseReduction', 100, 0],
              ['Brightness', 'brightness', 50, -50],
              ['Contrast', 'contrast', 50, -50],
              ['Saturation', 'saturation', 50, -50],
              ['Artifact reduction', 'compressionArtifactReduction', 100, 0],
            ].map(([label, key, max, min]) => <label className="slider-row" key={key as string}><span>{label}</span><b>{settings[key as keyof EnhancementSettings] as number}</b><input type="range" min={min as number} max={max as number} value={settings[key as keyof EnhancementSettings] as number} onChange={(event) => updateSetting(key as keyof EnhancementSettings, Number(event.target.value) as never)} /></label>)}</div>
            <div className="toggle-list">{[['preserveOriginalAudio', 'Preserve original audio'], ['preserveAspectRatio', 'Preserve aspect ratio'], ['contentPreservation', 'Content preservation'], ['gpuAcceleration', 'GPU acceleration']].map(([key, label]) => <label key={key}><span>{label}</span><input type="checkbox" checked={settings[key as keyof EnhancementSettings] as boolean} onChange={(event) => updateSetting(key as keyof EnhancementSettings, event.target.checked as never)} /><i /></label>)}</div>
            <button className="start-button" onClick={() => void startEnhancement()} disabled={!file || jobState === 'uploading' || jobState === 'processing'}><Sparkles size={16} />{jobState === 'uploading' ? 'Uploading source' : jobState === 'processing' ? 'Pipeline running' : 'Run enhancement'}<span>↗</span></button><div className="honesty-note"><Info size={14} /><span>{backend ? 'The connected backend will execute the configured stages and return the rendered MP4.' : 'The plan is ready. A compatible backend is required to execute model inference.'}</span></div>
          </aside>
        </div>

        <section className="pipeline-section"><div className="prompt-title"><div><span className="section-index">03</span><h2>Pipeline status</h2></div><span className="mono muted">{displayStatus.toUpperCase()}</span></div><div className="pipeline-list">{PIPELINE_STAGES.map((stage, index) => { const state = getStageState(stage.id, index); return <div className={`pipeline-item ${state}`} key={stage.id}><span className="pipeline-number">{String(index + 1).padStart(2, '0')}</span><span className="pipeline-state" aria-label={state} /> <div><b>{stage.label}</b><small>{stage.id === 'frame-processing' ? `${enabledStages.denoising ? 'SCUNet, ' : ''}${enabledStages.artifacts ? 'SwinIR, ' : ''}${enabledStages.lowLight ? 'Zero-DCE++, ' : ''}${selectedModel?.name || 'upscaling model'}${enabledStages.interpolation ? ', RIFE' : ''}` : modelPurpose[stage.id] || 'Pipeline checkpoint'}</small></div><em>{state === 'complete' ? 'DONE' : state === 'active' ? `${Math.round(progress?.overallProgress || 0)}%` : state === 'ready' ? 'READY' : state === 'failed' ? 'FAILED' : 'PENDING'}</em></div> })}</div>{progress && <div className="progress-summary"><div><span>FRAMES</span><b>{progress.framesCurrent.toLocaleString()} / {progress.framesTotal.toLocaleString()}</b></div><div><span>GPU UTILIZATION</span><b>{progress.gpuUtilization}%</b></div><div><span>EST. REMAINING</span><b>{progress.estimatedRemainingSeconds ? formatTime(progress.estimatedRemainingSeconds) : 'Calculating'}</b></div></div>}</section>

        <section className="prompt-section"><div className="prompt-title"><div><span className="section-index">04</span><h2>Describe your intent</h2></div><span className="mono muted">OPTIONAL PLAN INPUT</span></div><div className="prompt-body"><textarea value={prompt} onChange={(event) => setPrompt(event.target.value)} placeholder="Describe how you want to enhance your video..." /><button onClick={() => void analyzePrompt()} disabled={!prompt.trim()}><Sparkles size={15} /> Analyze prompt</button></div><div className="prompt-suggestions">{['Improve clarity and text readability', 'Reduce noise and compression artifacts', 'Make the footage brighter', 'Enhance resolution while preserving details'].map((suggestion) => <button key={suggestion} onClick={() => setPrompt(suggestion)}><Plus size={13} />{suggestion}</button>)}</div></section>

        <section className="export-section"><div><span className="section-index">05</span><h2>Review and export</h2><p>{jobState === 'completed' ? 'The rendered output is ready. Check the comparison before downloading.' : 'The enhanced video and before-after comparison become available after processing completes.'}</p></div><div className="export-actions"><a className={`export-button ${enhancedUrl ? '' : 'disabled'}`} href={enhancedUrl || undefined} download={file ? `${file.name.replace(/\.[^.]+$/, '')}-enhanced.mp4` : undefined} aria-disabled={!enhancedUrl} onClick={(event) => { if (!enhancedUrl) event.preventDefault() }}><Download size={15} /> Download enhanced MP4</a><a className={`export-button secondary ${comparisonUrl ? '' : 'disabled'}`} href={comparisonUrl || undefined} download={file ? `${file.name.replace(/\.[^.]+$/, '')}-before-after.mp4` : undefined} aria-disabled={!comparisonUrl} onClick={(event) => { if (!comparisonUrl) event.preventDefault() }}><Download size={15} /> Download comparison</a></div></section>

        <footer className="studio-footer"><span><MonitorPlay size={13} /> TRIKON VIDEO AI</span><span>STAGED ENHANCEMENT WORKSPACE</span><span>SESSION <i>/</i> {backend ? <><Wifi size={13} /> API CONNECTED</> : <><CloudOff size={13} /> OFFLINE PLAN</>}</span></footer>
      </motion.section>}

      {notice && <div role="status" className="toast"><Info size={16} /><span>{notice}</span><button onClick={() => setNotice('')} aria-label="Dismiss"><X size={16} /></button></div>}
      <button className="mobile-adjust" onClick={() => setMobileControls(!mobileControls)}><SlidersHorizontal size={16} /> {mobileControls ? 'Close controls' : 'Adjust video'}</button>
    </main>
  </div>
}

export default App
