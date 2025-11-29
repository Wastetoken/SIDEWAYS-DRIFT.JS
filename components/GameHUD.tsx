
import React from 'react';
import { Menu, Timer } from 'lucide-react';
import { ASSETS } from '../constants';

interface GameHUDProps {
    score: number;
    combo: number;
    multiplier: number;
    isDrifting: boolean;
    text: string;
    arcadeTime?: number;
    countdown?: number | null;
    onExit?: () => void;
}

export const GameHUD: React.FC<GameHUDProps> = ({ score, combo, multiplier, isDrifting, text, arcadeTime, countdown, onExit }) => {
    
    // Countdown Overlay
    if (countdown !== undefined && countdown !== null) {
        return (
            <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm pointer-events-none">
                <h1 className="text-9xl font-black italic text-yellow-400 drop-shadow-[0_0_20px_rgba(250,204,21,0.8)] animate-bounce">
                    {countdown === 0 ? "DRIFT!" : countdown}
                </h1>
            </div>
        );
    }

    return (
        <div className="absolute top-0 left-0 right-0 z-20 pointer-events-none p-4 flex flex-col items-center h-full justify-between">
            
            {/* Top Bar */}
            <div className="w-full flex justify-between items-start">
                
                {/* Menu/Pause Button with Carbon Texture */}
                <button 
                    onClick={onExit}
                    className="pointer-events-auto p-3 rounded-full text-white/80 hover:text-white hover:scale-110 hover:rotate-90 transition-all border border-white/20 shadow-lg group relative overflow-hidden active:scale-95"
                    style={{
                        backgroundImage: `url(${ASSETS.CARBON_TEXTURE})`,
                        backgroundSize: '40px',
                    }}
                    title="Menu / Pause"
                >
                    <div className="absolute inset-0 bg-black/40 group-hover:bg-indigo-500/20 transition-colors" />
                    <Menu size={28} className="relative z-10 drop-shadow-md" />
                </button>

                {/* Arcade Timer */}
                {arcadeTime !== undefined && (
                    <div className={`flex items-center gap-2 px-4 py-2 rounded-lg border-2 font-black text-2xl font-mono shadow-lg ${arcadeTime < 10 ? 'bg-red-500/80 border-red-500 animate-pulse text-white' : 'bg-black/60 border-white/20 text-yellow-400'}`}>
                        <Timer size={24} />
                        {arcadeTime}s
                    </div>
                )}

                {/* Total Score */}
                <div className="text-right">
                    <div className="text-[10px] text-gray-400 font-bold uppercase tracking-widest drop-shadow-md">Score</div>
                    <div className="text-2xl font-black italic text-white font-mono drop-shadow-lg">{score.toLocaleString()}</div>
                </div>
            </div>

            {/* Center Notifications */}
            <div className="absolute top-1/3 w-full text-center pointer-events-none">
                {text && (
                    <div className="animate-bounce">
                        <h2 className="text-4xl font-black italic text-red-500 stroke-black drop-shadow-[0_4px_4px_rgba(0,0,0,0.8)]" 
                            style={{ WebkitTextStroke: '1px black' }}>
                            {text}
                        </h2>
                    </div>
                )}
            </div>

            {/* Bottom Drift Gauge */}
            <div className={`
                mb-24 flex flex-col items-center transition-all duration-300 transform
                ${(isDrifting || combo > 0) ? 'translate-y-0 opacity-100' : 'translate-y-8 opacity-0'}
            `}>
                <div className="flex items-end gap-2">
                    <div className="flex flex-col items-end">
                        <span className="text-xs text-yellow-400 font-bold uppercase tracking-wider animate-pulse drop-shadow-md">
                            Drift Zone
                        </span>
                        <span className="text-5xl font-black italic text-white drop-shadow-lg font-mono tabular-nums leading-none">
                            {combo.toLocaleString()}
                        </span>
                    </div>
                    
                    {/* Multiplier Badge */}
                    <div className={`
                        px-3 py-1 rounded bg-yellow-500 text-black font-black text-xl italic transform -skew-x-12 mb-1 shadow-lg border-2 border-white
                        ${multiplier >= 5 ? 'bg-red-500 text-white animate-pulse' : 'bg-yellow-400'}
                    `}>
                        x{multiplier}
                    </div>
                </div>

                {/* Progress Bar (Visual Flair) */}
                <div className="w-48 h-1.5 bg-gray-800 rounded-full mt-2 overflow-hidden border border-white/10 shadow-lg">
                    <div className="h-full bg-gradient-to-r from-yellow-400 to-red-500 w-full animate-[shimmer_1s_infinite]" />
                </div>
            </div>

        </div>
    );
};
