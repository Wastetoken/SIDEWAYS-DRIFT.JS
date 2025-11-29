
import React, { useState, useEffect } from 'react';
import { Settings, X, Car, Upload, Volume2, VolumeX, Zap, Activity, Sliders, Rewind, Play, Pause, LayoutGrid, Home, Save } from 'lucide-react';
import { GameParams, GameAssets, SynthConfig, TrackConfig } from '../types';
import { CAR_PRESETS, ASSETS, TRACK_LIST } from '../constants';

interface UIOverlayProps {
    params: GameParams;
    onParamChange: (key: keyof GameParams, value: any) => void;
    onAssetChange: (key: keyof GameAssets, file: File | string) => void;
    isOpen: boolean;
    setIsOpen: (v: boolean) => void;
    isReplaying: boolean;
    setIsReplaying: (v: boolean) => void;
    onOpenMapMaker: () => void;
    currentTrackId?: string;
    onTrackSelect?: (track: TrackConfig) => void;
    gameMode: 'freeroam' | 'arcade';
    onExitToMainMenu: () => void;
}

const NoteButton: React.FC<{ freq: number, label: string, isActive: boolean, onClick: (f: number) => void }> = ({ freq, label, isActive, onClick }) => (
    <button
        onClick={() => onClick(freq)}
        className={`
            flex-1 h-12 rounded-sm border-b-4 text-[10px] font-bold flex items-end justify-center pb-1
            transition-all active:scale-95
            ${isActive 
                ? 'bg-indigo-500 border-indigo-700 text-white shadow-[0_0_10px_rgba(99,102,241,0.5)]' 
                : 'bg-neutral-800 border-neutral-950 text-neutral-500 hover:bg-neutral-700'
            }
        `}
    >
        {label}
    </button>
);

const SynthSlider: React.FC<{ label: string, value: number, min: number, max: number, step: number, onChange: (v: number) => void }> = ({ label, value, min, max, step, onChange }) => (
    <div className="space-y-1">
        <div className="flex justify-between items-end">
            <label className="text-[10px] uppercase font-bold text-gray-500">{label}</label>
            <span className="text-xs font-mono text-indigo-400">{value.toFixed(step < 1 ? 2 : 0)}</span>
        </div>
        <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(parseFloat(e.target.value))} className="w-full" />
    </div>
);

const ControlGroup: React.FC<{ 
    label: string; 
    value: number; 
    min: number; 
    max: number; 
    step: number; 
    onChange: (val: number) => void;
}> = ({ label, value, min, max, step, onChange }) => (
    <div className="space-y-1 bg-[#222] p-3 rounded-xl border border-white/5 shadow-sm">
        <div className="flex justify-between text-sm mb-2">
            <label className="text-gray-300 font-medium">{label}</label>
            <span className="text-indigo-400 font-mono text-xs bg-black/30 px-1.5 py-0.5 rounded border border-white/5">{value.toFixed(3)}</span>
        </div>
        <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(parseFloat(e.target.value))} className="w-full" />
    </div>
);

