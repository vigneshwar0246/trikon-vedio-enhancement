import { useEffect, useRef, useState } from 'react'
import { Activity, ChevronDown, CircleHelp, Clock3, CloudOff, Command, Film, Gauge, HardDrive, History, Info, Layers2, Maximize, MonitorPlay, Play, Plus, RotateCcw, Settings2, SlidersHorizontal, Sparkles, Upload, Volume2, Wifi, X } from 'lucide-react'
import { motion, useReducedMotion } from 'framer-motion'
import './styles/globals.css'

const API = import.meta.env.VITE_API_URL || 'http://localhost:8000'
type Mode = 'compare' | 'original' | 'enhanced'
const profiles = ['Auto Enhance', 'Screen Recording', 'Natural Footage', 'Low Light', 'Noise Reduction', 'Compression Recovery', 'Custom']
const models = ['Real-ESRGAN General x4v3', 'RealESRGAN x2plus', 'RealESRNet x4plus', 'RealESRGAN x4plus', 'SwinIR']

function App() {
  const reduced = useReducedMotion()
  const inputRef = useRef<HTMLInputElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const [backend, setBackend] = useState(false)
  const [file, setFile] = useState<File | null>(null)
  const [url, setUrl] = useState('')
  const [mode, setMode] = useState<Mode>('compare')
  const [playing, setPlaying] = useState(false)
  const [time, setTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [divider, setDivider] = useState(50)
  const [profile, setProfile] = useState(profiles[0])
  const [model, setModel] = useState(models[0])
  const [prompt, setPrompt] = useState('')
  const [notice, setNotice] = useState('')
  const [page, setPage] = useState('Studio')
  const [mobileControls, setMobileControls] = useState(false)
  const [settings, setSettings] = useState({ sharpness: 50, noise: 38, brightness: 0, contrast: 0, saturation: 0, artifacts: 45 })

  useEffect(() => { const check = () => fetch(`${API}/health`).then(r => setBackend(r.ok)).catch(() => setBackend(false)); check(); const id = window.setInterval(check, 10000); return () => clearInterval(id) }, [])
  useEffect(() => { if (!file) return; const next = URL.createObjectURL(file); setUrl(next); return () => URL.revokeObjectURL(next) }, [file])
  const chooseFile = (picked?: File) => { if (!picked) return; if (!picked.type.startsWith('video/')) { setNotice('Choose a supported video file to continue.'); return } setNotice(''); setFile(picked); setPlaying(false); setMode('original') }
  const togglePlayback = () => { if (!videoRef.current) return; if (videoRef.current.paused) void videoRef.current.play(); else videoRef.current.pause() }
  const fmt = (seconds: number) => `${Math.floor(seconds / 60).toString().padStart(2, '0')}:${Math.floor(seconds % 60).toString().padStart(2, '0')}`
  const begin = () => setNotice(backend ? 'Processing endpoints are not implemented by this backend yet.' : 'Connect the FastAPI backend to start a real enhancement job.')

  return <div className="app-shell">
    <aside className="sidebar">
      <div className="brand"><div className="brand-mark"><span/><span/><span/></div><div><b>TRIKON</b><small>VIDEO AI</small></div><span className="brand-version">STUDIO</span></div>
      <div className="nav-caption">WORKSPACE</div>
      <nav>{[['Studio',MonitorPlay],['Enhancement Queue',Layers2],['Processing History',History],['AI Models',Sparkles],['System Monitor',Activity],['Settings',Settings2]].map(([label,Icon])=><button key={label as string} className={`nav-item ${page===label?'active':''}`} onClick={()=>setPage(label as string)}><Icon size={17}/><span>{label as string}</span>{label==='Enhancement Queue'&&<i>0</i>}</button>)}</nav>
      <div className="sidebar-bottom"><div className="backend-line"><span className={`status-dot ${backend?'online':''}`}/><span>BACKEND</span><strong>{backend?'CONNECTED':'NOT CONNECTED'}</strong></div><div className="connection-url">{API.replace(/^https?:\/\//,'')}</div><div className="sidebar-help"><CircleHelp size={15}/> Help & documentation <span>↗</span></div><div className="user-chip"><div className="avatar">T</div><div><b>Local workstation</b><small>Personal workspace</small></div><ChevronDown size={14}/></div></div>
    </aside>
    <main className="main-area">
      <header className="topbar"><div className="breadcrumbs"><span>WORKSPACE</span><span className="slash">/</span><b>{page.toUpperCase()}</b></div><div className="top-actions"><div className={`connection-pill ${backend?'connected':''}`}><span className="status-dot"/>{backend?'Backend online':'Backend offline'}</div><button className="icon-button" aria-label="Settings" onClick={()=>setPage('Settings')}><Settings2 size={17}/></button><button className="avatar small">T</button></div></header>
      {page==='Studio' ? <motion.section className="studio" initial={reduced?false:{opacity:0,y:8}} animate={{opacity:1,y:0}} transition={{duration:.3}}>
        <div className="page-heading"><div><div className="eyebrow"><span>VIDEO WORKSPACE</span><span className="eyebrow-rule"/>01 / STUDIO</div><h1>Enhance Video<span>.</span></h1><p>Bring your footage into focus. Every frame, considered.</p></div><div className="runtime"><div><span className="runtime-icon"><Gauge size={15}/></span><span>GPU DEVICE</span><b>{backend?'Not available':'Not connected'}</b></div><div><span className="runtime-icon"><HardDrive size={15}/></span><span>AVAILABLE VRAM</span><b>—</b></div><div><span className="runtime-icon"><Sparkles size={15}/></span><span>ACTIVE MODEL</span><b>{file?model:'—'}</b></div></div></div>
        <div className="workspace-grid">
          <section className="preview-column"><div className="section-head"><div><span className="section-index">01</span><h2>Preview</h2></div><span className="mono muted">{file?'SOURCE FOOTAGE':'AWAITING INPUT'}</span></div>
            <div className="preview-frame">
              <div className="preview-top"><div><span className="live-indicator"/>{file?'SOURCE MONITOR':'NO SOURCE LOADED'}</div><div className="mono">{file?'ORIGINAL · '+(videoRef.current?.videoWidth||'—')+' × '+(videoRef.current?.videoHeight||'—'):'READY'}</div></div>
              <div className="video-stage" onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();chooseFile(e.dataTransfer.files[0])}}>
                {url?<><video ref={videoRef} src={url} onLoadedMetadata={e=>setDuration(e.currentTarget.duration)} onTimeUpdate={e=>setTime(e.currentTarget.currentTime)} onPlay={()=>setPlaying(true)} onPause={()=>setPlaying(false)} playsInline />{mode==='compare'&&<div className="comparison-overlay" style={{clipPath:`inset(0 ${100-divider}% 0 0)`}}><video src={url} muted playsInline /></div>}<div className="video-label left">{mode==='enhanced'?'ENHANCED':'ORIGINAL'} <span>{videoRef.current?.videoWidth||'—'} × {videoRef.current?.videoHeight||'—'}</span></div>{mode==='compare'&&<><div className="video-label right">ENHANCED <span>OUTPUT NOT AVAILABLE</span></div><input className="divider-range" aria-label="Comparison divider" type="range" min="8" max="92" value={divider} onChange={e=>setDivider(Number(e.target.value))}/><div className="divider-line" style={{left:`${divider}%`}}><span>↔</span></div></>}</>:<button className="dropzone" onClick={()=>inputRef.current?.click()}><div className="upload-symbol"><Upload size={23}/></div><b>Drop a video to begin</b><span>or browse your files</span><em>MP4 · MOV · AVI · WEBM</em></button>}
                {!file&&<input ref={inputRef} hidden type="file" accept="video/*" onChange={e=>chooseFile(e.target.files?.[0])}/>}
                {file&&<button className="fullscreen" aria-label="Fullscreen" onClick={()=>videoRef.current?.requestFullscreen()}><Maximize size={15}/></button>}
              </div>
              <div className="player-controls"><button className="play-button" onClick={togglePlayback} disabled={!file} aria-label={playing?'Pause':'Play'}><Play size={16} fill="currentColor"/></button><span className="timecode">{fmt(time)} <i>/</i> {fmt(duration)}</span><input aria-label="Video timeline" className="timeline" type="range" min="0" max={duration||1} step=".1" value={time} disabled={!file} onChange={e=>{const n=Number(e.target.value);setTime(n);if(videoRef.current)videoRef.current.currentTime=n}}/><button className="icon-button player-icon" aria-label="Volume"><Volume2 size={16}/></button><button className="icon-button player-icon" aria-label="Fullscreen" onClick={()=>videoRef.current?.requestFullscreen()} disabled={!file}><Maximize size={15}/></button></div>
              <div className="compare-tabs"><span>VIEW</span>{(['compare','original','enhanced'] as Mode[]).map(m=><button key={m} disabled={m==='enhanced'&&!!file} className={mode===m?'selected':''} onClick={()=>setMode(m)}>{m==='compare'?'Compare':m==='original'?'Original':'Enhanced'}{m==='enhanced'&&file&&<span className="soon">LOCKED</span>}</button>)}</div>
            </div>
            <div className="source-strip">{file?<><div className="file-icon"><Film size={17}/></div><div className="file-details"><b>{file.name}</b><span>{videoRef.current?.videoWidth||'—'} × {videoRef.current?.videoHeight||'—'} <i>·</i> {duration?fmt(duration):'Reading duration'} <i>·</i> {(file.size/1048576).toFixed(1)} MB</span></div><span className="source-badge">SOURCE</span><button className="text-action" onClick={()=>{setFile(null);setUrl('')}}>Replace</button></>:<div className="empty-source"><Film size={16}/> Your source video will appear here</div>}</div>
          </section>
          <aside className={`controls-column ${mobileControls?'show':''}`}><div className="section-head controls-title"><div><span className="section-index">02</span><h2>Adjust</h2></div><button className="reset-button" onClick={()=>setSettings({sharpness:50,noise:38,brightness:0,contrast:0,saturation:0,artifacts:45})}><RotateCcw size={13}/> Reset</button></div>
            <div className="control-block"><label className="field-label">ENHANCEMENT PROFILE</label><select value={profile} onChange={e=>setProfile(e.target.value)}>{profiles.map(p=><option key={p}>{p}</option>)}</select></div>
            <div className="control-block"><label className="field-label">OUTPUT RESOLUTION <span className="field-note">Backend capability unavailable</span></label><select defaultValue="Original"><option>Original</option>{['720p','1080p','1440p','4K'].map(x=><option key={x} disabled>{x} · unavailable</option>)}</select></div>
            <div className="control-block model-block"><label className="field-label">AI MODEL</label><select value={model} onChange={e=>setModel(e.target.value)}>{models.map(m=><option key={m}>{m}</option>)}</select><span className="model-foot"><span className="status-dot"/>Availability unverified <a href="https://github.com/xinntao/Real-ESRGAN" target="_blank" rel="noreferrer">Docs ↗</a></span></div>
            <div className="sliders-block"><div className="field-label">IMAGE ADJUSTMENTS <span className="field-note">MANUAL</span></div>{([['Sharpness','sharpness',100],['Noise reduction','noise',100],['Brightness','brightness',100],['Contrast','contrast',100],['Saturation','saturation',100],['Artifact reduction','artifacts',100]] as const).map(([label,key,max])=><label className="slider-row" key={key}><span>{label}</span><b>{settings[key]}</b><input type="range" min={key==='brightness'||key==='contrast'||key==='saturation'?-50:0} max={key==='brightness'||key==='contrast'||key==='saturation'?50:max} value={settings[key]} onChange={e=>setSettings({...settings,[key]:Number(e.target.value)})}/></label>)}</div>
            <div className="toggle-list">{[['Preserve original audio',true],['Preserve aspect ratio',true],['Content preservation',true],['GPU acceleration',false]].map(([label,on])=><label key={label as string}><span>{label as string}</span><input type="checkbox" defaultChecked={on as boolean}/><i/></label>)}</div>
            <button className="start-button" onClick={begin} disabled={!file}><Sparkles size={16}/> Start enhancement <span>↗</span></button><div className="honesty-note"><Info size={14}/><span>Enhancement runs locally when a compatible backend and model are available.</span></div>
          </aside>
        </div>
        <section className="prompt-section"><div className="prompt-title"><div><span className="section-index">03</span><h2>Describe your intent</h2></div><span className="mono muted">NATURAL LANGUAGE</span></div><div className="prompt-body"><textarea value={prompt} onChange={e=>setPrompt(e.target.value)} placeholder="Describe how you want to enhance your video..."/><button onClick={()=>setNotice(backend?'Prompt analysis endpoint is not available yet.':'Connect the backend to analyze enhancement prompts.')} disabled={!prompt.trim()}><Sparkles size={15}/> Analyze prompt</button></div><div className="prompt-suggestions">{['Improve clarity and text readability','Reduce noise and compression artifacts','Make the footage brighter','Enhance resolution while preserving details'].map(s=><button key={s} onClick={()=>setPrompt(s)}><Plus size={13}/>{s}</button>)}</div></section>
        <footer className="studio-footer"><span><Command size={13}/> TRIKON VIDEO AI</span><span>LOCAL PROCESSING WORKSPACE</span><span>SESSION 01 <i>·</i> {backend?<><Wifi size={13}/> API CONNECTED</>:<><CloudOff size={13}/> OFFLINE MODE</>}</span></footer>
      </motion.section>:<section className="empty-page"><span className="section-index">WORKSPACE / {page.toUpperCase()}</span><h1>{page}<span>.</span></h1><div className="empty-page-box"><div className="empty-page-icon"><Clock3 size={22}/></div><h2>{page==='System Monitor'?'Live system telemetry unavailable':page==='Processing History'?'No processing history yet':page==='AI Models'?'Model inventory unavailable':page==='Settings'?'Workspace settings':'Queue is empty'}</h2><p>{backend?'This backend does not expose this information yet.':'Connect the local FastAPI backend to load verified data.'}</p>{!backend&&<div className="offline-tag"><span className="status-dot"/> BACKEND NOT CONNECTED</div>}</div></section>}
      {notice&&<div role="status" className="toast"><Info size={16}/><span>{notice}</span><button onClick={()=>setNotice('')} aria-label="Dismiss"><X size={16}/></button></div>}
      <button className="mobile-adjust" onClick={()=>setMobileControls(!mobileControls)}><SlidersHorizontal size={16}/> {mobileControls?'Close controls':'Adjust video'}</button>
    </main>
  </div>
}
export default App
