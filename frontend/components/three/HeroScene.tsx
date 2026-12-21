'use client';

import { Canvas } from '@react-three/fiber';
import { OrbitControls, Float, MeshDistortMaterial } from '@react-three/drei';

// A simple animated 3D element for the hero section
export function HeroBackground() {
  return (
    <mesh rotation={[0, 0, 0]}>
      <sphereGeometry args={[50, 0, 0]} />
      <meshStandardMaterial 
        color="#0f172a" 
        transparent={true}
        opacity={0.3}
      />
    </mesh>
  );
}
