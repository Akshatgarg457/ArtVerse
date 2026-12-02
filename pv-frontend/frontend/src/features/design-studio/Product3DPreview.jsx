import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import * as THREE from 'three'

// PROCEDURAL T-shirt geometry (an extruded garment silhouette), not a loaded GLB.
// Artwork is applied as decal surfaces attached to the front (+z) and back (-z) faces.
const DEPTH = 0.22
const BEVEL = 0.03
const FACE_Z = DEPTH / 2 + BEVEL + 0.002
const DECAL = { w: 1.04, h: 1.3, y: -0.1 } // matches the 240x300 print area ratio (0.8)

function buildShirtShape() {
  const s = new THREE.Shape()
  s.moveTo(-0.3, 1.05)
  s.quadraticCurveTo(0, 0.78, 0.3, 1.05)
  s.lineTo(0.85, 0.92)
  s.lineTo(1.4, 0.42)
  s.lineTo(1.18, 0.1)
  s.lineTo(0.82, 0.3)
  s.lineTo(0.82, -1.2)
  s.lineTo(-0.82, -1.2)
  s.lineTo(-0.82, 0.3)
  s.lineTo(-1.18, 0.1)
  s.lineTo(-1.4, 0.42)
  s.lineTo(-0.85, 0.92)
  s.closePath()
  return s
}

function useTexture(url) {
  const [tex, setTex] = useState(null)
  useEffect(() => {
    if (!url) { setTex(null); return undefined }
    let cancelled = false
    let created = null
    new THREE.TextureLoader().load(url, (t) => {
      if (cancelled) { t.dispose(); return }
      t.colorSpace = THREE.SRGBColorSpace
      t.anisotropy = 8
      created = t
      setTex(t)
    })
    return () => { cancelled = true; created?.dispose() }
  }, [url])
  return tex
}

function Shirt({ color, frontUrl, backUrl }) {
  const geometry = useMemo(() => {
    const g = new THREE.ExtrudeGeometry(buildShirtShape(), {
      depth: DEPTH, bevelEnabled: true, bevelThickness: BEVEL, bevelSize: BEVEL, bevelSegments: 3, curveSegments: 16,
    })
    g.center()
    return g
  }, [])
  useEffect(() => () => geometry.dispose(), [geometry])

  const frontTex = useTexture(frontUrl)
  const backTex = useTexture(backUrl)

  return (
    <group>
      <mesh geometry={geometry}>
        <meshStandardMaterial color={color} roughness={0.9} metalness={0} />
      </mesh>
      {frontTex && (
        <mesh position={[0, DECAL.y, FACE_Z]}>
          <planeGeometry args={[DECAL.w, DECAL.h]} />
          <meshStandardMaterial map={frontTex} transparent roughness={1} depthWrite={false} polygonOffset polygonOffsetFactor={-2} />
        </mesh>
      )}
      {backTex && (
        <mesh position={[0, DECAL.y, -FACE_Z]} rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[DECAL.w, DECAL.h]} />
          <meshStandardMaterial map={backTex} transparent roughness={1} depthWrite={false} polygonOffset polygonOffsetFactor={-2} />
        </mesh>
      )}
    </group>
  )
}

function Rig({ commandsRef }) {
  const { camera } = useThree()
  const controls = useRef(null)
  const [auto, setAuto] = useState(true) // spins gently until the person grabs the model
  useEffect(() => {
    const go = (z) => { camera.position.set(0, 0, z); camera.lookAt(0, 0, 0); controls.current?.update() }
    commandsRef.current = {
      front: () => go(4.6),
      back: () => go(-4.6),
      reset: () => go(4.6),
      zoom: (f) => { camera.position.multiplyScalar(f); controls.current?.update() },
    }
    return () => { commandsRef.current = null }
  }, [camera, commandsRef])
  return <OrbitControls ref={controls} enablePan={false} minDistance={2.5} maxDistance={8} autoRotate={auto} autoRotateSpeed={2.4} onStart={() => setAuto(false)} />
}

export default function Product3DPreview({ color = '#ffffff', frontUrl, backUrl, commandsRef }) {
  return (
    <Canvas camera={{ position: [0, 0, 4.6], fov: 40 }} dpr={[1, 2]} gl={{ antialias: true, preserveDrawingBuffer: false }}>
      <hemisphereLight args={['#ffffff', '#8a8a8a', 0.9]} />
      <directionalLight position={[3, 4, 5]} intensity={1.1} />
      <directionalLight position={[-3, 2, -5]} intensity={0.8} />
      <Shirt color={color} frontUrl={frontUrl} backUrl={backUrl} />
      <Rig commandsRef={commandsRef} />
    </Canvas>
  )
}
