import React from 'react';
import { StationData } from '../types';
import { Html } from '@react-three/drei';
import * as THREE from 'three';

interface StationProps {
  data: StationData;
}

export const Station: React.FC<StationProps> = ({ data }) => {
  return (
    <group position={data.position} rotation={[0, data.rotation, 0]}>
      
      {/* --- Platform Base --- */}
      {/* Main Concrete Slab */}
      <mesh position={[0, 0.25, 0]} receiveShadow castShadow>
        <boxGeometry args={[12, 0.5, 4]} />
        <meshStandardMaterial color="#9ca3af" roughness={0.8} />
      </mesh>
      
      {/* Safety Strip (Yellow Line) */}
      <mesh position={[0, 0.51, 1.6]}>
        <planeGeometry args={[12, 0.2]} rotation={[-Math.PI/2, 0, 0]} />
        <meshStandardMaterial color="#eab308" />
      </mesh>
      <mesh position={[0, 0.51, -1.6]}>
        <planeGeometry args={[12, 0.2]} rotation={[-Math.PI/2, 0, 0]} />
        <meshStandardMaterial color="#eab308" />
      </mesh>

      {/* --- Roof Structure --- */}
      {/* Support Beams (Central Columns) */}
      <group position={[0, 0, 0]}>
         <mesh position={[-4, 2, 0]} castShadow>
            <cylinderGeometry args={[0.15, 0.2, 4]} />
            <meshStandardMaterial color="#1f2937" metalness={0.6} roughness={0.2} />
         </mesh>
         <mesh position={[0, 2, 0]} castShadow>
            <cylinderGeometry args={[0.15, 0.2, 4]} />
            <meshStandardMaterial color="#1f2937" metalness={0.6} roughness={0.2} />
         </mesh>
         <mesh position={[4, 2, 0]} castShadow>
            <cylinderGeometry args={[0.15, 0.2, 4]} />
            <meshStandardMaterial color="#1f2937" metalness={0.6} roughness={0.2} />
         </mesh>
      </group>

      {/* Roof Canopy - Modern Arched Glass */}
      <group position={[0, 4, 0]}>
        {/* Main Glass Arch */}
        <mesh rotation={[Math.PI / 2, 0, 0]}>
           {/* Half cylinder: radiusTop, radiusBottom, height, segments... thetaStart, thetaLength */}
           <cylinderGeometry args={[3, 3, 12.2, 32, 1, true, 0, Math.PI]} />
           <meshPhysicalMaterial 
             color="#a5f3fc" 
             metalness={0.1} 
             roughness={0.1} 
             transmission={0.6} 
             transparent 
             opacity={0.6}
             side={THREE.DoubleSide}
           />
        </mesh>
        
        {/* Metal Frame Structure */}
        {/* Longitudinal beams holding the glass */}
        <mesh position={[3, 0, 0]} rotation={[Math.PI/2, 0, 0]}>
           <boxGeometry args={[0.2, 0.1, 12.2]} />
           <meshStandardMaterial color="#111827" />
        </mesh>
        <mesh position={[-3, 0, 0]} rotation={[Math.PI/2, 0, 0]}>
           <boxGeometry args={[0.2, 0.1, 12.2]} />
           <meshStandardMaterial color="#111827" />
        </mesh>

        {/* Structural Arches */}
        {[-6, -3, 0, 3, 6].map((x, i) => (
            <mesh key={i} position={[x, -0.1, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[3, 0.08, 8, 30, Math.PI]} />
                <meshStandardMaterial color="#111827" metalness={0.5} />
            </mesh>
        ))}
      </group>

      {/* --- Waiting Area Details --- */}
      <group position={[0, 0.5, 0]}>
         {/* Benches */}
         {[-2.5, 2.5].map((x) => (
            <group key={x} position={[x, 0, 0.8]}>
              {/* Bench Seat */}
              <mesh position={[0, 0.3, 0]}>
                 <boxGeometry args={[1.8, 0.1, 0.6]} />
                 <meshStandardMaterial color="#78350f" />
              </mesh>
              {/* Backrest */}
              <mesh position={[0, 0.6, -0.25]}>
                 <boxGeometry args={[1.8, 0.4, 0.05]} />
                 <meshStandardMaterial color="#78350f" />
              </mesh>
              {/* Legs */}
              <mesh position={[-0.8, 0.15, 0]}>
                 <boxGeometry args={[0.1, 0.3, 0.5]} />
                 <meshStandardMaterial color="#111" />
              </mesh>
              <mesh position={[0.8, 0.15, 0]}>
                 <boxGeometry args={[0.1, 0.3, 0.5]} />
                 <meshStandardMaterial color="#111" />
              </mesh>
            </group>
         ))}

         {/* Digital Info Kiosk */}
         <group position={[0, 0, -0.5]} rotation={[0, 0, 0]}>
             {/* Stand */}
             <mesh position={[0, 1, 0]}>
                <boxGeometry args={[0.15, 2, 0.15]} />
                <meshStandardMaterial color="#374151" />
             </mesh>
             {/* Screen Housing */}
             <mesh position={[0, 1.6, 0]}>
                <boxGeometry args={[0.8, 0.5, 0.2]} />
                <meshStandardMaterial color="#111" />
             </mesh>
             {/* Glowing Screen */}
             <mesh position={[0, 1.6, 0.11]}>
                <planeGeometry args={[0.7, 0.4]} />
                <meshBasicMaterial color="#3b82f6" />
             </mesh>
             {/* Screen Text (Fake lines) */}
             <mesh position={[0, 1.6, 0.12]}>
                <planeGeometry args={[0.6, 0.05]} />
                <meshBasicMaterial color="#fff" opacity={0.5} transparent />
             </mesh>
             <mesh position={[0, 1.5, 0.12]}>
                <planeGeometry args={[0.6, 0.05]} />
                <meshBasicMaterial color="#fff" opacity={0.3} transparent />
             </mesh>
         </group>
      </group>

      {/* Station Name Label - Hanging Style */}
      <Html position={[0, 4, 0]} center distanceFactor={20} occlude>
        <div className="flex flex-col items-center transform -translate-y-full">
          <div className="h-8 w-0.5 bg-gray-700"></div>
          <div className="bg-gray-900 text-white px-4 py-1.5 rounded-md border-2 border-gray-700 shadow-lg flex flex-col items-center min-w-[120px]">
            <span className="text-[10px] text-blue-400 uppercase tracking-widest font-bold">Station</span>
            <span className="text-sm font-bold whitespace-nowrap">{data.name}</span>
          </div>
        </div>
      </Html>
    </group>
  );
};