
import React, { useState, useCallback, useEffect, useRef } from 'react';
import { GameCanvas } from './components/GameCanvas';
import { UIOverlay } from './components/UIOverlay';
import { MobileControls } from './components/MobileControls';
import { MapEditor } from './components/MapEditor';
import { MainMenu } from './components/MainMenu';
import { GameParams, GameAssets, DEFAULT_PARAMS, PORTRAIT_PARAMS, InputState, MapData, GameState, GameMode, TrackConfig, LeaderboardEntry } from './types';
import { ASSETS, TRACK_LIST } from './constants';
import { SoundEngine } from './utils/SoundEngine';

// Shared input state
const inputState: InputState = {
  up: false,
  down: false,
  left: false,
  right: false,
  brake: false,
  eBrake: false
};

export default function App() {
  // State Machine
  const [gameState, setGameState] = useState<GameState>('intro'); // intro -> menu -> playing
  const [gameMode, setGameMode] = useState<GameMode>('freeroam');
  const [hasPlayedIntro, setHasPlayedIntro] = useState(false);

  // Settings & Params
  const [params, setParams] = useState<GameParams>(DEFAULT_PARAMS);
  const [assets, setAssets] = useState<GameAssets>({
    carUrl: ASSETS.CAR_IMAGE,
    trackUrl: ASSETS.TRACK_2, // Default, will be overwritten by last saved track
    engineAudioUrl: ASSETS.ENGINE_AUDIO,
    turboAudioUrl: ASSETS.TURBO_AUDIO
  });

  // Track State
  const [currentTrackId, setCurrentTrackId] = useState<string>('track_2');
  // Store saved params for each track ID
  const [trackSettings, setTrackSettings] = useState<Record<string, Partial<GameParams>>>({});

  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isReplaying, setIsReplaying] = useState(false);
  
  // Map Maker State
  const [isMapEditorOpen, setIsMapEditorOpen] = useState(false);
  const [customMapData, setCustomMapData] = useState<MapData | null>(null);
  
  // Leaderboard State
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);

  const soundEngineRef = useRef<SoundEngine>(new SoundEngine());

  // Load Saved Data (Settings, Leaderboard, Last Track)
  useEffect(() => {
    try {
        // 1. Leaderboard
        const savedScores = localStorage.getItem('drift_leaderboard');
        if (savedScores) setLeaderboard(JSON.parse(savedScores));
        
        // 2. Track Settings History
        const savedTrackData = localStorage.getItem('drift_track_settings');
        let parsedSettings: Record<string, Partial<GameParams>> = {};
        if (savedTrackData) {
            parsedSettings = JSON.parse(savedTrackData);
            setTrackSettings(parsedSettings);
        }
        
        // 3. Intro Status
        const playedIntro = localStorage.getItem('drift_intro_played_permanent');
        if (playedIntro) setHasPlayedIntro(true);

        // 4. Restore Last Played Track & Its Settings
        const lastTrackId = localStorage.getItem('drift_last_track');
        let targetTrackId = 'track_2'; // Default fallback

        if (lastTrackId) {
             const foundTrack = TRACK_LIST.find(t => t.id === lastTrackId);
             if (foundTrack) {
                 targetTrackId = lastTrackId;
                 setCurrentTrackId(lastTrackId);
                 setAssets(prev => ({ ...prev, trackUrl: foundTrack.url }));
             }
        }

        // Apply saved settings for the target track immediately, OR use default if none exist
        if (parsedSettings[targetTrackId]) {
            console.log(`Restoring settings for ${targetTrackId}`, parsedSettings[targetTrackId]);
            setParams(prev => ({ ...prev, ...parsedSettings[targetTrackId] }));
        } else {
            // Apply strict defaults if no save exists
            setParams(DEFAULT_PARAMS);
        }

    } catch (e) { console.error(e); }
  }, []);

  // Save Track Settings when Params change
  useEffect(() => {
      // Debounce saving
      const timer = setTimeout(() => {
          if (currentTrackId && gameState === 'playing') {
              const newSettings = { ...trackSettings, [currentTrackId]: params };
              setTrackSettings(newSettings);
              localStorage.setItem('drift_track_settings', JSON.stringify(newSettings));
          }
      }, 1000);
      return () => clearTimeout(timer);
  }, [params, currentTrackId, gameState, trackSettings]);

  // Detect orientation
  useEffect(() => {
    const handleOrientationCheck = () => {
      if (window.innerHeight > window.innerWidth) {
        setParams(prev => ({ ...prev, ...PORTRAIT_PARAMS }));
      }
    };
    handleOrientationCheck();
    window.addEventListener('resize', handleOrientationCheck);
    return () => window.removeEventListener('resize', handleOrientationCheck);
  }, []);

  const handleParamChange = useCallback((key: keyof GameParams, value: any) => {
    setParams(prev => ({ ...prev, [key]: value }));
  }, []);

  const handleAssetChange = useCallback((key: keyof GameAssets, value: File | string) => {
    soundEngineRef.current.init();
    let url: string;
    if (typeof value === 'string') {
        url = value;
    } else {
        url = URL.createObjectURL(value);
    }
    setAssets(prev => ({ ...prev, [key]: url }));
    if (key === 'engineAudioUrl') setParams(prev => ({ ...prev, useCustomSynth: false }));
    if (key === 'trackUrl') {
        setCustomMapData(null);
        setCurrentTrackId('custom'); // Mark as custom
    }
  }, []);

  const handleTrackSelect = (track: TrackConfig) => {
      // Force asset update to trigger GameCanvas reload
      setAssets(prev => ({ ...prev, trackUrl: track.url }));
      setCustomMapData(null);
      setCurrentTrackId(track.id);
      
      // Persist this choice
      localStorage.setItem('drift_last_track', track.id);
      
      // Load saved settings for this track if they exist
      if (trackSettings[track.id]) {
          setParams(prev => ({ ...prev, ...trackSettings[track.id] }));
      } else {
          // If no settings exist for this track, reset to defaults
          // This ensures the user's preferred "Master Defaults" are applied to new tracks
          setParams(DEFAULT_PARAMS);
      }
      
      // Reset game state slightly to clear tire marks
      setTimeout(() => window.dispatchEvent(new CustomEvent('game-reset-tracks')), 100);
  };

  const handleInput = useCallback((key: keyof InputState, active: boolean) => {
    if (key === 'up' && !active && inputState.up) {
       soundEngineRef.current.triggerTurbo(params);
    }
    inputState[key] = active;
    if (active) soundEngineRef.current.init();
  }, [params]);

  const handleMapSave = (data: MapData) => {
      setCustomMapData(data);
      setIsMapEditorOpen(false);
      setIsSettingsOpen(false);
      setCurrentTrackId('map_editor');
      setTimeout(() => window.dispatchEvent(new CustomEvent('game-reset-tracks')), 100);
  };

  const handleGameOver = (score: number) => {
      // Only for Arcade Mode
      setGameState('gameover');
      const name = prompt("Time's Up! Enter your name for the leaderboard:", "Drifter");
      if (name) {
          const newEntry: LeaderboardEntry = { name: name.substring(0, 10), score, date: Date.now() };
          const newBoard = [...leaderboard, newEntry].sort((a,b) => b.score - a.score).slice(0, 50);
          setLeaderboard(newBoard);
          localStorage.setItem('drift_leaderboard', JSON.stringify(newBoard));
      }
      setGameState('menu');
  };

  const handleStartGame = (mode: GameMode) => {
      setGameMode(mode);
      setGameState('playing');
      setIsSettingsOpen(false);
      window.dispatchEvent(new CustomEvent('game-reset-tracks')); // Clean start
  };

  const handleExitGame = () => {
      setGameState('menu');
      setIsSettingsOpen(false);
  };

  // --- RENDER ---

  if (gameState === 'intro' || gameState === 'menu') {
      return (
          <MainMenu 
             onStartGame={handleStartGame} 
             leaderboard={leaderboard}
             hasPlayedIntro={hasPlayedIntro}
             setHasPlayedIntro={(v) => {
                 setHasPlayedIntro(v);
                 localStorage.setItem('drift_intro_played_permanent', 'true');
                 setGameState('menu');
             }}
          />
      );
  }

  // Use h-[100dvh] instead of h-screen for better mobile browser support
  return (
    <div className="relative w-full h-[100dvh] bg-neutral-900 overflow-hidden text-white touch-none select-none">
      {/* Game Layer */}
      <GameCanvas 
        key={assets.trackUrl} // Force re-mount on track change to clear loading states
        params={params} 
        assets={assets}
        inputState={inputState} 
        soundEngine={soundEngineRef.current}
        isReplaying={isReplaying}
        mapData={customMapData}
        gameMode={gameMode}
        onGameOver={handleGameOver}
        isPaused={isSettingsOpen} // Pause physics when menu open
        onExit={() => setIsSettingsOpen(true)} // HUD Menu button opens settings
      />

      {/* UI / Pause Menu Layer */}
      <UIOverlay 
        params={params}
        onParamChange={handleParamChange}
        onAssetChange={handleAssetChange}
        isOpen={isSettingsOpen}
        setIsOpen={setIsSettingsOpen}
        isReplaying={isReplaying}
        setIsReplaying={setIsReplaying}
        onOpenMapMaker={() => setIsMapEditorOpen(true)}
        currentTrackId={currentTrackId}
        onTrackSelect={handleTrackSelect}
        gameMode={gameMode}
        onExitToMainMenu={handleExitGame}
      />

      {/* Map Editor Layer */}
      {isMapEditorOpen && (
          <MapEditor 
              initialData={customMapData}
              onSave={handleMapSave}
              onClose={() => setIsMapEditorOpen(false)}
          />
      )}

      {/* Mobile Controls Layer - Hidden if Menu/Replay/MapEditor */}
      {!isReplaying && !isMapEditorOpen && !isSettingsOpen && (
        <div className="absolute inset-0 z-20 pointer-events-none">
          <MobileControls onInput={handleInput} />
        </div>
      )}
    </div>
  );
}