export const UIOverlay: React.FC<UIOverlayProps> = ({ 
    params, 
    onParamChange, 
    onAssetChange,
    isOpen, 
    setIsOpen,
    isReplaying,
    setIsReplaying,
    onOpenMapMaker,
    currentTrackId,
    onTrackSelect,
    gameMode,
    onExitToMainMenu
}) => {
    const [activeTab, setActiveTab] = useState<'garage' | 'tuning' | 'audio' | 'synth'>('garage');
    
    // Replay UI State
    const [replayProgress, setReplayProgress] = useState(0);
    const [replayIsPaused, setReplayIsPaused] = useState(false);
    const [replaySpeed, setReplaySpeed] = useState(1.0);

    const [saveStatus, setSaveStatus] = useState<string>('');

    // Listen for updates from GameCanvas
    useEffect(() => {
        const handleUpdate = (e: CustomEvent) => {
            const { current, total, isPlaying, speed } = e.detail;
            setReplayProgress(current / total);
            setReplayIsPaused(!isPlaying);
            setReplaySpeed(speed);
        };
        window.addEventListener('replay-update', handleUpdate as EventListener);
        return () => window.removeEventListener('replay-update', handleUpdate as EventListener);
    }, []);

    const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>, key: keyof GameAssets) => {
        if (e.target.files && e.target.files[0]) {
            onAssetChange(key, e.target.files[0]);
        }
    };

    const updateSynth = (key: keyof SynthConfig, value: any) => {
        onParamChange('synthConfig', { ...params.synthConfig, [key]: value });
    };

    const handleReplayAction = (type: string, value?: number) => {
        window.dispatchEvent(new CustomEvent('replay-control', { detail: { type, value } }));
    };

    const handleManualSave = () => {
        // Force trigger the debounced save in App.tsx by updating params slightly or relying on App to read state
        setSaveStatus('Saved to Track!');
        setTimeout(() => setSaveStatus(''), 2000);
    };

    const NOTES = [
        { l: 'C', f: 65.41 }, { l: 'C#', f: 69.30 }, { l: 'D', f: 73.42 }, { l: 'D#', f: 77.78 },
        { l: 'E', f: 82.41 }, { l: 'F', f: 87.31 }, { l: 'F#', f: 92.50 }, { l: 'G', f: 98.00 },
        { l: 'G#', f: 103.83 }, { l: 'A', f: 110.00 }, { l: 'A#', f: 116.54 }, { l: 'B', f: 123.47 }
    ];

    return (
        <>
            <style>{`
                input[type=range] { -webkit-appearance: none; background: transparent; }
                input[type=range]::-webkit-slider-thumb {
                    -webkit-appearance: none; height: 16px; width: 16px; border-radius: 50%;
                    background: #d4d4d4;
                    border: 2px solid #171717;
                    box-shadow: 0 1px 3px rgba(0,0,0,0.5);
                    margin-top: -6px; cursor: pointer;
                }
                input[type=range]::-webkit-slider-runnable-track {
                    width: 100%; height: 4px; cursor: pointer; background: #404040;
                    border-radius: 2px;
                }
                input[type=range]:focus { outline: none; }
                
                /* Custom Scrollbar */
                ::-webkit-scrollbar { width: 6px; }
                ::-webkit-scrollbar-track { background: #1a1a1a; }
                ::-webkit-scrollbar-thumb { background: #404040; border-radius: 3px; }
            `}</style>

            {/* REPLAY CONTROL BAR */}
            {isReplaying && (
                <div className="absolute bottom-0 left-0 right-0 z-50 p-6 pb-8 bg-gradient-to-t from-black via-black/90 to-transparent flex flex-col gap-4 animate-in slide-in-from-bottom-10 duration-300 pb-[env(safe-area-inset-bottom)]">
                    <div className="w-full relative h-6 flex items-center group">
                         <div className="absolute inset-x-0 h-1 bg-white/20 rounded-full overflow-hidden">
                            <div className="h-full bg-red-500 transition-all duration-75" style={{ width: `${replayProgress * 100}%` }}></div>
                         </div>
                         <input 
                            type="range" 
                            min={0} max={1} step={0.001} 
                            value={replayProgress} 
                            onChange={(e) => handleReplayAction('seek', parseFloat(e.target.value))}
                            className="absolute inset-0 opacity-0 cursor-pointer"
                         />
                    </div>

                    <div className="flex items-center justify-between max-w-lg mx-auto w-full">
                        <div className="flex gap-4">
                            <button 
                                onClick={() => handleReplayAction('togglePause')}
                                className="w-12 h-12 rounded-full bg-white text-black flex items-center justify-center hover:scale-105 active:scale-95 transition-all"
                            >
                                {replayIsPaused ? <Play fill="currentColor" /> : <Pause fill="currentColor" />}
                            </button>
                            <div className="flex bg-white/10 rounded-full p-1 border border-white/10">
                                {[0.5, 1.0, 2.0].map(s => (
                                    <button 
                                        key={s}
                                        onClick={() => handleReplayAction('speed', s)}
                                        className={`px-3 py-1 rounded-full text-xs font-bold transition-all ${replaySpeed === s ? 'bg-white text-black' : 'text-gray-400 hover:text-white'}`}
                                    >
                                        {s}x
                                    </button>
                                ))}
                            </div>
                        </div>
                        <button 
                            onClick={() => setIsReplaying(false)}
                            className="px-6 py-2 rounded-full border border-white/20 bg-black/40 text-white font-bold text-sm hover:bg-white/10 transition-colors uppercase tracking-wider flex items-center gap-2"
                        >
                            <X size={16} /> Exit Replay
                        </button>
                    </div>
                </div>
            )}

            {/* SETTINGS / PAUSE MODAL */}
            {isOpen && (
                <div className="absolute inset-0 z-40 bg-black/80 backdrop-blur-md flex justify-end transition-opacity pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]">
                    <div 
                        className="w-full max-w-md bg-[#121212] h-full shadow-2xl overflow-y-auto border-l border-white/5 animate-in slide-in-from-right duration-200 flex flex-col"
                        style={{
                            backgroundImage: `url(${ASSETS.CARBON_TEXTURE})`,
                            backgroundSize: '256px',
                            backgroundBlendMode: 'multiply',
                            backgroundColor: '#0a0a0a'
                        }}
                    >
                        <div className="sticky top-0 bg-[#121212]/80 backdrop-blur-md z-10 p-4 border-b border-white/10 flex justify-between items-center shadow-md">
                            <h2 className="text-xl font-bold flex items-center gap-2 text-white italic uppercase">
                                <Settings size={20} className="text-indigo-500"/> Menu <span className="text-gray-500 text-sm not-italic font-mono bg-white/5 px-2 rounded">{gameMode}</span>
                            </h2>
                            <button onClick={() => setIsOpen(false)} className="p-2 hover:bg-white/10 rounded-full text-gray-400 hover:text-white transition-colors">
                                <X size={24} />
                            </button>
                        </div>

                        {/* Tabs */}
                        <div className="flex p-1 gap-1 bg-black/60 mx-4 mt-4 rounded-lg border border-white/5 overflow-x-auto shrink-0">
                            {['garage', 'tuning', 'audio', 'synth'].map((tab) => (
                                <button 
                                    key={tab}
                                    onClick={() => setActiveTab(tab as any)}
                                    className={`flex-1 py-2 px-3 text-xs font-bold uppercase tracking-wider rounded transition-all whitespace-nowrap ${activeTab === tab 
                                        ? 'bg-neutral-800 text-white shadow-sm' 
                                        : 'text-gray-400 hover:text-gray-200 hover:bg-white/5'}`}
                                >
                                    {tab === 'garage' ? 'Quick Select' : tab}
                                </button>
                            ))}
                        </div>

                        <div className="p-6 space-y-6 flex-1">

                            {/* --- GARAGE TAB (NEW) --- */}
                            {activeTab === 'garage' && (
                                <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
                                    
                                    {/* Track Selection */}
                                    <div className="space-y-3">
                                        <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider px-1 drop-shadow-md">Track Selection</h3>
                                        <p className="text-[10px] text-gray-500 px-1">Settings are saved per track.</p>
                                        <div className="grid grid-cols-2 gap-3">
                                            {TRACK_LIST.map(track => (
                                                 <button 
                                                    key={track.id}
                                                    onClick={() => onTrackSelect && onTrackSelect(track)}
                                                    className={`relative aspect-video rounded-xl overflow-hidden border-2 transition-all ${currentTrackId === track.id ? 'border-yellow-500 shadow-[0_0_15px_rgba(250,204,21,0.4)]' : 'border-white/10 hover:border-white/30'}`}
                                                 >
                                                    <img src={track.url} className="w-full h-full object-cover opacity-60 hover:opacity-100 transition-opacity" />
                                                    <div className="absolute bottom-0 inset-x-0 bg-black/80 p-2 text-center">
                                                        <span className="text-[10px] font-bold text-white uppercase">{track.name}</span>
                                                    </div>
                                                 </button>
                                            ))}
                                        </div>

                                        {/* Upload Custom */}
                                        <label className="flex items-center gap-3 p-3 bg-black/50 rounded-xl border border-dashed border-white/10 hover:border-indigo-500 cursor-pointer group transition-colors">
                                            <div className="p-2 bg-black rounded-full text-gray-400 group-hover:text-indigo-400"><Upload size={16}/></div>
                                            <div className="text-xs text-gray-400 font-bold uppercase group-hover:text-white">Upload Custom Map Image</div>
                                            <input type="file" accept="image/*" className="hidden" onChange={(e) => handleFileSelect(e, 'trackUrl')} />
                                        </label>
                                    </div>
                                    
                                    <hr className="border-white/5" />

                                    <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider px-1 drop-shadow-md">Car Select</h3>
                                    <div className="grid grid-cols-2 gap-3">
                                        {CAR_PRESETS.map((car) => (
                                            <button
                                                key={car.id}
                                                onClick={() => {
                                                    onAssetChange('carUrl', car.url);
                                                    if (car.hue !== undefined) onParamChange('carHue', car.hue);
                                                }}
                                                className="relative group aspect-[4/3] bg-black/50 rounded-xl border border-white/5 overflow-hidden hover:border-white/20 active:scale-95 transition-all"
                                            >
                                                <img src={car.url} alt={car.name} className="w-full h-full object-contain p-4 transition-transform group-hover:scale-110" style={{ filter: `hue-rotate(${car.hue}deg)` }}/>
                                                <div className="absolute inset-x-0 bottom-0 p-2 bg-gradient-to-t from-black/90 to-transparent">
                                                    <span className="text-[10px] font-bold text-white uppercase tracking-wide block text-center">{car.name}</span>
                                                </div>
                                            </button>
                                        ))}
                                    </div>
                                    
                                    <div className="grid grid-cols-2 gap-3">
                                        <button onClick={onOpenMapMaker} className="p-3 bg-indigo-900/40 border border-indigo-500/30 rounded-xl text-indigo-400 text-xs font-bold uppercase hover:bg-indigo-900/60 transition-colors flex items-center justify-center gap-2 backdrop-blur-sm">
                                            <LayoutGrid size={16}/> Map Editor
                                        </button>
                                         <button onClick={() => setIsReplaying(true)} className="p-3 bg-neutral-800/80 border border-white/10 rounded-xl text-gray-300 text-xs font-bold uppercase hover:bg-neutral-700 transition-colors flex items-center justify-center gap-2 backdrop-blur-sm">
                                            <Rewind size={16}/> Instant Replay
                                        </button>
                                    </div>
                                </div>
                            )}
                            
                            {/* --- TUNING TAB --- */}
                            {activeTab === 'tuning' && (
                                <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
                                    <div className="flex items-center justify-between p-3 bg-yellow-500/10 border border-yellow-500/20 rounded-lg backdrop-blur-sm">
                                        <span className="text-yellow-200 text-xs">Settings auto-save for this track.</span>
                                        <button 
                                            onClick={handleManualSave}
                                            className="flex items-center gap-1 px-3 py-1 bg-yellow-500/20 hover:bg-yellow-500/40 text-yellow-300 rounded text-[10px] font-bold uppercase tracking-wider transition-all active:scale-95"
                                        >
                                            <Save size={12} /> {saveStatus || 'Save Tuning'}
                                        </button>
                                    </div>

                                    <div className="space-y-3">
                                        <label className="flex items-center gap-2 text-sm font-semibold text-gray-300 px-1 drop-shadow-md"><Car size={16} className="text-indigo-400" /> Performance</label>
                                        <ControlGroup label="Max Speed" value={params.maxSpeed} min={5} max={25} step={0.5} onChange={(v) => onParamChange('maxSpeed', v)} />
                                        <ControlGroup label="Acceleration" value={params.accelerationFactor} min={0.05} max={1} step={0.01} onChange={(v) => onParamChange('accelerationFactor', v)} />
                                        <ControlGroup label="Reverse Speed (Negative)" value={params.maxReverseSpeed} min={-10} max={-2} step={0.5} onChange={(v) => onParamChange('maxReverseSpeed', v)} />
                                    </div>

                                    <div className="space-y-3">
                                        <label className="flex items-center gap-2 text-sm font-semibold text-gray-300 px-1 drop-shadow-md"><Activity size={16} className="text-cyan-400" /> Handling</label>
                                        <ControlGroup label="Drift Factor (Loose vs Tight)" value={params.driftFactor} min={0.1} max={3.0} step={0.05} onChange={(v) => onParamChange('driftFactor', v)} />
                                        <ControlGroup label="Turn Speed" value={params.turnFactor} min={0.05} max={0.5} step={0.01} onChange={(v) => onParamChange('turnFactor', v)} />
                                        <ControlGroup label="Traction Loss (Oversteer)" value={params.oversteer} min={0.5} max={2.0} step={0.05} onChange={(v) => onParamChange('oversteer', v)} />
                                        <ControlGroup label="Braking Power (Deceleration)" value={params.decelerationFactor} min={0.01} max={0.5} step={0.01} onChange={(v) => onParamChange('decelerationFactor', v)} />
                                        <ControlGroup label="E-Brake Decay (Ice <-> Stop)" value={params.eBrakeDecay} min={0.9} max={0.999} step={0.001} onChange={(v) => onParamChange('eBrakeDecay', v)} />
                                    </div>

                                    <div className="space-y-3">
                                        <label className="flex items-center gap-2 text-sm font-semibold text-gray-300 px-1 drop-shadow-md"><Zap size={16} className="text-yellow-400" /> Visuals</label>
                                        <ControlGroup label="Camera Zoom" value={params.zoom} min={0.3} max={2.0} step={0.1} onChange={(v) => onParamChange('zoom', v)} />
                                        <ControlGroup label="Smoke Density" value={params.smokeAmount} min={0} max={5} step={0.1} onChange={(v) => onParamChange('smokeAmount', v)} />
                                        <ControlGroup label="Smoke Decay (Fade Speed)" value={params.smokeDecay} min={0.005} max={0.1} step={0.005} onChange={(v) => onParamChange('smokeDecay', v)} />
                                        <ControlGroup label="Tire Mark Opacity" value={params.tireMarkOpacity} min={0} max={1} step={0.1} onChange={(v) => onParamChange('tireMarkOpacity', v)} />
                                        <ControlGroup label="Tire Mark Decay" value={params.tireMarkDecay || 0.02} min={0.001} max={0.1} step={0.001} onChange={(v) => onParamChange('tireMarkDecay', v)} />
                                    </div>
                                </div>
                            )}

                             {/* --- SYNTH TAB --- */}
                            {activeTab === 'synth' && (
                                <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
                                    {/* Enable/Disable Synth */}
                                    <div className="flex items-center justify-between bg-indigo-900/30 p-4 rounded-xl border border-indigo-500/30 backdrop-blur-sm">
                                        <div className="flex items-center gap-3">
                                            <div className={`p-2 rounded-full ${params.useCustomSynth ? 'bg-indigo-500 text-white' : 'bg-neutral-800 text-gray-500'}`}>
                                                <Activity size={20} />
                                            </div>
                                            <div className="leading-tight">
                                                <h3 className="font-bold text-indigo-100">Custom Synthesizer</h3>
                                                <p className="text-xs text-indigo-300/70">Procedural Engine Audio</p>
                                            </div>
                                        </div>
                                        <button 
                                            onClick={() => onParamChange('useCustomSynth', !params.useCustomSynth)}
                                            className={`px-4 py-1.5 rounded-full text-xs font-bold border transition-all ${
                                                params.useCustomSynth 
                                                ? 'bg-indigo-500 border-indigo-400 text-white shadow-[0_0_10px_rgba(99,102,241,0.4)]' 
                                                : 'bg-transparent border-neutral-600 text-neutral-500'
                                            }`}
                                        >
                                            {params.useCustomSynth ? 'ENABLED' : 'DISABLED'}
                                        </button>
                                    </div>

                                    {/* Keyboard */}
                                    <div className={`space-y-2 transition-opacity duration-200 ${!params.useCustomSynth ? 'opacity-50 pointer-events-none' : ''}`}>
                                        <label className="text-xs font-bold text-gray-400 uppercase px-1 drop-shadow-md">Base Tone (Key)</label>
                                        <div className="flex gap-0.5 bg-black/60 p-1 rounded border border-white/10">
                                            {NOTES.map((n) => (
                                                <NoteButton 
                                                    key={n.l} 
                                                    label={n.l} 
                                                    freq={n.f} 
                                                    isActive={Math.abs(params.synthConfig.basePitch - n.f) < 1}
                                                    onClick={(freq) => updateSynth('basePitch', freq)} 
                                                />
                                            ))}
                                        </div>
                                    </div>

                                    {/* Oscillators */}
                                    <div className={`space-y-4 p-4 bg-black/50 rounded-xl border border-white/5 backdrop-blur-sm ${!params.useCustomSynth ? 'opacity-50 pointer-events-none' : ''}`}>
                                        <h3 className="flex items-center gap-2 text-xs font-bold text-gray-300 uppercase border-b border-white/5 pb-2">
                                            <Zap size={14} className="text-yellow-500"/> Oscillators
                                        </h3>
                                        
                                        <div className="grid grid-cols-2 gap-4">
                                            <div className="space-y-2">
                                                <label className="text-[10px] text-gray-500 uppercase">Osc 1 Wave</label>
                                                <select 
                                                    value={params.synthConfig.osc1Wave}
                                                    onChange={(e) => updateSynth('osc1Wave', e.target.value)}
                                                    className="w-full bg-black text-xs text-white p-2 rounded border border-white/10 outline-none focus:border-indigo-500"
                                                >
                                                    <option value="sawtooth">Sawtooth</option>
                                                    <option value="square">Square</option>
                                                    <option value="sine">Sine</option>
                                                    <option value="triangle">Triangle</option>
                                                </select>
                                            </div>
                                            <div className="space-y-2">
                                                <label className="text-[10px] text-gray-500 uppercase">Osc 2 Wave</label>
                                                <select 
                                                    value={params.synthConfig.osc2Wave}
                                                    onChange={(e) => updateSynth('osc2Wave', e.target.value)}
                                                    className="w-full bg-black text-xs text-white p-2 rounded border border-white/10 outline-none focus:border-indigo-500"
                                                >
                                                    <option value="sawtooth">Sawtooth</option>
                                                    <option value="square">Square</option>
                                                    <option value="sine">Sine</option>
                                                    <option value="triangle">Triangle</option>
                                                </select>
                                            </div>
                                        </div>

                                        <SynthSlider label="Osc Mix (Blend)" value={params.synthConfig.oscMix} min={0} max={1} step={0.01} onChange={(v) => updateSynth('oscMix', v)} />
                                        <SynthSlider label="Osc 2 Detune" value={params.synthConfig.osc2Detune} min={-50} max={50} step={1} onChange={(v) => updateSynth('osc2Detune', v)} />
                                    </div>

                                    {/* FX & LFO */}
                                    <div className={`space-y-4 p-4 bg-black/50 rounded-xl border border-white/5 backdrop-blur-sm ${!params.useCustomSynth ? 'opacity-50 pointer-events-none' : ''}`}>
                                        <h3 className="flex items-center gap-2 text-xs font-bold text-gray-300 uppercase border-b border-white/5 pb-2">
                                            <Sliders size={14} className="text-cyan-500"/> Modulation & FX
                                        </h3>
                                        
                                        <div className="space-y-2">
                                            <label className="text-[10px] text-gray-500 uppercase">LFO Shape</label>
                                            <select 
                                                value={params.synthConfig.lfoShape}
                                                onChange={(e) => updateSynth('lfoShape', e.target.value)}
                                                className="w-full bg-black text-xs text-white p-2 rounded border border-white/10 outline-none focus:border-indigo-500"
                                            >
                                                <option value="sawtooth">The Line (Sawtooth)</option>
                                                <option value="square">Square (Hard Chop)</option>
                                                <option value="sine">Sine (Smooth)</option>
                                                <option value="triangle">Triangle</option>
                                            </select>
                                        </div>

                                        <SynthSlider label="LFO Rate (Idle Chop)" value={params.synthConfig.lfoRate} min={1} max={15} step={0.1} onChange={(v) => updateSynth('lfoRate', v)} />
                                        <div className="h-px bg-white/5 my-2"></div>
                                        <SynthSlider label="Synth Master Volume" value={params.synthConfig.synthMasterVolume || 1.0} min={0} max={2} step={0.1} onChange={(v) => updateSynth('synthMasterVolume', v)} />
                                        <SynthSlider label="Distortion" value={params.synthConfig.distortion} min={0} max={100} step={1} onChange={(v) => updateSynth('distortion', v)} />
                                        <SynthSlider label="Filter Cutoff" value={params.synthConfig.filterCutoff} min={100} max={5000} step={50} onChange={(v) => updateSynth('filterCutoff', v)} />
                                    </div>

                                     <div className="space-y-4 p-4 bg-black/50 rounded-xl border border-white/5 backdrop-blur-sm">
                                        <h3 className="flex items-center gap-2 text-xs font-bold text-gray-300 uppercase border-b border-white/5 pb-2">
                                            <Activity size={14} className="text-orange-500"/> Tire Synth
                                        </h3>
                                        <SynthSlider label="Squeal Frequency" value={params.synthConfig.tireBasePitch} min={400} max={1500} step={10} onChange={(v) => updateSynth('tireBasePitch', v)} />
                                        <SynthSlider label="Squeal Sharpness (Q)" value={params.synthConfig.tireFilterQ} min={1} max={30} step={1} onChange={(v) => updateSynth('tireFilterQ', v)} />
                                     </div>
                                </div>
                            )}

                             {/* --- AUDIO TAB --- */}
                             {activeTab === 'audio' && (
                                <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
                                    <div className="flex items-center justify-between bg-black/50 p-4 rounded-xl border border-white/5 backdrop-blur-sm">
                                        <span className="font-bold text-gray-300 flex items-center gap-2">
                                            {params.isMuted ? <VolumeX className="text-red-500" /> : <Volume2 className="text-green-500" />}
                                            Master Audio
                                        </span>
                                        <button 
                                            onClick={() => onParamChange('isMuted', !params.isMuted)}
                                            className={`px-4 py-2 rounded-lg font-bold text-sm transition-colors ${params.isMuted ? 'bg-red-500/20 text-red-400' : 'bg-green-500/20 text-green-400'}`}
                                        >
                                            {params.isMuted ? 'MUTED' : 'ACTIVE'}
                                        </button>
                                    </div>
                                    <div className="space-y-4">
                                        <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider px-1 drop-shadow-md">Volume Mixer</h3>
                                        <ControlGroup label="Engine Volume" value={params.engineVolume} min={0} max={1} step={0.05} onChange={(v) => onParamChange('engineVolume', v)} />
                                        <ControlGroup label="Tire Screech" value={params.tireVolume} min={0} max={1} step={0.05} onChange={(v) => onParamChange('tireVolume', v)} />
                                        <ControlGroup label="Turbo Blowoff" value={params.turboVolume} min={0} max={1} step={0.05} onChange={(v) => onParamChange('turboVolume', v)} />
                                    </div>
                                </div>
                            )}

                        </div>

                         {/* Footer Actions */}
                        <div className="p-4 border-t border-white/5 bg-black/80 backdrop-blur-md shrink-0">
                            <button 
                                onClick={onExitToMainMenu}
                                className="w-full flex items-center justify-center gap-2 py-3 bg-red-900/20 border border-red-500/30 text-red-400 rounded-xl font-bold uppercase tracking-wider hover:bg-red-900/40 hover:text-red-300 transition-all active:scale-95 shadow-lg"
                            >
                                <Home size={18} /> Exit to Main Menu
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
};