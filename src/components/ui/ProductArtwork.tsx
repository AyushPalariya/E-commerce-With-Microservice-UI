import { useState } from 'react'
import { Sparkles } from 'lucide-react'
import { resolveSwatchHex } from '../../utils/colorSwatch'

interface ProductArtworkProps {
  src?: string
  name: string
  category: string
  colorName?: string
  className?: string
}

export function ProductArtwork({ src, name, category, colorName, className = '' }: ProductArtworkProps) {
  const [failed, setFailed] = useState(false)
  const hex = resolveSwatchHex(colorName)
  const validHttpOrData =
    src && (src.startsWith('http://') || src.startsWith('https://') || src.startsWith('data:'))

  if (validHttpOrData && !failed) {
    return (
      <img
        src={src}
        alt={name}
        onError={() => setFailed(true)}
        className={`h-full w-full object-cover transition-transform duration-500 group-hover:scale-105 ${className}`}
      />
    )
  }

  // Bright 3D Light-Studio Render Fallback
  return (
    <div
      className={`relative flex h-full w-full flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-[#eef4ff] via-[#ffffff] to-[#e9fbf6] ${className}`}
    >
      <div
        className="absolute inset-0 opacity-65"
        style={{
          background: `radial-gradient(circle at 28% 22%, ${hex}40, transparent 58%), radial-gradient(circle at 78% 82%, rgba(40,116,240,0.16), transparent 55%)`,
        }}
      />
      <div
        className="relative flex h-16 w-16 items-center justify-center rounded-2xl border border-white/80 shadow-xl transition-transform duration-500 group-hover:scale-110 group-hover:rotate-6"
        style={{
          background: `linear-gradient(135deg, ${hex}, ${hex}cc)`,
          boxShadow: `0 14px 28px -8px ${hex}77`,
        }}
      >
        <Sparkles className="h-7 w-7 text-white drop-shadow" />
      </div>
      <span className="relative mt-2.5 rounded-full border border-slate-200 bg-white/85 px-2.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-slate-600 shadow-xs">
        {category}
      </span>
    </div>
  )
}
