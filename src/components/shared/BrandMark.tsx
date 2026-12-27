import logo from '../../assets/englishcore-wordmark.png'

export default function BrandMark({
  className = '',
  compact = false,
  fluid = false,
}: {
  className?: string
  compact?: boolean
  fluid?: boolean
}) {
  const sizeClass = fluid ? 'h-full' : compact ? 'h-7' : 'h-8 sm:h-9'

  return (
    <img
      src={logo}
      alt="Englishcore"
      className={`${sizeClass} w-auto max-w-none object-contain object-left ${className}`}
    />
  )
}
