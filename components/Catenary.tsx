import React, { useMemo } from 'react';
import * as THREE from 'three';
import { TrackData } from '../types';

interface CatenaryProps {
  track: TrackData;
}

export const Catenary: React.FC<CatenaryProps> = ({ track }) => {
  const curve = useMemo(() => {
    return new THREE.CatmullRomCurve3(track.points, track.isClosed, 'catmullrom', 0.1);
  }, [track.points, track.isClosed]);

  const { poleMatrices, wirePoints } = useMemo(() => {
    const POLE_SPACING = 20; // meters
    const length = curve.getLength();
    const count = Math.floor(length / POLE_SPACING);
    const points = curve.getSpacedPoints(count);
    
    const matrices: THREE.Matrix4[] = [];
    const wires: THREE.Vector3[] = [];

    const dummy = new THREE.Object3D();
    const up = new THREE.Vector3(0, 1, 0);

    for (let i = 0; i < points.length; i++) {
      const point = points[i];
      const nextPoint = points[(i + 1) % points.length];
      
      // Tangent for rotation
      const tangent = curve.getTangentAt(i / count);
      const normal = new THREE.Vector3().crossVectors(tangent, up).normalize();

      // 1. Place Pole (Offset to side)
      const polePos = point.clone().add(normal.clone().multiplyScalar(3.5));
      // Align height (fix for floating poles on slopes)
      polePos.y -= 0.5; 
      
      dummy.position.copy(polePos);
      dummy.lookAt(polePos.clone().add(tangent));
      dummy.updateMatrix();
      matrices.push(dummy.matrix.clone());

      // 2. Wire Attach Points
      // The wire sits above the track center
      const wireHeight = 3.5;
      const currentWirePos = point.clone().setY(point.y + wireHeight);
      const nextWirePos = nextPoint.clone().setY(nextPoint.y + wireHeight);
      
      wires.push(currentWirePos);
      wires.push(nextWirePos);
    }

    return { poleMatrices: matrices, wirePoints: wires };
  }, [curve]);

  // Wire Geometry
  const wireGeometry = useMemo(() => {
    return new THREE.BufferGeometry().setFromPoints(wirePoints);
  }, [wirePoints]);

  return (
    <group>
      {/* Poles (Instanced for performance) */}
      <instancedMesh args={[undefined as any, undefined as any, poleMatrices.length]}>
        <cylinderGeometry args={[0.15, 0.2, 5.5]} />
        <meshStandardMaterial color="#6b7280" metalness={0.6} roughness={0.3} />
        {poleMatrices.map((mat, i) => (
           <primitive key={i} object={new THREE.Object3D()} matrix={mat} attach={(parent: any) => {
              parent.setMatrixAt(i, mat);
           }} />
        ))}
      </instancedMesh>

      {/* Cantilever Arms (Simplified visual attached to poles) */}
      <instancedMesh args={[undefined as any, undefined as any, poleMatrices.length]}>
        <boxGeometry args={[3.5, 0.1, 0.1]} />
        <meshStandardMaterial color="#9ca3af" />
        {poleMatrices.map((mat, i) => {
           const m = mat.clone();
           // Shift matrix to arm position relative to pole
           const offset = new THREE.Matrix4().makeTranslation(-1.75, 2.2, 0);
           m.multiply(offset);
           return <primitive key={i} object={new THREE.Object3D()} matrix={m} attach={(parent: any) => {
              parent.setMatrixAt(i, m);
           }} />;
        })}
      </instancedMesh>

      {/* Contact Wire */}
      <lineSegments geometry={wireGeometry}>
        <lineBasicMaterial color="#1f2937" linewidth={1} opacity={0.7} transparent />
      </lineSegments>
    </group>
  );
};