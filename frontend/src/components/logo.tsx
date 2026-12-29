import { Flame } from "lucide-react"

interface LogoProps extends React.SVGProps<SVGSVGElement> {
  size?: number
}

export function Logo({ size = 24, className, ...props }: LogoProps) {
  return (
    <Flame
      width={size}
      height={size}
      className={className}
      aria-hidden
      {...props}
    />
  )
}
