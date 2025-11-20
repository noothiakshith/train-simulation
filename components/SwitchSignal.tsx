import React, { useState } from 'react';
import { Html } from '@react-three/drei';
import { JunctionData } from '../types';
import * as THREE from 'three';

interface SwitchSignalProps {
  junction: JunctionData;
  isActive: boolean;
  onToggle: (id: string) => void;
}

export const SwitchSignal: React.FC<SwitchSignalProps> = ({ junction, isActive, onToggle }) => {
  const [hovered, setHovered] = useState(false);

  // Light colors based on state
  // Active = Diverging (Amber/Caution)
  // Inactive = Straight (Green/Clear)
  const lightColor = isActive ? '#f59e0b' : '#22c55e';

  return (
    <group 
      position={junction.position} 
      rotation={[0, junction.rotation, 0]}
      onClick={(e) => {
        e.stopPropagation();
        onToggle(junction.id);
      }}
      onPointerOver={() => setHovered(true)}
      onPointerOut={() => setHovered(false)}
    >
      {/* --- Signal Structure --- */}
      
      {/* Concrete Base */}
      <mesh position={[0, 0.2, 0]} castShadow>
        <boxGeometry args={[0.8, 0.4, 0.8]} />
        <meshStandardMaterial color="#78716c" />
      </mesh>

      {/* Pole */}
      <mesh position={[0, 2, 0]} castShadow>
        <cylinderGeometry args={[0.1, 0.1, 4]} />
        <meshStandardMaterial color="#374151" metalness={0.6} />
      </mesh>

      {/* Signal Head Box */}
      <mesh position={[0, 3.5, 0.2]}>
        <boxGeometry args={[0.6, 1.2, 0.4]} />
        <meshStandardMaterial color="#1f2937" />
      </mesh>

      {/* Hoods for lights */}
      <mesh position={[0, 3.8, 0.4]} rotation={[0.2, 0, 0]}>
         <cylinderGeometry args={[0.15, 0.15, 0.3, 16, 1, true]} />
         <meshStandardMaterial color="#111" side={THREE.DoubleSide} />
      </mesh>
       <mesh position={[0, 3.2, 0.4]} rotation={[0.2, 0, 0]}>
         <cylinderGeometry args={[0.15, 0.15, 0.3, 16, 1, true]} />
         <meshStandardMaterial color="#111" side={THREE.DoubleSide} />
      </mesh>

      {/* Top Light (Stop/Diverge Indicator) */}
      <mesh position={[0, 3.8, 0.35]}>
        <circleGeometry args={[0.12]} />
        <meshBasicMaterial color={isActive ? '#f59e0b' : '#1f2937'} />
      </mesh>
      {/* Point Light for Glow */}
      {isActive && (
        <pointLight position={[0, 3.8, 0.5]} color="#f59e0b" intensity={2} distance={5} />
      )}

      {/* Bottom Light (Go/Straight Indicator) */}
      <mesh position={[0, 3.2, 0.35]}>
        <circleGeometry args={[0.12]} />
        <meshBasicMaterial color={!isActive ? '#22c55e' : '#1f2937'} />
      </mesh>
      {/* Point Light for Glow */}
      {!isActive && (
        <pointLight position={[0, 3.2, 0.5]} color="#22c55e" intensity={2} distance={5} />
      )}

      {/* Interactive Outline Halo */}
      {hovered && (
        <mesh position={[0, 2, 0]}>
          <cylinderGeometry args={[0.6, 0.6, 4.2, 16]} />
          <meshBasicMaterial color="white" opacity={0.1} transparent wireframe />
        </mesh>
      )}

      {/* Label UI */}
      <Html position={[0, 5, 0]} center distanceFactor={15} style={{ pointerEvents: 'none' }}>
        <div className={`px-2 py-1 rounded text-[10px] font-bold uppercase tracking-widest border border-white/20 backdrop-blur-sm transition-all ${isActive ? 'bg-amber-500/80 text-black' : 'bg-green-500/80 text-white'}`}>
          {isActive ? 'DIVERGE' : 'STRAIGHT'}
        </div>
      </Html>
    </group>
  );
};