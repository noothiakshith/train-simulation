import React, { useState, Suspense, useEffect, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Environment, Sky } from '@react-three/drei';
import * as THREE from 'three';
import { INITIAL_TRAINS, TRACKS, STATIONS, JUNCTIONS } from './constants';
import { Track } from './components/Track';
import { Train } from './components/Train';
import { Station } from './components/Station';
import { Controls } from './components/Controls';
import { SwitchSignal } from './components/SwitchSignal';
import { Catenary } from './components/Catenary';
import { SwitchPoint } from './components/SwitchPoint';
import { Scenery } from './components/Scenery';
import { TrainConfig, CameraState } from './types';

// Camera Controller Component using direct Ref access for smoothness
const CameraController: React.FC<{ 
  cameraState: CameraState; 
  trainRefs: React.MutableRefObject<Record<string, THREE.Group>>;
}> = ({ cameraState, trainRefs }) => {
  const targetPos = useRef(new THREE.Vector3());
  const targetDir = useRef(new THREE.Vector3());
  const currentLookAt = useRef(new THREE.Vector3());
  
  // Standard vectors
  const UP = new THREE.Vector3(0, 1, 0);

  // Priority 1 ensures this runs AFTER the train physics update (Priority 0 default)
  useFrame((state, delta) => {
    if (cameraState.mode === 'FOLLOW' && cameraState.trainId) {
      const trainObj = trainRefs.current[cameraState.trainId];
      
      if (trainObj) {
         // 1. Get Train Physics State
         trainObj.getWorldPosition(targetPos.current);
         // getWorldDirection returns the positive Z axis (Backwards in our model logic)
         trainObj.getWorldDirection(targetDir.current); 
         
         // 2. Calculate Ideal Camera Position (Chase Cam)
         // We want to be Behind (+Z direction) and Up
         const idealPos = targetPos.current.clone()
           .add(targetDir.current.clone().multiplyScalar(18)) // 18 units behind
           .add(new THREE.Vector3(0, 8, 0));                  // 8 units up

         // 3. Calculate Ideal Look Target
         // Look slightly ahead of the train (Negative Z direction is forward)
         const forwardDir = targetDir.current.clone().negate();
         const idealLookAt = targetPos.current.clone()
           .add(forwardDir.multiplyScalar(5)) // Look 5 units ahead
           .add(new THREE.Vector3(0, 1, 0));  // Look slightly above track

         // 4. Smooth Interpolation (Damping)
         // Lerp factor depends on delta to be framerate independent
         // Position is slower (laggy feel), LookAt is faster (responsive)
         const posLerpFactor = 2.0 * delta; 
         const lookLerpFactor = 3.0 * delta;

         state.camera.position.lerp(idealPos, posLerpFactor);
         
         // Smooth the LookAt target to prevent jitter on curves
         currentLookAt.current.lerp(idealLookAt, lookLerpFactor);
         state.camera.lookAt(currentLookAt.current);
      }
    }
  }, 1); // Priority 1

  return null;
};

