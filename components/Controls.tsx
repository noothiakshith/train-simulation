import React from 'react';
import { TrainConfig } from '../types';
import { Play, Pause, Zap, AlertTriangle, Wrench, Camera, Eye } from 'lucide-react';

interface ControlsProps {
  trains: TrainConfig[];
  onToggleTrain: (id: string) => void;
  onSpeedChange: (id: string, speed: number) => void;
  onCameraFocus: (id: string | null) => void;
  focusedTrainId: string | null;
}

export const Controls: React.FC<ControlsProps> = ({ trains, onToggleTrain, onSpeedChange, onCameraFocus, focusedTrainId }) => {
  return (
    <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-gray-950 via-gray-900/90 to-transparent pointer-events-none">
      
      {/* Global Reset View Button */}
      {focusedTrainId && (
        <div className="pointer-events-auto absolute top-[-60px] left-1/2 transform -translate-x-1/2">
            <button 
                onClick={() => onCameraFocus(null)}
                className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-full shadow-lg flex items-center gap-2 text-sm font-bold transition-all"
            >
                <Eye size={16} /> Reset to God View
            </button>
        </div>
      )}

      <div className="flex overflow-x-auto pb-2 gap-4 justify-start md:justify-center items-end px-2 no-scrollbar">
        {trains.map((train) => {
          const isError = train.status !== 'OK';
          const isCritical = train.status === 'SIGNAL_ERROR';
          const isFocused = focusedTrainId === train.id;

          return (
            <div 
              key={train.id} 
              className={`pointer-events-auto flex-shrink-0 w-48 backdrop-blur-md border rounded-lg p-3 shadow-xl hover:scale-105 transition-all ${
                isError 
                  ? isCritical ? 'bg-red-950/80 border-red-500' : 'bg-amber-950/80 border-amber-500' 
                  : isFocused ? 'bg-blue-900/60 border-blue-400 ring-2 ring-blue-500/50' : 'bg-black/60 border-white/10 hover:bg-black/70'
              }`}
              style={{ borderTop: isError ? undefined : `2px solid ${train.color}` }}
            >
              <div className="flex justify-between items-start mb-2">
                <div>
                  <h3 className="text-white font-bold text-xs uppercase tracking-wider flex items-center gap-1">
                    {train.name}
                    {isError && (
                      <AlertTriangle size={12} className={isCritical ? 'text-red-500' : 'text-amber-500'} />
                    )}
                  </h3>
                  <p className={`text-[10px] font-mono mt-0.5 ${isError ? 'text-white/90 font-bold' : 'text-gray-400'}`}>
                     {isError ? train.status.replace('_', ' ') : `ID: ${train.id.split('-')[1]}`}
                  </p>
                </div>
                
                {/* Camera Toggle */}
                <button 
                    onClick={() => onCameraFocus(isFocused ? null : train.id)}
                    className={`p-1.5 rounded-full transition-colors ${isFocused ? 'bg-blue-500 text-white' : 'bg-white/10 text-gray-400 hover:text-white'}`}
                    title="Follow Train"
                >
                    <Camera size={12} />
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => onToggleTrain(train.id)}
                  disabled={isCritical}
                  className={`p-2 rounded-md transition-all active:scale-95 flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed ${
                    isError
                      ? 'bg-white/10 text-white'
                      : train.isRunning 
                        ? 'bg-amber-500/20 text-amber-400 hover:bg-amber-500/30 border border-amber-500/30' 
                        : 'bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30 border border-emerald-500/30'
                  }`}
                >
                  {isError ? <Wrench size={14} /> : train.isRunning ? <Pause size={14} fill="currentColor" /> : <Play size={14} fill="currentColor" />}
                </button>

                <div className="flex-1 flex flex-col justify-center">
                  <div className="flex justify-between items-center mb-1">
                     <Zap size={10} className={isError ? "text-gray-400" : "text-yellow-500"} />
                     <span className="text-[9px] text-gray-400">
                       {Math.round((isError && train.status === 'ENGINE_FAULT' ? train.speed * 0.4 : train.speed) * 100)}%
                     </span>
                  </div>
                  <input
                    type="range"
                    min="0.01"
                    max={train.maxSpeed}
                    step="0.01"
                    value={train.speed}
                    disabled={isError}
                    onChange={(e) => onSpeedChange(train.id, parseFloat(e.target.value))}
                    className={`w-full h-1.5 rounded-full appearance-none cursor-pointer ${isError ? 'bg-red-800/50' : 'bg-gray-700 accent-white hover:accent-gray-300'}`}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};