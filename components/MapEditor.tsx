
import React, { useState, useRef, useEffect } from 'react';
import { X, Save, Eraser, RotateCw, Grid as GridIcon } from 'lucide-react';
import { TRACK_PARTS, GRID_SIZE, ASSETS } from '../constants';
import { MapTile, MapData } from '../types';

interface MapEditorProps {
    initialData: MapData | null;
    onSave: (data: MapData) => void;
    onClose: () => void;
}

export const MapEditor: React.FC<MapEditorProps> = ({ initialData, onSave, onClose }) => {
    // 16x16 Grid
    const [tiles, setTiles] = useState<MapTile[]>(initialData?.tiles || []);
    const [selectedToolId, setSelectedToolId] = useState<string>(TRACK_PARTS[0].id);
    const [isEraser, setIsEraser] = useState(false);
    
    // Render the grid visualization
    const gridCells = [];
    for (let y = 0; y < GRID_SIZE; y++) {
        for (let x = 0; x < GRID_SIZE; x++) {
            gridCells.push({ x, y });
        }
    }

    const handleCellClick = (x: number, y: number) => {
        const existingTileIndex = tiles.findIndex(t => t.x === x && t.y === y);

        if (isEraser) {
            if (existingTileIndex !== -1) {
                const newTiles = [...tiles];
                newTiles.splice(existingTileIndex, 1);
                setTiles(newTiles);
            }
            return;
        }

        if (existingTileIndex !== -1) {
            // If clicking existing tile with same tool -> Rotate
            // If different tool -> Replace
            const existing = tiles[existingTileIndex];
            if (existing.type === selectedToolId) {
                const newTiles = [...tiles];
                newTiles[existingTileIndex] = {
                    ...existing,
                    rotation: (existing.rotation + 90) % 360
                };
                setTiles(newTiles);
            } else {
                const newTiles = [...tiles];
                newTiles[existingTileIndex] = {
                    ...existing,
                    type: selectedToolId,
                    rotation: 0
                };
                setTiles(newTiles);
            }
        } else {
            // Place new
            setTiles([...tiles, { x, y, type: selectedToolId, rotation: 0 }]);
        }
    };

    const handleSave = () => {
        onSave({
            width: GRID_SIZE,
            height: GRID_SIZE,
            tiles
        });
    };

    return (
        <div 
            className="absolute inset-0 z-50 bg-[#121212] flex flex-col animate-in fade-in duration-300"
            style={{
                backgroundImage: `url(${ASSETS.CARBON_TEXTURE})`,
                backgroundSize: '300px',
                backgroundBlendMode: 'multiply',
                backgroundColor: '#0a0a0a'
            }}
        >
            {/* Header */}
            <div className="flex items-center justify-between p-4 bg-black/80 backdrop-blur-sm border-b border-white/5 shadow-lg z-10">
                <div className="flex items-center gap-3">
                    <div className="p-2 bg-indigo-500/20 rounded-lg">
                        <GridIcon size={24} className="text-indigo-400" />
                    </div>
                    <div>
                        <h2 className="text-lg font-bold text-white leading-tight">Map Maker</h2>
                        <p className="text-xs text-gray-400">Tap to place. Tap again to rotate.</p>
                    </div>
                </div>
                <div className="flex gap-2">
                    <button 
                        onClick={onClose}
                        className="px-4 py-2 rounded-lg font-bold text-gray-400 hover:bg-white/5 transition-colors"
                    >
                        Cancel
                    </button>
                    <button 
                        onClick={handleSave}
                        className="flex items-center gap-2 px-5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg font-bold shadow-[0_0_15px_rgba(79,70,229,0.4)] transition-all active:scale-95"
                    >
                        <Save size={18} /> Save & Test
                    </button>
                </div>
            </div>

            {/* Grid Canvas Area - Scrollable */}
            <div className="flex-1 overflow-auto bg-transparent relative flex items-center justify-center p-8 touch-pan-x touch-pan-y">
                <div 
                    className="relative bg-[#151515] shadow-2xl border-4 border-[#333]"
                    style={{
                        display: 'grid',
                        gridTemplateColumns: `repeat(${GRID_SIZE}, 64px)`,
                        gridTemplateRows: `repeat(${GRID_SIZE}, 64px)`,
                        width: `${GRID_SIZE * 64}px`,
                        height: `${GRID_SIZE * 64}px`
                    }}
                >
                    {/* Grid Lines Overlay */}
                    <div 
                        className="absolute inset-0 pointer-events-none opacity-20"
                        style={{
                            backgroundImage: `linear-gradient(#444 1px, transparent 1px), linear-gradient(90deg, #444 1px, transparent 1px)`,
                            backgroundSize: '64px 64px'
                        }}
                    />

                    {/* Cells */}
                    {gridCells.map((cell) => {
                        const tile = tiles.find(t => t.x === cell.x && t.y === cell.y);
                        const part = tile ? TRACK_PARTS.find(p => p.id === tile.type) : null;

                        return (
                            <div 
                                key={`${cell.x}-${cell.y}`}
                                onClick={() => handleCellClick(cell.x, cell.y)}
                                className={`
                                    w-full h-full border border-white/5 relative cursor-pointer
                                    hover:bg-white/5 active:bg-white/10 transition-colors
                                `}
                            >
                                {tile && part && (
                                    <div 
                                        className="w-full h-full"
                                        style={{
                                            backgroundImage: `url(${part.src})`,
                                            backgroundSize: 'cover',
                                            transform: `rotate(${tile.rotation}deg)`
                                        }}
                                    />
                                )}
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* Bottom Toolbar */}
            <div className="bg-black/90 backdrop-blur-md border-t border-white/5 p-4 safe-area-bottom">
                <div className="flex items-center gap-4 overflow-x-auto pb-2 scrollbar-hide">
                    {/* Eraser Tool */}
                    <button
                        onClick={() => setIsEraser(true)}
                        className={`
                            flex-shrink-0 flex flex-col items-center justify-center w-20 h-20 rounded-xl border-2 transition-all
                            ${isEraser 
                                ? 'bg-red-500/20 border-red-500 shadow-[0_0_10px_rgba(239,68,68,0.3)]' 
                                : 'bg-[#222]/50 border-white/10 text-gray-500 hover:bg-[#2a2a2a]'
                            }
                        `}
                    >
                        <Eraser size={24} className={isEraser ? 'text-red-400' : 'text-gray-400'} />
                        <span className={`text-[10px] font-bold mt-2 uppercase ${isEraser ? 'text-red-400' : 'text-gray-500'}`}>Eraser</span>
                    </button>

                    <div className="w-px h-12 bg-white/10 mx-2" />

                    {/* Track Parts */}
                    {TRACK_PARTS.map((part) => (
                        <button
                            key={part.id}
                            onClick={() => {
                                setIsEraser(false);
                                setSelectedToolId(part.id);
                            }}
                            className={`
                                flex-shrink-0 flex flex-col items-center justify-center w-20 h-20 rounded-xl border-2 transition-all relative overflow-hidden group
                                ${!isEraser && selectedToolId === part.id
                                    ? 'bg-indigo-600/20 border-indigo-500 shadow-[0_0_10px_rgba(99,102,241,0.3)]' 
                                    : 'bg-[#222]/50 border-white/10 hover:bg-[#2a2a2a]'
                                }
                            `}
                        >
                            <img src={part.src} className="w-10 h-10 object-contain mb-1 drop-shadow-lg opacity-80 group-hover:opacity-100" />
                            <span className={`text-[10px] font-bold uppercase ${!isEraser && selectedToolId === part.id ? 'text-indigo-400' : 'text-gray-500'}`}>
                                {part.name}
                            </span>
                        </button>
                    ))}
                </div>
            </div>
        </div>
    );
};
