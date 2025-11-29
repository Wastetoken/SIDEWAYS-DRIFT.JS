

import React, { useEffect, useRef, useState } from 'react';
import { GameParams, GameAssets, InputState, CarState, TireMark, SmokeParticle, MapData, GameMode } from '../types';
import { PHYSICS, TILE_SIZE, TRACK_PARTS, ASSETS } from '../constants';
import { SoundEngine } from '../utils/SoundEngine';
import { GameHUD } from './GameHUD';

interface GameCanvasProps {
    params: GameParams;
    assets: GameAssets;
    inputState: InputState;
    soundEngine: SoundEngine;
    isReplaying: boolean;
    mapData: MapData | null;
    gameMode: GameMode;
    onGameOver: (score: number) => void;
    isPaused: boolean;
    onExit: () => void;
}

const REFERENCE_WIDTH = 390; // The width the game is "tuned" for.
const REPLAY_MAX_FRAMES = 1800; // 30 seconds @ 60fps

export const GameCanvas: React.FC<GameCanvasProps> = ({ 
    params, assets, inputState, soundEngine, isReplaying, mapData, gameMode, onGameOver, isPaused, onExit 
}) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const containerRef = useRef<HTMLDivElement>(null);
    const [scaleFactor, setScaleFactor] = useState(1);
    
    // Scoring State
    const [scoreState, setScoreState] = useState({
        totalScore: 0,
        currentCombo: 0,
        multiplier: 1,
        isDrifting: false,
        text: '' // For "Spin Out", "Perfect", etc.
    });

    // Loading State for UI feedback
    const [loadingState, setLoadingState] = useState<{ status: 'loading' | 'loaded' | 'error', msg?: string }>({ status: 'loading' });

    // Arcade State
    const [arcadeTime, setArcadeTime] = useState(60);
    const [countdown, setCountdown] = useState<number | null>(3); // 3, 2, 1, null(GO)

    // Refs for scoring loop to avoid re-renders causing jitter
    const scoreRef = useRef({
        totalScore: 0,
        currentCombo: 0,
        multiplier: 1,
        driftTimer: 0,
        comboTimer: 0, // Grace period timer
        isDrifting: false,
        failMsgTimer: 0
    });

    const frameCountRef = useRef(0);
    
    // Replay State
    const replayDataRef = useRef<CarState[]>([]);
    const replayStateRef = useRef({
        index: 0,
        isPlaying: true,
        speed: 1.0,
        framesSinceLastUIUpdate: 0
    });

    // Mutable Game State
    const carRef = useRef<CarState>({
        xPos: 0, yPos: 0, xSpeed: 0, ySpeed: 0, speed: 0,
        driftAngle: 0, angle: 0, angularVelocity: 0,
        isTurning: false, isReversing: false,
        width: 25, height: 50
    });
    
    const particlesRef = useRef({
        tireMarks: [] as TireMark[],
        smokeClouds: [] as SmokeParticle[]
    });

    const assetsRef = useRef({
        carImage: new Image(),
        trackImage: new Image(),
        carbonImage: new Image(),
        offscreenCanvas: document.createElement('canvas'),
        offscreenCtx: null as CanvasRenderingContext2D | null,
        // Caching
        mapCanvas: document.createElement('canvas'),
        mapCtx: null as CanvasRenderingContext2D | null,
        carbonPattern: null as CanvasPattern | null,
        lastCarHue: -1, // To check if we need to redraw sprite
        carLoaded: false,
        trackLoaded: false,
        mapRendered: false,
        carbonLoaded: false
    });

    // Load Assets
    useEffect(() => {
        setLoadingState({ status: 'loading', msg: 'Loading Assets...' });

        // 1. Load Car
        const carImg = assetsRef.current.carImage;
        assetsRef.current.carLoaded = false;
        carImg.crossOrigin = "anonymous";
        carImg.src = assets.carUrl;
        carImg.onload = () => {
            assetsRef.current.carLoaded = true;
            // Use NATIVE dimensions for high quality
            assetsRef.current.offscreenCanvas.width = carImg.naturalWidth || 25;
            assetsRef.current.offscreenCanvas.height = carImg.naturalHeight || 50;
            assetsRef.current.offscreenCtx = assetsRef.current.offscreenCanvas.getContext('2d', { willReadFrequently: true });
            assetsRef.current.lastCarHue = -1; // Force redraw
        };
        carImg.onerror = () => {
             console.error("Failed to load car image");
             setLoadingState({ status: 'error', msg: 'Car Load Failed' });
        };

        // 2. Load Track
        const trackImg = assetsRef.current.trackImage;
        assetsRef.current.trackLoaded = false;
        trackImg.src = assets.trackUrl;
        
        trackImg.onload = () => {
            assetsRef.current.trackLoaded = true;
            setLoadingState({ status: 'loaded' });
        };
        
        trackImg.onerror = () => {
            console.error("Failed to load track image: " + assets.trackUrl);
            assetsRef.current.trackLoaded = true; 
            setLoadingState({ status: 'loaded' }); // Proceed to game
        };

        // 3. Load Carbon Texture for Background
        const carbonImg = assetsRef.current.carbonImage;
        assetsRef.current.carbonLoaded = false;
        assetsRef.current.carbonPattern = null;
        carbonImg.crossOrigin = "anonymous";
        carbonImg.src = ASSETS.CARBON_TEXTURE;
        carbonImg.onload = () => {
            assetsRef.current.carbonLoaded = true;
            // Pre-generate pattern once
            const tmpCtx = document.createElement('canvas').getContext('2d');
            if (tmpCtx) {
                 try {
                    assetsRef.current.carbonPattern = tmpCtx.createPattern(carbonImg, 'repeat');
                 } catch(e) {}
            }
        };
        
        // Load Audio
        if (assets.engineAudioUrl) {
            soundEngine.loadAudio(assets.engineAudioUrl, assets.turboAudioUrl);
        }
    }, [assets, soundEngine]);

    // Pre-render Map if mapData changes
    useEffect(() => {
        if (!mapData) {
            assetsRef.current.mapRendered = false;
            return;
        }

        const mCanvas = assetsRef.current.mapCanvas;
        mCanvas.width = mapData.width * TILE_SIZE;
        mCanvas.height = mapData.height * TILE_SIZE;
        const ctx = mCanvas.getContext('2d');
        if (!ctx) return;
        assetsRef.current.mapCtx = ctx;

        // Draw background
        ctx.fillStyle = '#1a1a1a'; // Asphalt base
        ctx.fillRect(0, 0, mCanvas.width, mCanvas.height);

        let loadedCount = 0;
        const totalTiles = mapData.tiles.length;
        
        if (totalTiles === 0) {
             assetsRef.current.mapRendered = true;
             setLoadingState({ status: 'loaded' });
             return;
        }

        // We need to load images and draw them
        mapData.tiles.forEach(tile => {
            const part = TRACK_PARTS.find(p => p.id === tile.type);
            if (part) {
                const img = new Image();
                img.crossOrigin = "anonymous";
                img.src = part.src;
                img.onload = () => {
                    ctx.save();
                    const cx = tile.x * TILE_SIZE + TILE_SIZE / 2;
                    const cy = tile.y * TILE_SIZE + TILE_SIZE / 2;
                    ctx.translate(cx, cy);
                    ctx.rotate((tile.rotation * Math.PI) / 180);
                    ctx.drawImage(img, -TILE_SIZE / 2, -TILE_SIZE / 2, TILE_SIZE, TILE_SIZE);
                    ctx.restore();
                    
                    loadedCount++;
                    if (loadedCount >= totalTiles) {
                        assetsRef.current.mapRendered = true;
                        setLoadingState({ status: 'loaded' });
                    }
                };
                img.onerror = () => {
                    loadedCount++;
                    if (loadedCount >= totalTiles) assetsRef.current.mapRendered = true;
                };
            }
        });
        
    }, [mapData]);

    // Handle Replay Mode Transitions & Events
    useEffect(() => {
        if (isReplaying) {
            replayStateRef.current.index = 0;
            replayStateRef.current.isPlaying = true;
            replayStateRef.current.speed = 1.0;
        } else {
            if (replayDataRef.current.length > 0) {
                 carRef.current = { ...replayDataRef.current[replayDataRef.current.length - 1] };
            }
        }

        const handleReplayControl = (e: CustomEvent) => {
            const { type, value } = e.detail;
            if (type === 'seek') {
                const frame = Math.floor(value * (replayDataRef.current.length - 1));
                replayStateRef.current.index = Math.max(0, Math.min(frame, replayDataRef.current.length - 1));
            } else if (type === 'togglePause') {
                replayStateRef.current.isPlaying = !replayStateRef.current.isPlaying;
            } else if (type === 'speed') {
                replayStateRef.current.speed = value;
            }
        };

        window.addEventListener('replay-control', handleReplayControl as EventListener);
        return () => {
            window.removeEventListener('replay-control', handleReplayControl as EventListener);
        };
    }, [isReplaying]);

    // Reset Logic & Initialization
    useEffect(() => {
        particlesRef.current.tireMarks = [];
        particlesRef.current.smokeClouds = [];
        replayDataRef.current = [];
        
        scoreRef.current = { 
            totalScore: 0, currentCombo: 0, multiplier: 1, 
            driftTimer: 0, comboTimer: 0, isDrifting: false, failMsgTimer: 0 
        };
        setScoreState({ totalScore: 0, currentCombo: 0, multiplier: 1, isDrifting: false, text: '' });
        
        if (gameMode === 'arcade') {
            setArcadeTime(60);
            setCountdown(3);
        } else {
            setArcadeTime(0);
            setCountdown(null);
        }

        if (mapData) {
            carRef.current.xPos = (mapData.width * TILE_SIZE) / 2;
            carRef.current.yPos = (mapData.height * TILE_SIZE) / 2;
        } else if (window.innerWidth) {
            carRef.current.xPos = window.innerWidth / 2;
            carRef.current.yPos = window.innerHeight / 2;
        }
        carRef.current.speed = 0;
        carRef.current.angle = 0;
        carRef.current.driftAngle = 0;
        
        const handleClear = () => {
            particlesRef.current.tireMarks = [];
            particlesRef.current.smokeClouds = [];
            replayDataRef.current = [];
            
            scoreRef.current = { totalScore: 0, currentCombo: 0, multiplier: 1, driftTimer: 0, comboTimer: 0, isDrifting: false, failMsgTimer: 0 };
            setScoreState({ totalScore: 0, currentCombo: 0, multiplier: 1, isDrifting: false, text: '' });
        };

        window.addEventListener('game-reset-tracks', handleClear);
        return () => window.removeEventListener('game-reset-tracks', handleClear);
    }, [mapData, gameMode]);

    // Countdown Logic
    useEffect(() => {
        if (gameMode !== 'arcade' || countdown === null) return;
        
        if (countdown > 0) {
            const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
            return () => clearTimeout(timer);
        } else if (countdown === 0) {
             const timer = setTimeout(() => setCountdown(null), 1000);
             return () => clearTimeout(timer);
        }
    }, [countdown, gameMode]);

    // Arcade Timer Logic
    useEffect(() => {
        if (gameMode !== 'arcade' || countdown !== null || isPaused) return;
        
        if (arcadeTime > 0) {
            const timer = setTimeout(() => setArcadeTime(arcadeTime - 1), 1000);
            return () => clearTimeout(timer);
        } else {
            onGameOver(scoreRef.current.totalScore + Math.floor(scoreRef.current.currentCombo * scoreRef.current.multiplier));
        }
    }, [arcadeTime, countdown, gameMode, isPaused]);

    // Main Game Loop
    useEffect(() => {
        const canvas = canvasRef.current;
        const ctx = canvas?.getContext('2d', { alpha: false }); 
        if (!canvas || !ctx) return;

        let animationFrameId: number;
        let then = performance.now();
        const interval = 1000 / PHYSICS.FPS;

        const getStaticLayout = (cw: number, ch: number) => {
            if (!assetsRef.current.trackLoaded) return { x: 0, y: 0, w: cw, h: ch };
            const img = assetsRef.current.trackImage;
            
            if (!img.width || !img.height) return { x: 0, y: 0, w: cw, h: ch };

            const imgAspect = img.width / img.height;
            const canvasAspect = cw / ch;
            
            let drawW, drawH, offsetX, offsetY;
            if (canvasAspect > imgAspect) {
                drawH = ch; 
                drawW = ch * imgAspect;
                offsetX = (cw - drawW) / 2; 
                offsetY = 0;
            } else {
                drawW = cw; 
                drawH = cw / imgAspect;
                offsetX = 0; 
                offsetY = (ch - drawH) / 2;
            }
            return { x: offsetX, y: offsetY, w: drawW, h: drawH };
        };

        const updatePhysics = (layout: { x: number, y: number, w: number, h: number }) => {
            if (isPaused) return; 

            if (isReplaying) {
                const state = replayStateRef.current;
                const totalFrames = replayDataRef.current.length;
                if (totalFrames === 0) return;
                if (state.isPlaying) {
                    state.index += state.speed;
                    if (state.index >= totalFrames) state.index = 0;
                }
                const frameIndex = Math.floor(state.index);
                if (replayDataRef.current[frameIndex]) {
                    carRef.current = { ...replayDataRef.current[frameIndex] };
                    if (state.isPlaying) {
                        soundEngine.update(carRef.current.speed, carRef.current.driftAngle, carRef.current.speed > carRef.current.xSpeed, params);
                    }
                }
                state.framesSinceLastUIUpdate++;
                if (state.framesSinceLastUIUpdate > 5) {
                    window.dispatchEvent(new CustomEvent('replay-update', {
                        detail: { current: frameIndex, total: totalFrames, isPlaying: state.isPlaying, speed: state.speed }
                    }));
                    state.framesSinceLastUIUpdate = 0;
                }
                return;
            }

            const isInputBlocked = gameMode === 'arcade' && countdown !== null;
            const car = carRef.current;
            const throttle = !isInputBlocked && inputState.up && !inputState.eBrake;
            
            if (throttle) if (car.speed < params.maxSpeed) car.speed += params.accelerationFactor;
            if (!isInputBlocked && inputState.down) if (car.speed > params.maxReverseSpeed) car.speed -= params.decelerationFactor;

            const isMoving = Math.abs(car.speed) > 0.1;
            if (!isInputBlocked && inputState.left && isMoving) {
                car.isTurning = true;
                const dir = inputState.up ? 1 : (car.speed > 0 ? 1 : -1); 
                car.angularVelocity -= params.turnFactor * (inputState.up ? 1 : (car.speed / params.maxSpeed) * 2) * dir;
            }
            if (!isInputBlocked && inputState.right && isMoving) {
                car.isTurning = true;
                const dir = inputState.up ? 1 : (car.speed > 0 ? 1 : -1);
                car.angularVelocity += params.turnFactor * (inputState.up ? 1 : (car.speed / params.maxSpeed) * 2) * dir;
            }

            car.isReversing = car.speed < 0;
            const angularDamping = 0.94;
            car.angularVelocity *= angularDamping;
            if (!car.isReversing) car.driftAngle += params.driftFactor * car.angularVelocity * params.oversteer;
            const driftDamping = 0.94;
            car.driftAngle *= driftDamping;
            car.angle += car.angularVelocity;
            
            const drag = (inputState.eBrake && !isInputBlocked) ? params.eBrakeDecay : 0.98; 
            const lateralFriction = (inputState.eBrake && !isInputBlocked) ? 0.15 : 1.0; 
            car.speed = car.speed * drag - (car.isReversing ? -1 : 1) * ((Math.abs(car.driftAngle) * car.speed) / 1000) * lateralFriction;

            const turnDrag = (car.isTurning && !inputState.eBrake) ? 0.94 : 1.0;
            car.xSpeed = Math.sin((Math.PI / 180) * (car.angle - car.driftAngle)) * car.speed * turnDrag;
            car.ySpeed = Math.cos((Math.PI / 180) * (car.angle - car.driftAngle)) * car.speed * turnDrag;

            car.xPos += car.xSpeed;
            car.yPos -= car.ySpeed;

            if (mapData) {
                const mapW = mapData.width * TILE_SIZE;
                const mapH = mapData.height * TILE_SIZE;
                if (car.xPos > mapW) car.xPos = 0;
                else if (car.xPos < 0) car.xPos = mapW;
                if (car.yPos > mapH) car.yPos = 0;
                else if (car.yPos < 0) car.yPos = mapH;
            } else {
                if (car.xPos < layout.x) { car.xPos = layout.x; car.speed *= 0.5; }
                if (car.xPos > layout.x + layout.w) { car.xPos = layout.x + layout.w; car.speed *= 0.5; }
                if (car.yPos < layout.y) { car.yPos = layout.y; car.speed *= 0.5; }
                if (car.yPos > layout.y + layout.h) { car.yPos = layout.y + layout.h; car.speed *= 0.5; }
            }

            const score = scoreRef.current;
            const driftMag = Math.abs(car.driftAngle);
            const speedMag = Math.abs(car.speed);
            let uiUpdateNeeded = false;
            
            if (driftMag > 100 && speedMag > 2) {
                if (score.currentCombo > 0) {
                     setScoreState(s => ({ ...s, text: "SPIN OUT!" }));
                     setTimeout(() => setScoreState(s => ({ ...s, text: "" })), 1500);
                     uiUpdateNeeded = true;
                }
                score.currentCombo = 0;
                score.multiplier = 1;
                score.isDrifting = false;
            } else if (driftMag > 15 && speedMag > 3) {
                score.isDrifting = true;
                score.comboTimer = 60;
                const points = (driftMag * speedMag) * 0.1;
                score.currentCombo += points;
                score.driftTimer++;
                if (score.driftTimer > 60) score.multiplier = Math.min(5, Math.floor(score.driftTimer / 60) + 1);
            } else {
                score.isDrifting = false;
                if (score.currentCombo > 0) {
                    score.comboTimer--;
                    if (score.comboTimer <= 0) {
                        score.totalScore += Math.floor(score.currentCombo * score.multiplier);
                        score.currentCombo = 0;
                        score.multiplier = 1;
                        score.driftTimer = 0;
                        uiUpdateNeeded = true;
                    }
                }
            }

            // --- PERFORMANCE OPTIMIZATION ---
            // Only update React State for HUD every 10 frames (approx 6 times a second)
            // Or if a critical event happened (uiUpdateNeeded)
            frameCountRef.current++;
            if (uiUpdateNeeded || frameCountRef.current % 10 === 0) {
                setScoreState(prev => ({
                    ...prev,
                    totalScore: score.totalScore,
                    currentCombo: score.currentCombo,
                    multiplier: score.multiplier,
                    isDrifting: score.comboTimer > 0
                }));
            }

            soundEngine.update(car.speed, car.driftAngle, throttle, params);

            replayDataRef.current.push({ ...car });
            if (replayDataRef.current.length > REPLAY_MAX_FRAMES) {
                replayDataRef.current.shift();
            }
        };

        const render = () => {
            const layout = getStaticLayout(canvas.width, canvas.height);
            updatePhysics(layout);
            
            const ctx = canvas.getContext('2d', { alpha: false });
            if (!ctx) return;
            
            // --- BACKGROUND RENDERING (CACHED) ---
            ctx.setTransform(1, 0, 0, 1, 0, 0);
            
            if (assetsRef.current.carbonPattern) {
                ctx.fillStyle = assetsRef.current.carbonPattern;
                ctx.fillRect(0, 0, canvas.width, canvas.height);
            } else {
                ctx.fillStyle = '#1a1a1a'; 
                ctx.fillRect(0, 0, canvas.width, canvas.height);
            }

            const car = carRef.current;
            let renderScale = 1;
            
            // --- LOADING INDICATOR ---
            if (!mapData && !assetsRef.current.trackLoaded) {
                 ctx.fillStyle = 'rgba(0,0,0,0.7)';
                 ctx.fillRect(0, 0, canvas.width, canvas.height);
                 
                 ctx.font = 'bold 20px sans-serif';
                 ctx.textAlign = 'center';
                 ctx.textBaseline = 'middle';
                 
                 if (loadingState.status === 'error') {
                      ctx.fillStyle = '#EF4444';
                      ctx.fillText(`⚠️ ${loadingState.msg || 'ERROR'}`, canvas.width / 2, canvas.height / 2);
                 } else {
                      ctx.fillStyle = '#6366F1';
                      ctx.fillText("LOADING TRACK...", canvas.width / 2, canvas.height / 2);
                 }
            }

            if (mapData) {
                // --- MAP MODE ---
                const effectiveZoom = params.zoom;
                const cx = canvas.width / 2;
                const cy = canvas.height / 2;
                ctx.setTransform(effectiveZoom, 0, 0, effectiveZoom, cx, cy);
                ctx.translate(-car.xPos, -car.yPos);
                if (assetsRef.current.mapRendered) ctx.drawImage(assetsRef.current.mapCanvas, 0, 0);
                else { ctx.fillStyle = '#111'; ctx.fillRect(0,0, mapData.width*TILE_SIZE, mapData.height*TILE_SIZE); }
            } else {
                // --- STATIC IMAGE MODE ---
                if (assetsRef.current.trackLoaded) {
                    ctx.setTransform(1, 0, 0, 1, 0, 0); 
                    try {
                        const img = assetsRef.current.trackImage;
                        if (img.width > 0 && img.height > 0) {
                            ctx.drawImage(img, layout.x, layout.y, layout.w, layout.h);
                        }
                    } catch (e) { }
                }
                const baseScale = layout.w / REFERENCE_WIDTH;
                renderScale = baseScale * params.zoom; 
                ctx.setTransform(1, 0, 0, 1, 0, 0); 
            }

            // Particles
            const { tireMarks, smokeClouds } = particlesRef.current;
            const particleZoom = mapData ? params.zoom : renderScale;

            if (!isReplaying && !isPaused && (Math.abs(car.speed) > 2 || Math.abs(car.driftAngle) > 5)) {
                const rad = (Math.PI / 180) * (car.angle + car.driftAngle);
                const cos = Math.cos(rad);
                const sin = Math.sin(rad);
                const offsetX = 10 * particleZoom;
                const offsetY = 15 * particleZoom;
                const bt1 = { x: car.xPos - sin * offsetY - cos * offsetX, y: car.yPos + cos * offsetY - sin * offsetX };
                const bt2 = { x: car.xPos - sin * offsetY + cos * offsetX, y: car.yPos + cos * offsetY + sin * offsetX };
                tireMarks.push({ ...bt1, opacity: params.tireMarkOpacity, size: 4 * particleZoom });
                tireMarks.push({ ...bt2, opacity: params.tireMarkOpacity, size: 4 * particleZoom });
                if (Math.random() < 0.3 * params.smokeAmount) {
                    smokeClouds.push({ ...bt1, opacity: params.tireMarkOpacity * params.smokeAmount, size: 10 * particleZoom });
                    smokeClouds.push({ ...bt2, opacity: params.tireMarkOpacity * params.smokeAmount, size: 10 * particleZoom });
                }
            }

            // Optimized Particle Draw (Batch by opacity check only)
            ctx.fillStyle = 'rgba(0,0,0,1)';
            particlesRef.current.tireMarks = tireMarks.filter(mark => mark.opacity > 0.01);
            particlesRef.current.tireMarks.forEach(mark => {
                ctx.globalAlpha = mark.opacity;
                ctx.fillRect(mark.x, mark.y, mark.size, mark.size);
                mark.opacity -= params.tireMarkDecay || 0.02;
            });
            ctx.globalAlpha = 1.0;

            particlesRef.current.smokeClouds = smokeClouds.filter(s => s.opacity > 0.01);
            if (particlesRef.current.smokeClouds.length > PHYSICS.MAX_SMOKE_PARTICLES) particlesRef.current.smokeClouds.splice(0, particlesRef.current.smokeClouds.length - PHYSICS.MAX_SMOKE_PARTICLES);
            
            // Draw smoke
            particlesRef.current.smokeClouds.forEach(smoke => {
                // Optimization: Don't set fillStyle every iteration if color is same
                ctx.fillStyle = `rgba(210, 210, 210, ${smoke.opacity})`; 
                ctx.beginPath();
                const growthFactor = 1 + (1 - smoke.opacity / (params.tireMarkOpacity * params.smokeAmount)) * 2;
                const radius = Math.max((smoke.size * growthFactor), 0.1);
                ctx.arc(smoke.x, smoke.y, radius, 0, Math.PI * 2);
                ctx.fill();
                smoke.opacity -= params.smokeDecay;
            });

            // Draw Car
            if (assetsRef.current.carLoaded && assetsRef.current.offscreenCtx) {
                const offCtx = assetsRef.current.offscreenCtx;
                const offCv = assetsRef.current.offscreenCanvas;
                
                // CACHE: Only redraw car offscreen if hue changed
                if (assetsRef.current.lastCarHue !== params.carHue) {
                    offCtx.clearRect(0, 0, offCv.width, offCv.height);
                    offCtx.globalCompositeOperation = 'source-over';
                    // Expensive filter
                    offCtx.filter = `hue-rotate(${params.carHue}deg)`;
                    offCtx.drawImage(assetsRef.current.carImage, 0, 0, offCv.width, offCv.height);
                    offCtx.filter = 'none';
                    assetsRef.current.lastCarHue = params.carHue;
                }

                ctx.save();
                ctx.translate(car.xPos, car.yPos);
                ctx.rotate((car.angle + car.driftAngle) * Math.PI / 180);
                ctx.scale(renderScale, renderScale);
                ctx.drawImage(offCv, -car.width / 2, -car.height / 2, car.width, car.height);
                ctx.restore();
            }

            ctx.setTransform(1, 0, 0, 1, 0, 0); 
            if (isReplaying) {
                ctx.fillStyle = 'rgba(0, 20, 0, 0.1)'; ctx.fillRect(0, 0, canvas.width, canvas.height);
                ctx.fillStyle = 'rgba(0, 0, 0, 0.1)'; for (let i = 0; i < canvas.height; i += 4) { ctx.fillRect(0, i, canvas.width, 1); }
            }
        };

        const loop = (now: number) => {
            animationFrameId = requestAnimationFrame(loop);
            const delta = now - then;
            if (delta > interval) {
                then = now - (delta % interval);
                render();
            }
        };

        const handleResize = () => {
            canvas.width = window.innerWidth;
            canvas.height = window.innerHeight;
            setScaleFactor(window.innerWidth / REFERENCE_WIDTH);
        };
        
        window.addEventListener('resize', handleResize);
        handleResize();

        loop(performance.now());

        return () => {
            cancelAnimationFrame(animationFrameId);
            window.removeEventListener('resize', handleResize);
        };
    }, [params, assets, soundEngine, isReplaying, mapData, gameMode, countdown, isPaused]); 

    // Input Listeners
    useEffect(() => {
        const handleKey = (e: KeyboardEvent, isDown: boolean) => {
            if (isReplaying) return;
            const key = e.key.toLowerCase();
            
            if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) {
                e.preventDefault();
            }

            if (!isDown && ['arrowup', 'w'].includes(key)) {
                soundEngine.triggerTurbo(params);
            }

            if (['arrowup', 'w'].includes(key)) inputState.up = isDown;
            if (['arrowdown', 's'].includes(key)) inputState.down = isDown;
            if (['arrowleft', 'a'].includes(key)) inputState.left = isDown;
            if (['arrowright', 'd'].includes(key)) inputState.right = isDown;
            if ([' ', 'shift', 'e'].includes(key)) inputState.eBrake = isDown;

            if (isDown) soundEngine.init();
        };
        const down = (e: KeyboardEvent) => handleKey(e, true);
        const up = (e: KeyboardEvent) => handleKey(e, false);
        window.addEventListener('keydown', down);
        window.addEventListener('keyup', up);
        return () => {
            window.removeEventListener('keydown', down);
            window.removeEventListener('keyup', up);
        };
    }, [inputState, soundEngine, params, isReplaying]);

    return (
        <div ref={containerRef} className="absolute inset-0 overflow-hidden bg-black select-none">
            <canvas ref={canvasRef} className="block w-full h-full relative z-10 touch-none" />
            
            {!isReplaying && (
                <GameHUD 
                    score={Math.floor(scoreState.totalScore)} 
                    combo={Math.floor(scoreState.currentCombo)}
                    multiplier={scoreState.multiplier}
                    isDrifting={scoreState.isDrifting}
                    text={scoreState.text}
                    arcadeTime={gameMode === 'arcade' ? arcadeTime : undefined}
                    countdown={countdown}
                    onExit={onExit}
                />
            )}
        </div>
    );
};