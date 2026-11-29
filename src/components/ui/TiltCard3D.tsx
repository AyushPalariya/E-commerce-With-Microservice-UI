import { useRef, useState, type ReactNode } from 'react'

interface TiltCard3DProps {
  children: ReactNode
  className?: string
  intensity?: number
}

export function TiltCard3D({ children, className = '', intensity = 8 }: TiltCard3DProps) {
  const cardRef = useRef<HTMLDivElement | null>(null)
  const [transform, setTransform] = useState('rotateX(0deg) rotateY(0deg) scale3d(1,1,1)')
  const [glare, setGlare] = useState({ x: 50, y: 50, opacity: 0 })

  const handleMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = cardRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const px = (e.clientX - rect.left) / rect.width
    const py = (e.clientY - rect.top) / rect.height
    const rotateY = (px - 0.5) * intensity * 2
    const rotateX = -(py - 0.5) * intensity * 2
    setTransform(
      `rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) scale3d(1.018,1.018,1.018)`
    )
    setGlare({ x: px * 100, y: py * 100, opacity: 0.28 })
  }

  const handleLeave = () => {
    setTransform('rotateX(0deg) rotateY(0deg) scale3d(1,1,1)')
    setGlare((g) => ({ ...g, opacity: 0 }))
  }

  return (
    <div className={`perspective-1200 ${className}`}>
      <div
        ref={cardRef}
        onPointerMove={handleMove}
        onPointerLeave={handleLeave}
        style={{ transform }}
        className="preserve-3d relative h-full transition-transform duration-200 ease-out will-change-transform"
      >
        <div
          className="pointer-events-none absolute inset-0 z-20 rounded-[inherit] transition-opacity duration-300"
          style={{
            opacity: glare.opacity,
            background: `radial-gradient(circle at ${glare.x}% ${glare.y}%, rgba(255,255,255,0.75), rgba(40,116,240,0.12) 45%, transparent 72%)`,
          }}
        />
        {children}
      </div>
    </div>
  )
}
