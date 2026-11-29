import { useEffect, useRef } from 'react'
import * as THREE from 'three'

interface Hero3DCanvasProps {
  accentColor?: string
}

export function Hero3DCanvas({ accentColor = '#2874f0' }: Hero3DCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const ringMatRef = useRef<THREE.MeshStandardMaterial | null>(null)

  useEffect(() => {
    if (ringMatRef.current) {
      ringMatRef.current.color.set(accentColor)
      ringMatRef.current.emissive.set(accentColor).multiplyScalar(0.35)
    }
  }, [accentColor])

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const width = container.clientWidth || 460
    const height = container.clientHeight || 340

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100)
    camera.position.set(0, 0.2, 5.6)

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    })
    renderer.setSize(width, height)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.25
    container.appendChild(renderer.domElement)

    const ambient = new THREE.AmbientLight(0xffffff, 1.35)
    scene.add(ambient)

    const keyLight = new THREE.PointLight(0xffcf5c, 28, 18)
    keyLight.position.set(3.2, 2.8, 3.8)
    scene.add(keyLight)

    const fillLight = new THREE.PointLight(0x38bdf8, 24, 18)
    fillLight.position.set(-3.4, -1.8, 3.2)
    scene.add(fillLight)

    const mainGroup = new THREE.Group()
    scene.add(mainGroup)

    // Bright Iridescent Pearl-Glass Torus Knot
    const knotGeo = new THREE.TorusKnotGeometry(1.12, 0.33, 200, 32, 2, 3)
    const knotMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      metalness: 0.25,
      roughness: 0.12,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      iridescence: 1.0,
      iridescenceIOR: 1.38,
      emissive: 0x1e3a8a,
      emissiveIntensity: 0.15,
    })
    const knotMesh = new THREE.Mesh(knotGeo, knotMat)
    mainGroup.add(knotMesh)

    const ringGeo = new THREE.TorusGeometry(1.92, 0.03, 16, 120)
    const ringMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(accentColor),
      metalness: 0.85,
      roughness: 0.15,
      emissive: new THREE.Color(accentColor).multiplyScalar(0.35),
    })
    ringMatRef.current = ringMat
    const ring = new THREE.Mesh(ringGeo, ringMat)
    ring.rotation.x = Math.PI * 0.36
    ring.rotation.y = Math.PI * 0.16
    mainGroup.add(ring)

    const satGeo = new THREE.OctahedronGeometry(0.15, 0)
    const satColors = [0xffb800, 0x00b894, 0xff4d6d, 0x2874f0, 0x6c5ce7]
    const satellites: THREE.Mesh[] = satColors.map((hex, i) => {
      const mat = new THREE.MeshPhysicalMaterial({
        color: hex,
        metalness: 0.5,
        roughness: 0.15,
        clearcoat: 1,
      })
      const sat = new THREE.Mesh(satGeo, mat)
      sat.userData = { angle: (i / satColors.length) * Math.PI * 2, radius: 2.05 }
      mainGroup.add(sat)
      return sat
    })

    let targetX = 0
    let targetY = 0
    let currentX = 0
    let currentY = 0

    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect()
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1
      const ny = -(((e.clientY - rect.top) / rect.height) * 2 - 1)
      targetX = Math.max(-1, Math.min(1, nx))
      targetY = Math.max(-1, Math.min(1, ny))
    }
    window.addEventListener('pointermove', onPointerMove, { passive: true })

    const onResize = () => {
      if (!container) return
      const w = container.clientWidth || 460
      const h = container.clientHeight || 340
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      renderer.setSize(w, h)
    }
    window.addEventListener('resize', onResize)

    let rafId = 0
    const clock = new THREE.Clock()
    const animate = () => {
      rafId = requestAnimationFrame(animate)
      const t = clock.getElapsedTime()
      currentX += (targetX - currentX) * 0.06
      currentY += (targetY - currentY) * 0.06

      knotMesh.rotation.y = t * 0.35 + currentX * 0.5
      knotMesh.rotation.x = Math.sin(t * 0.4) * 0.2 - currentY * 0.3
      ring.rotation.z = t * 0.25
      mainGroup.position.y = Math.sin(t * 1.4) * 0.1

      satellites.forEach((sat, idx) => {
        const { angle, radius } = sat.userData as { angle: number; radius: number }
        const a = angle + t * (0.45 + idx * 0.05)
        sat.position.set(Math.cos(a) * radius, Math.sin(a * 1.5) * 0.48, Math.sin(a) * radius * 0.55)
        sat.rotation.x = t * 1.3
        sat.rotation.y = t * 1.1
      })

      renderer.render(scene, camera)
    }
    animate()

    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('resize', onResize)
      knotGeo.dispose()
      knotMat.dispose()
      ringGeo.dispose()
      ringMat.dispose()
      satGeo.dispose()
      renderer.dispose()
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement)
      }
    }
  }, [])

  return <div ref={containerRef} className="h-full w-full" />
}
