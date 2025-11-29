

export const ASSETS = {
    CAR_IMAGE: 'https://pub-dcb143f570ec45b0bb144e4fffa50137.r2.dev/C1.png',
    
    // Assets
    INTRO_VIDEO: 'https://pub-dcb143f570ec45b0bb144e4fffa50137.r2.dev/main-into-video.mp4',
    MENU_BG: 'https://pub-dcb143f570ec45b0bb144e4fffa50137.r2.dev/main-menu-background.png',
    CARBON_TEXTURE: 'https://pub-ae7dc8b21b364cde9a59c8e164a546e9.r2.dev/CARBON-FIBER-UI.jpg',
    
    TRACK_1: 'https://pub-dcb143f570ec45b0bb144e4fffa50137.r2.dev/Drift-Crowd.png',
    TRACK_2: 'https://pub-dcb143f570ec45b0bb144e4fffa50137.r2.dev/SIDEWAYS%20-%20MAP%20-%20FULL.png',

    ENGINE_AUDIO: '',
    TURBO_AUDIO: '' 
};

export const TRACK_LIST = [
    { id: 'track_1', name: 'Drift Course', url: ASSETS.TRACK_1 },
    { id: 'track_2', name: 'Sideways Full', url: ASSETS.TRACK_2 },
];

export const PHYSICS = {
    MAX_SMOKE_PARTICLES: 500,
    FPS: 60,
};

// Map Maker Constants
export const TILE_SIZE = 256; // Resolution of one map tile
export const GRID_SIZE = 16;  // 16x16 grid

export const TRACK_PARTS = [
    {
        id: 'straight',
        name: 'Straight',
        src: 'https://via.placeholder.com/256/333333/FFFFFF?text=%7C%7C' // Vertical Lines
    },
    {
        id: 'curve',
        name: 'Curve',
        src: 'https://via.placeholder.com/256/333333/FFFFFF?text=%E2%86%B1' // Curve Arrow
    },
    {
        id: 'hairpin',
        name: 'Hairpin',
        src: 'https://via.placeholder.com/256/333333/FFFFFF?text=%E2%8A%83' // U-Turn
    },
    {
        id: 'chicane',
        name: 'Chicane',
        src: 'https://via.placeholder.com/256/333333/FFFFFF?text=%E2%88%BF' // S-Curve
    },
    {
        id: 'start',
        name: 'Start/Finish',
        src: 'https://via.placeholder.com/256/000000/FFFFFF?text=START'
    },
    {
        id: 'grass',
        name: 'Grass',
        src: 'https://via.placeholder.com/256/1a472a/FFFFFF?text=GRASS'
    }
];

export const CAR_PRESETS = [
    {
        id: 'stock_gt3',
        name: '911 GT3 Stock',
        url: 'https://pub-dcb143f570ec45b0bb144e4fffa50137.r2.dev/C1.png',
        hue: 0
    },
    {
        id: 'crimson_gt',
        name: 'Crimson GT',
        url: 'https://pub-dcb143f570ec45b0bb144e4fffa50137.r2.dev/C2.png',
        hue: 0 
    },
    {
        id: 'street_king',
        name: 'Street King',
        url: 'https://pub-dcb143f570ec45b0bb144e4fffa50137.r2.dev/C3.png',
        hue: 0
    },
    {
        id: 'blue_thunder',
        name: 'Blue Thunder',
        url: 'https://pub-dcb143f570ec45b0bb144e4fffa50137.r2.dev/C4.png',
        hue: 0
    },
    {
        id: 'cavertc_red',
        name: 'Cavertc Red',
        url: 'https://pub-dcb143f570ec45b0bb144e4fffa50137.r2.dev/C5.png',
        hue: 0
    },
    {
        id: 'stealth_ops',
        name: 'Stealth Ops',
        url: 'https://pub-dcb143f570ec45b0bb144e4fffa50137.r2.dev/C6.png',
        hue: 0
    },
    {
        id: 'night_runner',
        name: 'Night Runner',
        url: 'https://pub-dcb143f570ec45b0bb144e4fffa50137.r2.dev/C7.png',
        hue: 0
    }
];