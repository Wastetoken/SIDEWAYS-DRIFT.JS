

export interface SynthConfig {
    // Engine Oscillator 1
    osc1Wave: 'sawtooth' | 'square' | 'sine' | 'triangle';
    osc1Detune: number; // -1200 to 1200 cents
    
    // Engine Oscillator 2
    osc2Wave: 'sawtooth' | 'square' | 'sine' | 'triangle';
    osc2Detune: number;
    oscMix: number; // 0 to 1 (blend between osc1 and osc2)

    // Modulation (The "Chop")
    lfoShape: 'sine' | 'square' | 'sawtooth' | 'triangle'; // The user asked for "The Line" (Sawtooth)
    lfoRate: number; // Hz (Idle speed)
    lfoDepth: number; // 0 to 1 (How deep the chop is)

    // FX
    distortion: number; // 0 to 100
    filterCutoff: number; // Hz
    filterResonance: number; // Q factor

    // Global
    basePitch: number; // Hz (Set by the 12 keys)
    synthMasterVolume: number; // Dedicated volume for synth layer
    
    // Tires
    tireBasePitch: number;
    tireFilterQ: number;
}

export interface MapTile {
    x: number; // Grid X
    y: number; // Grid Y
    type: string; // ID from TRACK_PARTS
    rotation: number; // 0, 90, 180, 270
}

export interface MapData {
    width: number;
    height: number;
    tiles: MapTile[];
}

export interface GameParams {
    maxSpeed: number;
    maxReverseSpeed: number;
    accelerationFactor: number;
    decelerationFactor: number;
    driftFactor: number;
    turnFactor: number;
    oversteer: number;
    smokeAmount: number;
    tireMarkOpacity: number;
    smokeDecay: number;
    tireMarkDecay: number;
    zoom: number;
    carHue: number;
    // E-Brake Settings
    eBrakeDecay: number; // 0.90 (Stop) to 0.999 (Ice)

    // Audio Settings
    isMuted: boolean;
    engineVolume: number;
    tireVolume: number;
    turboVolume: number; 
    useCustomSynth: boolean; // Toggle between sample and synth
    synthConfig: SynthConfig;
}

export interface GameAssets {
    carUrl: string;
    trackUrl: string;
    engineAudioUrl: string;
    turboAudioUrl: string; 
}

export const DEFAULT_SYNTH_CONFIG: SynthConfig = {
    osc1Wave: 'sawtooth',
    osc1Detune: 0,
    osc2Wave: 'square',
    osc2Detune: 15,
    oscMix: 0.5,
    lfoShape: 'sawtooth', // Default to "The Line" for aggressive idle
    lfoRate: 6, 
    lfoDepth: 0, // DISABLED to prevent clipping (Was 0.6)
    distortion: 20,
    filterCutoff: 2000,
    filterResonance: 1,
    basePitch: 110, 
    synthMasterVolume: 1.0,
    tireBasePitch: 800,
    tireFilterQ: 10
};

export const DEFAULT_PARAMS: GameParams = {
    maxSpeed: 10,
    maxReverseSpeed: -4,
    accelerationFactor: 0.2,
    decelerationFactor: 0.1, // Matches Braking Power 0.100 from screenshot
    driftFactor: 1.4, // From Screenshot
    turnFactor: 0.24, // From Screenshot
    oversteer: 1.0, // From Screenshot
    smokeAmount: 1,
    tireMarkOpacity: 0.75,
    smokeDecay: 0.02,
    tireMarkDecay: 0.02,
    zoom: 0.4, // Requested specifically
    carHue: 0,
    eBrakeDecay: 0.995, // From Screenshot
    isMuted: false,
    engineVolume: 0.5,
    tireVolume: 0.4,
    turboVolume: 0.6, 
    useCustomSynth: true, 
    synthConfig: DEFAULT_SYNTH_CONFIG
};

export const PORTRAIT_PARAMS: GameParams = {
    ...DEFAULT_PARAMS,
    // Adjustments for portrait if needed, but keeping core physics identical
    zoom: 0.4, 
    driftFactor: 1.4,
    turnFactor: 0.24,
    oversteer: 1.0,
    maxSpeed: 10,
    accelerationFactor: 0.2
};

export interface InputState {
    up: boolean;
    down: boolean;
    left: boolean;
    right: boolean;
    brake: boolean;
    eBrake: boolean;
}

export interface Point {
    x: number;
    y: number;
}

export interface TireMark extends Point {
    opacity: number;
    size: number;
}

export interface SmokeParticle extends Point {
    opacity: number;
    size: number;
}

export interface CarState {
    xPos: number;
    yPos: number;
    xSpeed: number;
    ySpeed: number;
    speed: number;
    driftAngle: number;
    angle: number;
    angularVelocity: number;
    isTurning: boolean;
    isReversing: boolean;
    width: number;
    height: number;
}

// --- NEW TYPES FOR GAME LOGIC ---

export type GameState = 'intro' | 'menu' | 'playing' | 'paused' | 'gameover';
export type GameMode = 'freeroam' | 'arcade';

export interface TrackConfig {
    id: string;
    name: string;
    url: string;
}

export interface LeaderboardEntry {
    name: string;
    score: number;
    date: number;
}