import { useState } from 'react'
import { Sparkles } from 'lucide-react'
import { resolveApiResourceUrl } from '../../services/apiClient'
import { resolveSwatchHex } from '../../utils/colorSwatch'

interface ProductArtworkProps {
  src?: string
  name: string
  category: string
  colorName?: string
  className?: string
  imageFit?: 'cover' | 'contain'
  fallbackStyle?: 'default' | 'transparent'
}

export function ProductArtwork({
  src,
  name,
  category,
  colorName,
  className = '',
  imageFit = 'cover',
  fallbackStyle = 'default',
}: ProductArtworkProps) {
  const [failedSrc, setFailedSrc] = useState('')
  const hex = resolveSwatchHex(colorName)
  const imageSrc = src ? resolveApiResourceUrl(src) : ''

  if (imageSrc && failedSrc !== imageSrc) {
    return (
      <img
        src={imageSrc}
        alt={name}
        onError={() => setFailedSrc(imageSrc)}
        className={`h-full w-full ${imageFit === 'contain' ? 'object-contain' : 'object-cover'} transition-transform duration-500 group-hover:scale-105 ${className}`}
      />
    )
  }

  // Bright 3D Light-Studio Render Fallback
  return (
    <div
      className={`relative flex h-full w-full flex-col items-center justify-center overflow-hidden ${
        fallbackStyle === 'transparent'
          ? 'bg-transparent'
          : 'bg-gradient-to-br from-[#eef4ff] via-[#ffffff] to-[#e9fbf6]'
      } ${className}`}
    >
      <div
        className="absolute inset-0 opacity-65"
        style={{
          background: `radial-gradient(circle at 28% 22%, ${hex}40, transparent 58%), radial-gradient(circle at 78% 82%, rgba(40,116,240,0.16), transparent 55%)`,
        }}
      />
      <div
        className={`relative flex h-16 w-16 items-center justify-center rounded-2xl border transition-transform duration-500 group-hover:scale-110 group-hover:rotate-6 ${
          fallbackStyle === 'transparent'
            ? 'border-slate-300/60 shadow-md'
            : 'border-white/80 shadow-xl'
        }`}
        style={{
          background: `linear-gradient(135deg, ${hex}, ${hex}cc)`,
          boxShadow: `0 14px 28px -8px ${hex}77`,
        }}
      >
        <Sparkles className="h-7 w-7 text-white drop-shadow" />
      </div>
      <span
        className={`relative mt-2.5 rounded-full border px-2.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-slate-600 ${
          fallbackStyle === 'transparent'
            ? 'border-slate-300/60 bg-transparent'
            : 'border-slate-200 bg-white/85 shadow-xs'
        }`}
      >
        {category}
      </span>
    </div>
  )
}
