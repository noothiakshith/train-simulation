import React, { useMemo, useLayoutEffect, useRef } from 'react';
import * as THREE from 'three';
import { TrackData } from '../types';

interface TrackProps {
  track: TrackData;
}

// Helper: Generate a procedural noisy texture for ballast/concrete
const createNoiseTexture = (
  width: number, 
  height: number, 
  colorBase: string, 
  colorNoise: string, 
  density: number = 2000
): THREE.CanvasTexture => {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  
  if (ctx) {
    // Background
    ctx.fillStyle = colorBase;
    ctx.fillRect(0, 0, width, height);
    
    // Noise
    for (let i = 0; i < density; i++) {
      ctx.fillStyle = colorNoise;
      ctx.globalAlpha = 0.1 + Math.random() * 0.3;
      const x = Math.random() * width;
      const y = Math.random() * height;
      const size = Math.random() * 2 + 1;
      ctx.fillRect(x, y, size, size);
    }
  }
  
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  // High anisotropy prevents blurry textures at oblique angles
  texture.anisotropy = 16;
  return texture;
};

export const Track: React.FC<TrackProps> = ({ track }) => {
  const curve = useMemo(() => {
    // Lower tension for CatmullRom when using explicit straight segments
    return new THREE.CatmullRomCurve3(track.points, track.isClosed, 'catmullrom', 0.1);
  }, [track.points, track.isClosed]);

  // --- Textures ---
  const ballastTexture = useMemo(() => {
    const tex = createNoiseTexture(512, 512, '#2a2a2a', '#555555', 15000);
    tex.repeat.set(1, 20); // Repeat along the track
    return tex;
  }, []);

  const sleeperTexture = useMemo(() => {
    const tex = createNoiseTexture(128, 64, '#78716c', '#292524', 1000); // Concrete/dirty look
    return tex;
  }, []);

  // 1. Realistic Ballast (Gravel Bed)
  const ballastGeometry = useMemo(() => {
    const shape = new THREE.Shape();
    const topWidth = 2.2;
    const bottomWidth = 3.8;
    const height = 0.45;
    
    shape.moveTo(-topWidth / 2, height);
    shape.lineTo(topWidth / 2, height);
    shape.lineTo(bottomWidth / 2, 0);
    shape.lineTo(-bottomWidth / 2, 0);
    shape.lineTo(-topWidth / 2, height);

    const settings = {
      steps: 120, // Reduced from 300 for optimization
      bevelEnabled: false,
      extrudePath: curve,
    };
    // UV generation for extrusion is tricky, but Three.js does basic linear UVs
    return new THREE.ExtrudeGeometry(shape, settings);
  }, [curve]);

  // 2. High-Fidelity Rails
  const railGeometry = useMemo(() => {
    const shape = new THREE.Shape();
    const gauge = 1.435;
    const railHeadWidth = 0.12;
    const railBaseWidth = 0.18;
    const railHeight = 0.22;
    
    const drawRail = (xOffset: number) => {
      shape.moveTo(xOffset - railBaseWidth/2, 0);
      shape.lineTo(xOffset + railBaseWidth/2, 0);
      shape.lineTo(xOffset + railBaseWidth/4, railHeight * 0.6); // Web
      shape.lineTo(xOffset + railHeadWidth/2, railHeight); // Head
      shape.lineTo(xOffset - railHeadWidth/2, railHeight);
      shape.lineTo(xOffset - railBaseWidth/4, railHeight * 0.6);
      shape.lineTo(xOffset - railBaseWidth/2, 0);
    };

    drawRail(-gauge / 2); 
    drawRail(gauge / 2);

    const settings = {
      steps: 120, // Reduced from 300 for optimization
      bevelEnabled: false,
      extrudePath: curve,
    };
    return new THREE.ExtrudeGeometry(shape, settings);
  }, [curve]);

  // 3. Instanced Sleepers
  const sleeperMeshRef = useRef<THREE.InstancedMesh>(null);

  useLayoutEffect(() => {
    if (!sleeperMeshRef.current) return;
    
    const spacing = 0.7; // 70cm spacing
    const length = curve.getLength();
    const count = Math.floor(length / spacing); 
    
    const dummy = new THREE.Object3D();
    const points = curve.getSpacedPoints(count);

    for (let i = 0; i < points.length; i++) {
      const point = points[i];
      const t = i / count;
      const tangent = curve.getTangentAt(t);
      
      dummy.position.copy(point).add(new THREE.Vector3(0, 0.3, 0)); // Sit on ballast
      dummy.lookAt(point.clone().add(tangent));
      
      dummy.updateMatrix();
      sleeperMeshRef.current.setMatrixAt(i, dummy.matrix);
    }
    sleeperMeshRef.current.instanceMatrix.needsUpdate = true;
  }, [curve]);

  return (
    <group>
      {/* Ballast */}
      <mesh geometry={ballastGeometry} position={[0, -0.1, 0]} receiveShadow>
        <meshStandardMaterial 
          map={ballastTexture}
          roughness={1} 
          color="#444" // Multiplier for texture
        />
      </mesh>

      {/* Rails */}
      <mesh geometry={railGeometry} position={[0, 0.3, 0]} castShadow>
        {/* Reduced metalness and increased roughness to prevent white glare "smudge" */}
        <meshStandardMaterial 
          color="#cccccc" 
          roughness={0.4} 
          metalness={0.6} 
        />
      </mesh>

      {/* Sleepers */}
      <instancedMesh 
        ref={sleeperMeshRef} 
        args={[undefined as any, undefined as any, 2000]} 
        frustumCulled={false}
        castShadow
        receiveShadow
      >
        {/* Concrete Sleeper Geometry with beveled edges */}
        <boxGeometry args={[2.6, 0.18, 0.35]} />
        <meshStandardMaterial 
          map={sleeperTexture}
          roughness={0.8}
        />
      </instancedMesh>
    </group>
  );
};