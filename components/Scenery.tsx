import React, { useMemo } from 'react';
import * as THREE from 'three';

export const Scenery: React.FC = () => {
  // Generate random tree positions
  const trees = useMemo(() => {
    const items = [];
    for (let i = 0; i < 80; i++) {
      const angle = Math.random() * Math.PI * 2;
      // Keep away from center track area (approx 60 width)
      const radius = 65 + Math.random() * 100; 
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius;
      const scale = 0.8 + Math.random() * 0.8;
      items.push({ pos: [x, 0, z], scale: [scale, scale * 1.5, scale] });
    }
    return items;
  }, []);

  return (
    <group>
      {trees.map((tree: any, i) => (
        <group key={i} position={tree.pos as any} scale={tree.scale as any}>
          {/* Trunk */}
          <mesh position={[0, 1, 0]} castShadow>
            <cylinderGeometry args={[0.3, 0.5, 2, 5]} />
            <meshStandardMaterial color="#574128" />
          </mesh>
          {/* Foliage Cone 1 */}
          <mesh position={[0, 2.5, 0]} castShadow>
            <coneGeometry args={[1.5, 3, 7]} />
            <meshStandardMaterial color="#166534" roughness={0.8} />
          </mesh>
           {/* Foliage Cone 2 */}
           <mesh position={[0, 4, 0]} castShadow>
            <coneGeometry args={[1.0, 2.5, 7]} />
            <meshStandardMaterial color="#15803d" roughness={0.8} />
          </mesh>
        </group>
      ))}
    </group>
  );
};