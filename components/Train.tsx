import React, { useRef, useMemo, useState, useLayoutEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { TrainConfig, TrackData, JunctionData, TrainSwitchHandler, StationData } from '../types';
import { AlertTriangle, XOctagon, MapPin } from 'lucide-react';

interface TrainProps {
  config: TrainConfig;
  allTrains: TrainConfig[]; // Needed for collision detection
  track: TrackData;
  junctions: JunctionData[];
  stations: StationData[];
  activeSwitchIds: string[];
  onTrackSwitch: TrainSwitchHandler;
  setRef: (id: string, ref: THREE.Group) => void;
}

export const Train: React.FC<TrainProps> = ({ 
  config, 
  allTrains,
  track, 
  junctions, 
  stations,
  activeSwitchIds, 
  onTrackSwitch,
  setRef
}) => {
  const groupRef = useRef<THREE.Group>(null);
  const wheelRef = useRef<THREE.Group>(null);
  
  // Physics State
  const progressRef = useRef(config.progress);
  const velocityRef = useRef(0); // Actual speed in units/sec
  const stateRef = useRef<'MOVING' | 'STOPPING_AT_STATION' | 'WAITING' | 'BLOCKED'>('MOVING');
  const waitTimerRef = useRef(0);
  const lastStationIdRef = useRef<string | null>(null);

  // Visual State
  const [alertOpacity, setAlertOpacity] = useState(1);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  // Collision State (Reactive)
  const [collisionBrake, setCollisionBrake] = useState(false);
  const collisionBrakeRef = useRef(false);

  // Train Logical State (Reactive for UI)
  const [trainState, setTrainState] = useState(stateRef.current);
  const lastTrainStateRef = useRef(stateRef.current);

  // Cooldowns
  const switchCooldownRef = useRef(0);

  // Register Ref for Camera Controller
  useLayoutEffect(() => {
    if (groupRef.current) {
      setRef(config.id, groupRef.current);
    }
  }, [config.id, setRef]);

  const curve = useMemo(() => {
    return new THREE.CatmullRomCurve3(track.points, track.isClosed, 'catmullrom', 0.1);
  }, [track]);

  const trackLength = useMemo(() => curve.getLength(), [curve]);

  useFrame((state, delta) => {
    if (!groupRef.current) return;

    // Decrease cooldown
    if (switchCooldownRef.current > 0) switchCooldownRef.current -= delta;

    // Alert Animation
    if (config.status !== 'OK') {
      setAlertOpacity((Math.sin(state.clock.elapsedTime * 8) + 1) / 2);
    }

    // --- PHYSICS ENGINE ---
    
    // 1. Determine Target Speed
    let targetSpeed = 0;
    let accelerationRate = config.acceleration * 0.5; // Scale for simulation feel
    let decelerationRate = config.deceleration * 0.5;

    // Handle Breakdowns
    let maxCap = config.maxSpeed;
    if (config.status === 'ENGINE_FAULT') maxCap *= 0.4;
    if (config.status === 'SIGNAL_ERROR') maxCap = 0;
    if (!config.isRunning) maxCap = 0;

    // --- COLLISION DETECTION (Block System) ---
    let isBlocked = false;
    const SAFE_DISTANCE = 0.12; // 12% of track length buffer
    
    const otherTrainOnTrack = allTrains.find(t => 
      t.id !== config.id && 
      t.trackId === track.id && 
      // Simple distance check considering loop wrapping
      ((t.progress - progressRef.current + 1) % 1) < SAFE_DISTANCE
    );

    if (otherTrainOnTrack) {
       isBlocked = true;
       setStatusMessage("SIGNAL RED");
    } else {
       setStatusMessage(null);
    }

    // Sync Collision State to React
    if (isBlocked !== collisionBrakeRef.current) {
      collisionBrakeRef.current = isBlocked;
      setCollisionBrake(isBlocked);
    }

    // --- STATION LOGIC ---
    const stationOnTrack = stations.find(s => s.trackId === track.id);

    if (stationOnTrack) {
      // Distance to station (0 to 1)
      let distToStation = stationOnTrack.progress - progressRef.current;
      if (distToStation < 0) distToStation += 1; // Wrap around

      const STOP_THRESHOLD = 0.005;
      const BRAKE_RANGE = 0.15;

      if (stateRef.current === 'WAITING') {
         waitTimerRef.current -= delta;
         targetSpeed = 0;
         if (waitTimerRef.current <= 0) {
           stateRef.current = 'MOVING';
           lastStationIdRef.current = stationOnTrack.id;
         }
      } 
      else if (lastStationIdRef.current !== stationOnTrack.id && distToStation < BRAKE_RANGE) {
         // Approaching Station
         if (distToStation < STOP_THRESHOLD) {
            // Arrived
            targetSpeed = 0;
            velocityRef.current = 0; // Hard stop snap
            stateRef.current = 'WAITING';
            waitTimerRef.current = 3.0; // Wait 3 seconds
         } else {
            // Braking Curve
            stateRef.current = 'STOPPING_AT_STATION';
            const factor = distToStation / BRAKE_RANGE;
            maxCap = Math.max(0.1, maxCap * Math.pow(factor, 0.5)); // Smooth ease out
         }
      } else {
         // Far away or just left
         if (distToStation > 0.2) {
            lastStationIdRef.current = null; // Reset allow stop
         }
         stateRef.current = 'MOVING';
      }
    }

    // Sync Train State to React
    if (stateRef.current !== lastTrainStateRef.current) {
      lastTrainStateRef.current = stateRef.current;
      setTrainState(stateRef.current);
    }

    // Calculate final target
    if (isBlocked) {
      targetSpeed = 0;
      decelerationRate *= 2; // Emergency braking
    } else if (stateRef.current === 'MOVING') {
      targetSpeed = maxCap;
    } else if (stateRef.current === 'STOPPING_AT_STATION') {
      targetSpeed = Math.min(maxCap, targetSpeed); // Cap speed based on braking curve
    } else if (stateRef.current === 'WAITING') {
      targetSpeed = 0;
    }

    // Apply Inertia (Physics)
    // v = u + at
    if (velocityRef.current < targetSpeed) {
       velocityRef.current += accelerationRate * delta;
       if (velocityRef.current > targetSpeed) velocityRef.current = targetSpeed;
    } else if (velocityRef.current > targetSpeed) {
       velocityRef.current -= decelerationRate * delta;
       if (velocityRef.current < targetSpeed) velocityRef.current = targetSpeed;
    }

    // --- MOVEMENT ---
    // Convert velocity (units/sec) to progress (0-1)
    // Velocity is relative to track length.
    const progressDelta = (velocityRef.current * delta * 10) / trackLength;
    
    progressRef.current += progressDelta;
    if (progressRef.current > 1) progressRef.current -= 1;
    if (progressRef.current < 0) progressRef.current += 1;


    // --- SWITCH LOGIC (unchanged but robust) ---
    if (switchCooldownRef.current <= 0 && config.status === 'OK') {
      for (const junction of junctions) {
        if (junction.sourceTrackId === track.id) {
          const dist = Math.abs(progressRef.current - junction.sourceProgress);
          if (dist < 0.01 && activeSwitchIds.includes(junction.id)) {
             onTrackSwitch(config.id, junction.targetTrackId, junction.targetProgress);
             switchCooldownRef.current = 2.0;
             return; 
          }
        }
      }
    }

    // --- RENDERING POSITIONS ---
    const BOGIE_SPACING = config.type === 'EXPRESS' ? 3.5 : 2.5;
    const bogieDelta = (BOGIE_SPACING / 2) / trackLength;
    
    let tFront = progressRef.current + bogieDelta;
    let tRear = progressRef.current - bogieDelta;
    if (tFront > 1) tFront -= 1;
    if (tRear < 0) tRear += 1;

    const posFront = curve.getPointAt(tFront);
    const posRear = curve.getPointAt(tRear);
    const centerPos = new THREE.Vector3().addVectors(posFront, posRear).multiplyScalar(0.5);
    
    groupRef.current.position.copy(centerPos);
    // lookAt aligns the -Z axis to the target. 
    // Since tFront is ahead of tRear, this aligns -Z to Forward.
    // Thus, we must build models where -Z is the front.
    groupRef.current.lookAt(posFront);
    groupRef.current.position.y += 0.52;

    if (wheelRef.current) {
      wheelRef.current.rotation.x += velocityRef.current * 5;
    }
  });

  // Render different trains based on Type
  const renderTrainBody = () => {
    switch (config.type) {
      case 'EXPRESS':
        return (
          <group position={[0, 0.4, 0]}>
             {/* Aerodynamic Nose (Points to -Z) */}
             <mesh position={[0, 0.3, -2.0]} rotation={[-0.2, 0, 0]}>
                {/* Cone pointing forward (-Z) */}
                <cylinderGeometry args={[0.1, 1.4, 2.5, 16, 1, false, 0, Math.PI]} rotation={[0, 0, Math.PI/2]} />
                <meshStandardMaterial color={config.color} metalness={0.8} roughness={0.2} />
             </mesh>
             {/* Main Body */}
             <mesh position={[0, 0.6, 0.5]}>
                <boxGeometry args={[1.4, 1.1, 5.0]} />
                <meshStandardMaterial color={config.color} metalness={0.6} roughness={0.3} />
             </mesh>
             {/* Stripe */}
             <mesh position={[0, 0.6, 0.5]}>
                 <boxGeometry args={[1.45, 0.2, 5.1]} />
                 <meshStandardMaterial color="#3b82f6" />
             </mesh>
             {/* Windows - Continuous Strip */}
             <mesh position={[0, 0.8, 0.5]}>
                 <boxGeometry args={[1.42, 0.3, 4.0]} />
                 <meshStandardMaterial color="#111" />
             </mesh>
          </group>
        );
      
      case 'FREIGHT':
        return (
          <group position={[0, 0.4, 0]}>
             {/* Locomotive Cab - Boxy (At Front -Z) */}
             <mesh position={[0, 0.8, -1.5]}>
                <boxGeometry args={[1.4, 1.4, 1.8]} />
                <meshStandardMaterial color={config.color} roughness={0.7} />
             </mesh>
             {/* Engine Block */}
             <mesh position={[0, 0.6, 0.5]}>
                <boxGeometry args={[1.2, 1.0, 3.0]} />
                <meshStandardMaterial color="#333" roughness={0.8} />
             </mesh>
             {/* Connector */}
             <mesh position={[0, 0.3, 2.2]}>
                <cylinderGeometry args={[0.1, 0.1, 1.5]} rotation={[Math.PI/2, 0, 0]} />
                <meshStandardMaterial color="#111" />
             </mesh>
             {/* Cargo Container (Simulated wagon behind) */}
             <mesh position={[0, 0.8, 4.0]}>
                <boxGeometry args={[1.3, 1.3, 2.5]} />
                <meshStandardMaterial color="#1e40af" roughness={0.5} />
             </mesh>
          </group>
        );

      case 'PASSENGER':
      default:
        return (
          <group position={[0, 0.4, 0]}>
             {/* Standard Body */}
             <mesh position={[0, 0.6, 0]}>
                <boxGeometry args={[1.3, 1.2, 4.8]} />
                <meshStandardMaterial color={config.color} metalness={0.3} roughness={0.4} />
             </mesh>
             {/* Roof */}
             <mesh position={[0, 1.25, 0]}>
                 <cylinderGeometry args={[0.7, 0.7, 4.8, 4, 1, false, Math.PI/4]} rotation={[0,0,Math.PI/2]}/>
                 <meshStandardMaterial color="#4b5563" />
             </mesh>
             {/* Individual Windows */}
             {[-1.5, -0.5, 0.5, 1.5].map((z, i) => (
               <mesh key={i} position={[0, 0.7, z]}>
                  <boxGeometry args={[1.35, 0.4, 0.6]} />
                  <meshStandardMaterial color="#222" />
               </mesh>
             ))}
          </group>
        );
    }
  };

  return (
    <group ref={groupRef}>
      {/* UI Alerts */}
      {(config.status !== 'OK' || trainState === 'WAITING' || collisionBrake) && (
        <Html position={[0, 3, 0]} center distanceFactor={15} style={{ pointerEvents: 'none' }}>
           <div 
             className={`flex flex-col items-center gap-1 px-2 py-1 rounded text-[10px] font-bold uppercase tracking-wide border shadow-lg whitespace-nowrap backdrop-blur-md ${
                collisionBrake ? 'bg-red-600/90 text-white border-red-400' :
                trainState === 'WAITING' ? 'bg-blue-600/80 text-white border-blue-400' :
                config.status === 'SIGNAL_ERROR' ? 'bg-red-600/90 text-white border-red-400' : 
                'bg-amber-500/90 text-black border-amber-600'
             }`}
             style={{ opacity: trainState === 'WAITING' ? 1 : 0.8 + alertOpacity * 0.2 }}
           >
             {trainState === 'WAITING' && <><MapPin size={12} /> Station Stop</>}
             {collisionBrake && <><XOctagon size={12} /> BLOCK WAIT</>}
             {!collisionBrake && trainState !== 'WAITING' && config.status !== 'OK' && (
               <><AlertTriangle size={12} /> {config.status.replace('_', ' ')}</>
             )}
           </div>
        </Html>
      )}

      {/* Physics-based Train Mesh */}
      {renderTrainBody()}

      {/* Wheels */}
      <group ref={wheelRef}>
        <mesh position={[0, 0.15, 1.5]} rotation={[0, 0, Math.PI/2]}>
           <cylinderGeometry args={[0.15, 0.15, 1.4, 16]} />
           <meshStandardMaterial color="#333" />
        </mesh>
        <mesh position={[0, 0.15, -1.5]} rotation={[0, 0, Math.PI/2]}>
           <cylinderGeometry args={[0.15, 0.15, 1.4, 16]} />
           <meshStandardMaterial color="#333" />
        </mesh>
      </group>
    </group>
  );
};