const App: React.FC = () => {
  const [trains, setTrains] = useState<TrainConfig[]>(INITIAL_TRAINS);
  const [activeSwitchIds, setActiveSwitchIds] = useState<string[]>([]);
  const [cameraState, setCameraState] = useState<CameraState>({ mode: 'FREE', trainId: null });
  
  // Store references to active train meshes for the Camera Controller
  const trainRefs = useRef<Record<string, THREE.Group>>({});

  // --- SIMULATION EVENT LOOP ---
  useEffect(() => {
    const interval = setInterval(() => {
      setTrains((currentTrains) => {
        return currentTrains.map((train) => {
          // 1. Auto-Repair Logic
          if (train.status !== 'OK') {
             // 20% chance per second to fix the issue
             if (Math.random() < 0.20) {
                return { ...train, status: 'OK' };
             }
             return train; // Still broken
          }

          // 2. Breakdown Logic
          // Only running trains can break down
          if (train.isRunning && train.maxSpeed > 0.1) { // Check maxSpeed isn't 0
             // 0.5% chance per second (reduced freq)
             if (Math.random() < 0.005) {
                const failureType = Math.random() > 0.5 ? 'ENGINE_FAULT' : 'SIGNAL_ERROR';
                return { ...train, status: failureType };
             }
          }
          return train;
        });
      });
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  const handleToggleTrain = (id: string) => {
    setTrains((prev) =>
      prev.map((t) => (t.id === id ? { ...t, isRunning: !t.isRunning } : t))
    );
  };

  const handleSpeedChange = (id: string, speed: number) => {
    setTrains((prev) =>
      prev.map((t) => (t.id === id ? { ...t, maxSpeed: speed } : t))
    );
  };

  const handleToggleSwitch = (id: string) => {
    setActiveSwitchIds(prev => 
      prev.includes(id) ? prev.filter(swId => swId !== id) : [...prev, id]
    );
  };

  const handleTrackSwitch = (trainId: string, targetTrackId: string, targetProgress: number) => {
    setTrains(prev => prev.map(t => {
       if (t.id === trainId) {
         return {
           ...t,
           trackId: targetTrackId,
           progress: targetProgress
         }
       }
       return t;
    }));
  };

  const handleCameraFocus = (id: string | null) => {
    setCameraState({ mode: id ? 'FOLLOW' : 'FREE', trainId: id });
  };

  return (
    <div className="relative w-full h-screen bg-[#111827]">
      {/* 3D Scene */}
      <Canvas shadows dpr={[1, 2]} camera={{ position: [40, 60, 60], fov: 45 }}>
        <color attach="background" args={['#e0f2fe']} />
        
        {/* Fog Optimization */}
        <fog attach="fog" args={['#e0f2fe', 150, 700]} />
        
        <ambientLight intensity={0.8} />
        <directionalLight 
          position={[80, 100, 40]} 
          intensity={2.0} 
          castShadow 
          shadow-mapSize={[1024, 1024]} 
          shadow-bias={-0.0001}
        />

        <Sky sunPosition={[80, 100, 40]} turbidity={5} rayleigh={1} />
        <Environment preset="city" />

        {/* Controller for Follow Mode */}
        <CameraController cameraState={cameraState} trainRefs={trainRefs} />

        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.6, 0]} receiveShadow>
          <planeGeometry args={[2000, 2000]} />
          <meshStandardMaterial color="#3f4d3f" roughness={1} />
        </mesh>
        
        {/* Vegetation */}
        <Scenery />
        
        <Suspense fallback={null}>
          <group position={[0, 0, 0]}>
            {TRACKS.map((track) => (
              <React.Fragment key={track.id}>
                <Track track={track} />
                {/* Render overhead wires if electrified */}
                {track.electrified && <Catenary track={track} />}
              </React.Fragment>
            ))}

            {STATIONS.map((station) => (
              <Station key={station.id} data={station} />
            ))}

            {JUNCTIONS.map((junc) => (
              <React.Fragment key={junc.id}>
                <SwitchSignal 
                  junction={junc} 
                  isActive={activeSwitchIds.includes(junc.id)} 
                  onToggle={handleToggleSwitch}
                />
                <SwitchPoint 
                  junction={junc}
                  isActive={activeSwitchIds.includes(junc.id)}
                />
              </React.Fragment>
            ))}

            {trains.map((train) => {
              const track = TRACKS.find((t) => t.id === train.trackId);
              if (!track) return null;
              return (
                <Train 
                  key={train.id} 
                  config={train} 
                  allTrains={trains}
                  track={track} 
                  junctions={JUNCTIONS}
                  stations={STATIONS}
                  activeSwitchIds={activeSwitchIds}
                  onTrackSwitch={handleTrackSwitch}
                  setRef={(id, ref) => (trainRefs.current[id] = ref)}
                />
              );
            })}
          </group>
        </Suspense>
        
        {/* Only enable Orbit Controls in FREE mode */}
        {cameraState.mode === 'FREE' && (
          <OrbitControls 
            enablePan={true} 
            enableZoom={true}
            enableDamping={true} 
            dampingFactor={0.05} 
            rotateSpeed={0.5}    
            maxPolarAngle={Math.PI / 2.1} 
            minDistance={5}     
            maxDistance={200}
            makeDefault
          />
        )}
      </Canvas>

      {/* UI Layer */}
      <div className="absolute top-0 left-0 p-6 pointer-events-none drop-shadow-md">
        <h1 className="text-3xl font-black text-white tracking-tighter">
          RAILSIM <span className="text-blue-500">PRO</span>
        </h1>
        <p className="text-white/70 text-xs font-medium mt-1 max-w-xs">
          Network Operations Center • Real-time Monitoring
        </p>
        <div className="mt-4 bg-black/40 p-3 rounded-md border-l-4 border-amber-500 backdrop-blur-md">
           <p className="text-[10px] text-amber-400 font-bold uppercase">System Alert</p>
           <p className="text-xs text-gray-200 mt-1">Click Signals to switch tracks.<br/>Use Camera icon to follow trains.</p>
        </div>
      </div>

      <Controls 
        trains={trains} 
        onToggleTrain={handleToggleTrain} 
        onSpeedChange={handleSpeedChange} 
        onCameraFocus={handleCameraFocus}
        focusedTrainId={cameraState.trainId}
      />
    </div>
  );
};

export default App;