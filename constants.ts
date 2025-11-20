import { Vector3 } from 'three';
import { TrackData, StationData, TrainConfig, JunctionData } from './types';

// Helper: Create a Stadium shape
const createStadiumTrack = (
  length: number, width: number, y: number, segmentCount: number = 50
): Vector3[] => {
  const radius = width / 2;
  const points: Vector3[] = [];
  const stepsCurve = Math.floor(segmentCount / 4);
  const stepsStraight = Math.floor(segmentCount / 4);

  // 1. Right Curve
  for (let i = 0; i <= stepsCurve; i++) {
    const theta = -Math.PI / 2 + (Math.PI * i) / stepsCurve;
    points.push(new Vector3(length / 2 + Math.cos(theta) * radius, y, Math.sin(theta) * radius));
  }
  // 2. Top Straight
  for (let i = 1; i <= stepsStraight; i++) {
    const t = i / stepsStraight;
    const x = (length / 2) * (1 - t) + (-length / 2) * t;
    points.push(new Vector3(x, y, radius));
  }
  // 3. Left Curve
  for (let i = 0; i <= stepsCurve; i++) {
    const theta = Math.PI / 2 + (Math.PI * i) / stepsCurve;
    points.push(new Vector3(-length / 2 + Math.cos(theta) * radius, y, Math.sin(theta) * radius));
  }
  // 4. Bottom Straight
  for (let i = 1; i < stepsStraight; i++) {
    const t = i / stepsStraight;
    const x = (-length / 2) * (1 - t) + (length / 2) * t;
    points.push(new Vector3(x, y, -radius));
  }
  return points;
};

export const TRACKS: TrackData[] = [
  {
    id: 'main-line',
    color: '#525252', 
    isClosed: true,
    electrified: true,
    points: createStadiumTrack(120, 50, 0.2, 100),
  },
  {
    id: 'inner-loop',
    color: '#525252', 
    isClosed: true,
    electrified: true,
    points: createStadiumTrack(80, 30, 0.2, 80),
  },
  {
    id: 'freight-line',
    color: '#525252', 
    isClosed: true,
    electrified: false, // Diesel only
    points: createStadiumTrack(140, 70, 6.5, 120), // Elevated
  }
];

// Stations now mapped strictly to track positions for stopping logic
export const STATIONS: StationData[] = [
  { 
    id: 'central', 
    name: 'Central Terminal', 
    position: new Vector3(0, 0.5, 25), 
    rotation: 0,
    trackId: 'main-line',
    progress: 0.87 // Bottom straight
  },
  { 
    id: 'north-hubs', 
    name: 'North Logistics', 
    position: new Vector3(0, 0.5, -25), 
    rotation: Math.PI,
    trackId: 'main-line',
    progress: 0.37 // Top straight
  },
  { 
    id: 'metro-center', 
    name: 'Metro Plaza', 
    position: new Vector3(0, 0.5, 15), 
    rotation: 0,
    trackId: 'inner-loop',
    progress: 0.87 // Bottom straight inner
  },
  { 
    id: 'highland', 
    name: 'Sky Deck', 
    position: new Vector3(0, 6.8, 35), 
    rotation: 0,
    trackId: 'freight-line',
    progress: 0.90 // Bottom straight elevated
  },
];

export const JUNCTIONS: JunctionData[] = [
  {
    id: 'junc-main-to-inner',
    sourceTrackId: 'main-line',
    targetTrackId: 'inner-loop',
    sourceProgress: 0.3,
    targetProgress: 0.3,
    position: new Vector3(20, 0, -25),
    rotation: 0,
    divergingOffset: new Vector3(-4, 0, 6) // Visual point to draw curve towards
  },
  {
    id: 'junc-inner-to-main',
    sourceTrackId: 'inner-loop',
    targetTrackId: 'main-line',
    sourceProgress: 0.8,
    targetProgress: 0.8,
    position: new Vector3(-20, 0, 15),
    rotation: Math.PI,
    divergingOffset: new Vector3(4, 0, 6)
  }
];

export const INITIAL_TRAINS: TrainConfig[] = [
  {
    id: 'express-1',
    name: 'Bullet X1',
    type: 'EXPRESS',
    color: '#f8fafc', // White/Silver
    trackId: 'main-line',
    maxSpeed: 1.2,       // Fast
    acceleration: 0.8,   // Quick start
    deceleration: 0.6,
    velocity: 0,
    isRunning: true,
    progress: 0.0,
    length: 1.2,
    status: 'OK'
  },
  {
    id: 'pass-1',
    name: 'City Commuter',
    type: 'PASSENGER',
    color: '#0284c7', // Blue
    trackId: 'main-line',
    maxSpeed: 0.7,
    acceleration: 0.5,
    deceleration: 0.5,
    velocity: 0,
    isRunning: true,
    progress: 0.4,
    length: 1.0,
    status: 'OK'
  },
  {
    id: 'freight-1',
    name: 'Heavy Haul',
    type: 'FREIGHT',
    color: '#d97706', // Amber/Rust
    trackId: 'freight-line',
    maxSpeed: 0.4,       // Slow
    acceleration: 0.15,  // Very heavy
    deceleration: 0.2,   // Hard to stop
    velocity: 0,
    isRunning: true,
    progress: 0.1,
    length: 1.4,
    status: 'OK'
  },
  {
    id: 'metro-1',
    name: 'Metro Inner',
    type: 'PASSENGER',
    color: '#10b981', // Emerald
    trackId: 'inner-loop',
    maxSpeed: 0.6,
    acceleration: 0.6,
    deceleration: 0.7, // Good brakes
    velocity: 0,
    isRunning: true,
    progress: 0.5,
    length: 0.9,
    status: 'OK'
  },
  {
    id: 'freight-2',
    name: 'Cargo Logix',
    type: 'FREIGHT',
    color: '#4b5563', // Gray
    trackId: 'main-line',
    maxSpeed: 0.35,
    acceleration: 0.1,
    deceleration: 0.15,
    velocity: 0,
    isRunning: true,
    progress: 0.1, // Starting behind express
    length: 1.4,
    status: 'OK'
  },
];