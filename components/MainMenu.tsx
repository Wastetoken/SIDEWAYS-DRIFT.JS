
import React, { useState, useEffect, useRef } from 'react';
import { ASSETS } from '../constants';
import { Play, Trophy, Map, Settings, SkipForward, X } from 'lucide-react';
import { LeaderboardEntry } from '../types';

interface MainMenuProps {
    onStartGame: (mode: 'freeroam' | 'arcade') => void;
    leaderboard: LeaderboardEntry[];
    hasPlayedIntro: boolean;
    setHasPlayedIntro: (played: boolean) => void;
}

export const MainMenu: React.FC<MainMenuProps> = ({ onStartGame, leaderboard, hasPlayedIntro, setHasPlayedIntro }) => {
    const [isVideoFinished, setIsVideoFinished] = useState(hasPlayedIntro);
    const [showLeaderboard, setShowLeaderboard] = useState(false);
    const [videoError, setVideoError] = useState(false);
    const videoRef = useRef<HTMLVideoElement>(null);

    // Watch for video stalls or blocks
    useEffect(() => {
        if (hasPlayedIntro) return;
        
        const timer = setTimeout(() => {
            // If after 500ms video hasn't played, show button (likely blocked by browser)
            if (videoRef.current && videoRef.current.paused) {
                 setVideoError(true);
            }
        }, 500);
        return () => clearTimeout(timer);
    }, [hasPlayedIntro]);

    const handleVideoEnd = () => {
        setIsVideoFinished(true);
        setHasPlayedIntro(true);
    };

    const handleSkip = () => {
        if (videoRef.current) {
            videoRef.current.pause();
        }
        handleVideoEnd();
    };

    // Sort leaderboard desc
    const sortedLeaderboard = [...leaderboard].sort((a, b) => b.score - a.score).slice(0, 10);

    if (!isVideoFinished) {
        return (
            <div className="absolute inset-0 bg-black z-50 flex items-center justify-center overflow-hidden">
                <video 
                    ref={videoRef}
                    src={ASSETS.INTRO_VIDEO} 
                    autoPlay 
                    muted 
                    playsInline 
                    onEnded={handleVideoEnd}
                    onError={() => setVideoError(true)}
                    className="w-full h-full object-fill"
                />
                
                {/* Fallback Start Button if Video is Blocked or Error */}
                {videoError && (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/60 z-50">
                        <button 
                            onClick={handleSkip}
                            className="px-8 py-4 bg-yellow-500 hover:bg-yellow-400 text-black font-black italic text-2xl uppercase tracking-tighter skew-x-[-12deg] shadow-[0_0_30px_rgba(250,204,21,0.6)] animate-pulse"
                        >
                            <span className="block skew-x-[12deg]">TAP TO START</span>
                        </button>
                    </div>
                )}

                <button 
                    onClick={handleSkip}
                    className="absolute bottom-10 right-10 flex items-center gap-2 text-white/50 hover:text-white uppercase font-bold tracking-widest text-sm z-50 animate-pulse"
                >
                    Skip Intro <SkipForward size={16}/>
                </button>
            </div>
        );
    }

    return (
        <div className="absolute inset-0 z-40 bg-black overflow-hidden flex flex-col items-center justify-center font-sans">
            {/* Background */}
            <div 
                className="absolute inset-0 bg-no-repeat opacity-60 animate-[pulse_10s_ease-in-out_infinite]"
                style={{ 
                    backgroundImage: `url(${ASSETS.MENU_BG})`,
                    backgroundSize: '100% 100%',
                    backgroundPosition: 'center',
                    backgroundColor: '#1a1a1a' // Fallback color
                }}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black via-black/50 to-transparent" />

            {/* Content */}
            <div className="relative z-10 w-full max-w-2xl px-6 flex flex-col items-center gap-8 animate-in slide-in-from-bottom-10 fade-in duration-700">
                
                {/* Title */}
                <div className="text-center mb-4">
                    <h1 className="text-6xl md:text-8xl font-black italic tracking-tighter text-white drop-shadow-[0_4px_0_#000]"
                        style={{ textShadow: '4px 4px 0px #000, 0 0 20px rgba(255,255,255,0.2)' }}>
                        DRIFT.JS
                    </h1>
                    <div className="flex items-center justify-center gap-4 mt-2">
                        <div className="h-1 w-12 bg-indigo-500"></div>
                        <span className="text-indigo-400 font-mono font-bold tracking-widest uppercase text-sm">Ultimate Drift Simulator</span>
                        <div className="h-1 w-12 bg-indigo-500"></div>
                    </div>
                </div>

                {/* Main Buttons */}
                <div className="grid gap-4 w-full max-w-sm">
                    <button 
                        onClick={() => onStartGame('arcade')}
                        className="group relative h-16 bg-white text-black skew-x-[-12deg] hover:bg-yellow-400 transition-all duration-200 shadow-[0_0_20px_rgba(255,255,255,0.2)] hover:shadow-[0_0_30px_rgba(250,204,21,0.6)]"
                    >
                        <div className="absolute inset-0 flex items-center justify-center skew-x-[12deg] gap-3">
                            <Play fill="currentColor" size={24} />
                            <span className="font-black text-xl italic uppercase tracking-wider">Arcade Mode</span>
                        </div>
                    </button>

                    <button 
                        onClick={() => onStartGame('freeroam')}
                        className="group relative h-14 bg-transparent border-2 border-white text-white skew-x-[-12deg] hover:bg-white/10 transition-all duration-200"
                    >
                        <div className="absolute inset-0 flex items-center justify-center skew-x-[12deg] gap-3">
                            <Map size={24} />
                            <span className="font-bold text-lg italic uppercase tracking-wider">Free Roam</span>
                        </div>
                    </button>
                    
                    <button 
                        onClick={() => setShowLeaderboard(true)}
                        className="group relative h-12 bg-neutral-900/80 text-gray-400 skew-x-[-12deg] hover:text-white transition-all duration-200"
                    >
                        <div className="absolute inset-0 flex items-center justify-center skew-x-[12deg] gap-3">
                            <Trophy size={18} />
                            <span className="font-bold text-sm uppercase tracking-widest">Leaderboard</span>
                        </div>
                    </button>
                </div>
            </div>

            {/* Leaderboard Modal */}
            {showLeaderboard && (
                <div className="absolute inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200">
                    <div className="bg-[#111] border border-white/10 w-full max-w-md rounded-2xl p-6 relative shadow-2xl">
                        <button 
                            onClick={() => setShowLeaderboard(false)}
                            className="absolute top-4 right-4 text-gray-500 hover:text-white"
                        >
                            <X size={24} />
                        </button>
                        
                        <div className="text-center mb-6">
                            <Trophy size={48} className="text-yellow-400 mx-auto mb-2" />
                            <h2 className="text-2xl font-black italic text-white uppercase">High Scores</h2>
                            <p className="text-xs text-gray-500">Arcade Mode - 60s Challenge</p>
                        </div>

                        <div className="space-y-2 max-h-[60vh] overflow-y-auto pr-2 custom-scrollbar">
                            {sortedLeaderboard.length === 0 ? (
                                <div className="text-center text-gray-600 py-8 italic">No records yet. Be the first!</div>
                            ) : (
                                sortedLeaderboard.map((entry, i) => (
                                    <div key={i} className="flex items-center justify-between p-3 bg-white/5 rounded-lg border border-white/5">
                                        <div className="flex items-center gap-3">
                                            <span className={`
                                                font-black text-lg w-8 text-center
                                                ${i === 0 ? 'text-yellow-400' : i === 1 ? 'text-gray-300' : i === 2 ? 'text-amber-600' : 'text-gray-600'}
                                            `}>#{i + 1}</span>
                                            <span className="font-bold text-white uppercase">{entry.name}</span>
                                        </div>
                                        <span className="font-mono text-indigo-400 font-bold">{entry.score.toLocaleString()}</span>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};
