import { Vector3 } from 'three';

export type TrainStatus = 'OK' | 'ENGINE_FAULT' | 'SIGNAL_ERROR';
export type TrainType = 'EXPRESS' | 'PASSENGER' | 'FREIGHT';

export interface TrainConfig {
  id: string;
  name: string;
  type: TrainType;
  color: string;
  trackId: string;
  
  // Physics Props
  maxSpeed: number;
  acceleration: number; // How fast it speeds up
  deceleration: number; // How fast it brakes
  velocity: number;     // Current physics velocity (internal)
  
  isRunning: boolean;
  progress: number; // 0 to 1
  length: number; // Visual length scale
  status: TrainStatus; 
}

export interface TrackData {
  id: string;
  points: Vector3[];
  color: string;
  isClosed: boolean;
  electrified: boolean; // New: Determine if we render catenary
}

export interface StationData {
  id: string;
  name: string;
  // Visual placement
  position: Vector3;
  rotation: number; 
  // Logic placement
  trackId: string;   // The track this station serves
  progress: number;  // Where on the track curve it is (0-1)
}

export interface JunctionData {
  id: string;
  sourceTrackId: string;
  targetTrackId: string;
  sourceProgress: number; 
  targetProgress: number; 
  position: Vector3;      
  rotation: number;
  // New: Visual offset for drawing the connecting track geometry
  divergingOffset: Vector3; 
}

export type TrainSwitchHandler = (trainId: string, targetTrackId: string, targetProgress: number) => void;

export interface CameraState {
  mode: 'FREE' | 'FOLLOW';
  trainId: string | null;
}