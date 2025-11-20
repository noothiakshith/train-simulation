import React, { useMemo } from 'react';
import * as THREE from 'three';
import { JunctionData } from '../types';

interface SwitchPointProps {
  junction: JunctionData;
  isActive: boolean;
}

export const SwitchPoint: React.FC<SwitchPointProps> = ({ junction, isActive }) => {
  
  // Create a small curved rail segment that connects the junction position 
  // to the diverging offset
  const railGeometry = useMemo(() => {
    const start = new THREE.Vector3(0, 0.1, 0);
    const end = junction.divergingOffset;
    const mid = new THREE.Vector3().addVectors(start, end).multiplyScalar(0.5);
    // Add slight curve
    mid.y += 0.0; 
    mid.x += end.x * 0.2;

    const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
    
    // Extrude Rail Shape
    const shape = new THREE.Shape();
    const w = 0.15;
    shape.moveTo(-w/2, 0);
    shape.lineTo(w/2, 0);
    shape.lineTo(w/2, 0.2);
    shape.lineTo(-w/2, 0.2);
    
    return new THREE.ExtrudeGeometry(shape, {
      steps: 10,
      bevelEnabled: false,
      extrudePath: curve
    });
  }, [junction.divergingOffset]);

  return (
    <group position={junction.position} rotation={[0, junction.rotation, 0]}>
       {/* Bedding for the switch */}
       <mesh position={[junction.divergingOffset.x/2, 0, junction.divergingOffset.z/2]} rotation={[0, Math.atan2(junction.divergingOffset.x, junction.divergingOffset.z), 0]}>
          <boxGeometry args={[3, 0.15, 8]} />
          <meshStandardMaterial color="#44403c" />
       </mesh>

       {/* The Moving Blades (Visual representation) */}
       <group visible={isActive}>
          <mesh geometry={railGeometry}>
             <meshStandardMaterial color="#a1a1aa" metalness={0.8} roughness={0.2} />
          </mesh>
          {/* Parallel rail */}
          <mesh geometry={railGeometry} position={[0.4, 0, 0]}>
             <meshStandardMaterial color="#a1a1aa" metalness={0.8} roughness={0.2} />
          </mesh>
       </group>

       {/* Motor Box */}
       <mesh position={[1.5, 0.2, 0]}>
          <boxGeometry args={[0.8, 0.4, 0.5]} />
          <meshStandardMaterial color="#fbbf24" />
       </mesh>
    </group>
  );
};