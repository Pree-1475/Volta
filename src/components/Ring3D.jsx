import { useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { Environment, Float, Sparkles } from '@react-three/drei'
import * as THREE from 'three'

function Ring({ scaleRef }) {
  const group = useRef()
  useFrame((state, dt) => {
    const g = group.current
    if (!g) return
    g.rotation.y += dt * 0.35
    // follow the mouse slightly
    const { x, y } = state.pointer
    g.position.x = THREE.MathUtils.lerp(g.position.x, x * 0.35, 0.05)
    g.position.y = THREE.MathUtils.lerp(g.position.y, y * 0.25, 0.05)
    g.rotation.x = THREE.MathUtils.lerp(g.rotation.x, 0.5 - y * 0.25, 0.05)
    const s = scaleRef.current
    g.scale.setScalar(THREE.MathUtils.lerp(g.scale.x, s, 0.12))
  })

  return (
    <group ref={group}>
      <mesh>
        <torusGeometry args={[1, 0.16, 64, 160]} />
        <meshStandardMaterial color="#D9B26F" metalness={1} roughness={0.18} />
      </mesh>
      {/* setting + gem */}
      <mesh position={[0, 1.13, 0]}>
        <cylinderGeometry args={[0.13, 0.17, 0.12, 24]} />
        <meshStandardMaterial color="#D9B26F" metalness={1} roughness={0.2} />
      </mesh>
      <mesh position={[0, 1.3, 0]}>
        <octahedronGeometry args={[0.2, 0]} />
        <meshStandardMaterial color="#FFFAF0" metalness={0.9} roughness={0.05} flatShading envMapIntensity={2.5} emissive="#F5EFE3" emissiveIntensity={0.45} />
      </mesh>
    </group>
  )
}

export default function Ring3D({ scaleRef, active = true }) {
  return (
    <Canvas frameloop={active ? 'always' : 'never'} dpr={[1, 1.5]} camera={{ position: [0, 0, 6.2], fov: 40 }} gl={{ antialias: true, alpha: true }}>
      <ambientLight intensity={0.4} />
      <Environment preset="studio" />
      <Float speed={1.6} rotationIntensity={0.4} floatIntensity={0.8}>
        <Ring scaleRef={scaleRef} />
      </Float>
      <Sparkles count={30} scale={[6, 4, 2]} size={2.5} speed={0.3} color="#B8925A" />
      <Sparkles count={26} scale={[6, 4, 2]} size={2.2} speed={0.25} color="#E6D8C3" />
    </Canvas>
  )
}
