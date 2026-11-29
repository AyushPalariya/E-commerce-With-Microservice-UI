import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { resolveSwatchHex } from '../../utils/colorSwatch'

interface Product3DViewerProps {
  colorName: string
  category: string
  isSale?: boolean
}

export function Product3DViewer({ colorName, category, isSale }: Product3DViewerProps) {
  const mountRef = useRef<HTMLDivElement | null>(null)
  const primaryMatRef = useRef<THREE.MeshPhysicalMaterial | null>(null)
  const accentMatRef = useRef<THREE.MeshStandardMaterial | null>(null)

  useEffect(() => {
    const hex = resolveSwatchHex(colorName)
    if (primaryMatRef.current) {
      primaryMatRef.current.color.set(hex)
      primaryMatRef.current.emissive.set(hex).multiplyScalar(0.14)
    }
    if (accentMatRef.current) {
      accentMatRef.current.color.set(isSale ? '#ff5e7e' : '#f5c451')
    }
  }, [colorName, isSale])

  useEffect(() => {
    const container = mountRef.current
    if (!container) return

    const width = container.clientWidth || 440
    const height = container.clientHeight || 380

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100)
    camera.position.set(0, 1.35, 4.7)

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    renderer.setSize(width, height)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.25
    container.appendChild(renderer.domElement)

    const controls = new OrbitControls(camera, renderer.domElement)
    controls.enableDamping = true
    controls.dampingFactor = 0.06
    controls.enableZoom = true
    controls.minDistance = 2.8
    controls.maxDistance = 7.5
    controls.enablePan = false
    controls.autoRotate = true
    controls.autoRotateSpeed = 1.4

    // Studio Lighting
    scene.add(new THREE.AmbientLight(0xdce7ff, 0.6))
    const keyLight = new THREE.SpotLight(0xf5c451, 55, 20, Math.PI / 4, 0.5)
    keyLight.position.set(3.5, 4.5, 4)
    scene.add(keyLight)

    const rimLight = new THREE.PointLight(0x2ee6d6, 28, 16)
    rimLight.position.set(-3.5, 2.2, -2.5)
    scene.add(rimLight)

    const bottomFill = new THREE.PointLight(0xffffff, 10, 12)
    bottomFill.position.set(0, -2.5, 3)
    scene.add(bottomFill)

    // Pedestal Stage
    const pedestalGroup = new THREE.Group()
    pedestalGroup.position.y = -1.15
    scene.add(pedestalGroup)

    const discGeo = new THREE.CylinderGeometry(1.55, 1.72, 0.18, 64)
    const discMat = new THREE.MeshPhysicalMaterial({
      color: 0x0e121d,
      metalness: 0.85,
      roughness: 0.22,
      clearcoat: 1,
    })
    pedestalGroup.add(new THREE.Mesh(discGeo, discMat))

    const neonRingGeo = new THREE.TorusGeometry(1.62, 0.02, 16, 96)
    const neonRingMat = new THREE.MeshStandardMaterial({
      color: 0x2ee6d6,
      emissive: 0x2ee6d6,
      emissiveIntensity: 0.9,
    })
    const neonRing = new THREE.Mesh(neonRingGeo, neonRingMat)
    neonRing.rotation.x = Math.PI / 2
    neonRing.position.y = 0.1
    pedestalGroup.add(neonRing)

    // Category-Aware 3D Garment / Object Sculpture
    const hex = resolveSwatchHex(colorName)
    const primaryMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(hex),
      metalness: 0.45,
      roughness: 0.22,
      clearcoat: 0.9,
      clearcoatRoughness: 0.12,
      sheen: 0.85,
      sheenColor: new THREE.Color(0xffffff),
      emissive: new THREE.Color(hex).multiplyScalar(0.14),
    })
    primaryMatRef.current = primaryMat

    const accentMat = new THREE.MeshStandardMaterial({
      color: isSale ? 0xff5e7e : 0xf5c451,
      metalness: 0.9,
      roughness: 0.18,
    })
    accentMatRef.current = accentMat

    const sculpture = new THREE.Group()
    sculpture.position.y = 0.18
    scene.add(sculpture)

    const cat = category.toLowerCase()
    const geometriesToDispose: THREE.BufferGeometry[] = [discGeo, neonRingGeo]

    if (cat.includes('foot') || cat.includes('shoe') || cat.includes('sneak')) {
      // Sculpted aerodynamic footwear form
      const soleGeo = new THREE.CapsuleGeometry(0.45, 1.35, 16, 32)
      const sole = new THREE.Mesh(soleGeo, accentMat)
      sole.rotation.z = Math.PI / 2.2
      sole.scale.set(0.65, 1, 0.95)
      sole.position.y = -0.35
      sculpture.add(sole)

      const upperGeo = new THREE.SphereGeometry(0.68, 32, 24)
      const upper = new THREE.Mesh(upperGeo, primaryMat)
      upper.scale.set(1.45, 0.72, 0.78)
      upper.position.set(-0.08, -0.02, 0)
      sculpture.add(upper)

      const collarGeo = new THREE.TorusGeometry(0.42, 0.14, 16, 48)
      const collar = new THREE.Mesh(collarGeo, primaryMat)
      collar.rotation.x = Math.PI / 2.4
      collar.position.set(-0.35, 0.42, 0)
      sculpture.add(collar)

      geometriesToDispose.push(soleGeo, upperGeo, collarGeo)
    } else if (cat.includes('watch') || cat.includes('access') || cat.includes('jewel')) {
      // Faceted Chronometer / Luxury Ring Sculpture
      const bezelGeo = new THREE.TorusGeometry(0.82, 0.16, 24, 64)
      const bezel = new THREE.Mesh(bezelGeo, accentMat)
      sculpture.add(bezel)

      const dialGeo = new THREE.CylinderGeometry(0.75, 0.75, 0.18, 48)
      const dial = new THREE.Mesh(dialGeo, primaryMat)
      dial.rotation.x = Math.PI / 2
      sculpture.add(dial)

      const crownGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.24, 16)
      const crown = new THREE.Mesh(crownGeo, accentMat)
      crown.rotation.z = Math.PI / 2
      crown.position.x = 1.02
      sculpture.add(crown)

      geometriesToDispose.push(bezelGeo, dialGeo, crownGeo)
    } else {
      // Sculpted Tailored Apparel Monolith (Jacket / Hoodie / Atelier Silhouette)
      const torsoGeo = new THREE.CylinderGeometry(0.62, 0.78, 1.58, 36)
      const torso = new THREE.Mesh(torsoGeo, primaryMat)
      torso.scale.set(1.15, 1, 0.62)
      sculpture.add(torso)

      const shoulderGeo = new THREE.CapsuleGeometry(0.24, 1.38, 16, 28)
      const shoulders = new THREE.Mesh(shoulderGeo, primaryMat)
      shoulders.rotation.z = Math.PI / 2
      shoulders.position.y = 0.62
      shoulders.scale.set(1, 1, 0.72)
      sculpture.add(shoulders)

      const collarGeo = new THREE.TorusGeometry(0.32, 0.08, 16, 40)
      const collar = new THREE.Mesh(collarGeo, accentMat)
      collar.rotation.x = Math.PI / 2
      collar.position.y = 0.86
      sculpture.add(collar)

      const seamGeo = new THREE.BoxGeometry(0.06, 1.52, 0.98)
      const seam = new THREE.Mesh(seamGeo, accentMat)
      seam.position.y = -0.02
      sculpture.add(seam)

      geometriesToDispose.push(torsoGeo, shoulderGeo, collarGeo, seamGeo)
    }

    // Subtle Halo Ring
    const haloGeo = new THREE.TorusGeometry(1.42, 0.014, 12, 100)
    const halo = new THREE.Mesh(haloGeo, accentMat)
    halo.rotation.x = Math.PI * 0.35
    sculpture.add(halo)
    geometriesToDispose.push(haloGeo)

    const onResize = () => {
      if (!container) return
      const w = container.clientWidth || 440
      const h = container.clientHeight || 380
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      renderer.setSize(w, h)
    }
    window.addEventListener('resize', onResize)

    let raf = 0
    const clock = new THREE.Clock()
    const animate = () => {
      raf = requestAnimationFrame(animate)
      const t = clock.getElapsedTime()
      sculpture.position.y = 0.16 + Math.sin(t * 1.6) * 0.07
      halo.rotation.z = t * 0.35
      controls.update()
      renderer.render(scene, camera)
    }
    animate()

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', onResize)
      controls.dispose()
      geometriesToDispose.forEach((g) => g.dispose())
      discMat.dispose()
      neonRingMat.dispose()
      primaryMat.dispose()
      accentMat.dispose()
      renderer.dispose()
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement)
      }
    }
  }, [category])

  return <div ref={mountRef} className="h-full w-full cursor-grab active:cursor-grabbing" />
}
