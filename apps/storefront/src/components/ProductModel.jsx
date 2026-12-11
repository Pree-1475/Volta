import { useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Environment, Float, OrbitControls } from '@react-three/drei'
import * as THREE from 'three'

// A metal material whose colour eases toward the selected finish
function Metal({ color }) {
  const ref = useRef()
  const target = useMemo(() => new THREE.Color(), [])
  target.set(color)
  useFrame(() => ref.current && ref.current.color.lerp(target, 0.14))
  return <meshStandardMaterial ref={ref} color={color} metalness={1} roughness={0.2} envMapIntensity={1.75} />
}
const Gem = ({ s = 1 }) => (
  <mesh scale={s}>
    <octahedronGeometry args={[0.2, 0]} />
    <meshStandardMaterial color="#FFFAF0" metalness={0.9} roughness={0.05} flatShading envMapIntensity={2.5} emissive="#F5EFE3" emissiveIntensity={0.4} />
  </mesh>
)

function Ring({ color }) {
  return (
    <group rotation={[0.35, 0, 0]}>
      <mesh><torusGeometry args={[1, 0.16, 64, 160]} /><Metal color={color} /></mesh>
      <mesh position={[0, 1.13, 0]}><cylinderGeometry args={[0.13, 0.17, 0.12, 24]} /><Metal color={color} /></mesh>
      <group position={[0, 1.3, 0]}><Gem /></group>
    </group>
  )
}

function Bangle({ color }) {
  return (
    <group rotation={[1.05, 0.35, 0]}>
      <mesh><torusGeometry args={[1.25, 0.2, 48, 160]} /><Metal color={color} /></mesh>
      {Array.from({ length: 14 }).map((_, i) => {
        const a = (i / 14) * Math.PI * 2
        return <group key={i} position={[Math.cos(a) * 1.42, Math.sin(a) * 1.42, 0]} rotation={[0, 0, a]}><Gem s={0.32} /></group>
      })}
    </group>
  )
}

function Necklace({ color }) {
  const N = 46
  const links = Array.from({ length: N }, (_, i) => {
    const t = (i / (N - 1)) * 2 - 1
    return { x: t * 1.3, y: 0.95 * t * t - 0.15, a: Math.atan2(1.9 * t, 1.3), odd: i % 2 }
  })
  return (
    <group position={[0, 0.1, 0]}>
      {links.map((l, i) => (
        <group key={i} position={[l.x, l.y, 0]} rotation={[0, 0, l.a]}>
          <mesh rotation={[l.odd ? Math.PI / 2 : 0, 0, 0]} scale={[1.6, 1, 1]}>
            <torusGeometry args={[0.06, 0.02, 8, 20]} /><Metal color={color} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, -0.27, 0]}><torusGeometry args={[0.07, 0.025, 8, 20]} /><Metal color={color} /></mesh>
      <mesh position={[0, -0.55, 0]} rotation={[0, 0, 0]}><octahedronGeometry args={[0.2, 0]} /><Metal color={color} /></mesh>
      <group position={[0, -0.55, 0.1]}><Gem s={0.8} /></group>
    </group>
  )
}

function TouchFix() {
  // OrbitControls claims every touch; let vertical swipes keep scrolling the page
  const gl = useThree((s) => s.gl)
  useEffect(() => { gl.domElement.style.touchAction = 'pan-y' }, [gl])
  return null
}

export default function ProductModel({ category, color, active = true, reduced = false }) {
  const Model = category === 'bracelets' ? Bangle : category === 'necklaces' ? Necklace : Ring
  return (
    <Canvas
      frameloop={active ? 'always' : 'never'}
      dpr={[1, 1.5]}
      camera={{ position: [0, 0, category === 'necklaces' ? 5.4 : category === 'bracelets' ? 6.9 : 5.2], fov: 38 }}
      gl={{ antialias: true, alpha: true }}
    >
      <ambientLight intensity={0.35} />
      <Environment files="/hdri/studio_small_03_1k.hdr" /> {/* self-hosted: the default preset loads from a third-party CDN, which the site policy blocks */}
      <Float speed={1.4} rotationIntensity={reduced ? 0 : 0.18} floatIntensity={reduced ? 0 : 0.5}>
        <Model color={color} />
      </Float>
      <OrbitControls makeDefault enablePan={false} enableZoom={false} autoRotate={!reduced} autoRotateSpeed={1.6} rotateSpeed={0.9} />
      <TouchFix />
    </Canvas>
  )
}
