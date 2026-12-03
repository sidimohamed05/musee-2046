import { Component, type ReactNode } from 'react'
import { Canvas } from '@react-three/fiber'

interface ErrorBoundaryProps {
  fallback: ReactNode
  children: ReactNode
}

interface ErrorBoundaryState {
  hasError: boolean
}

class WebGLErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true }
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback
    }
    return this.props.children
  }
}

interface WebGLSafeCanvasProps {
  children: ReactNode
  fallback: ReactNode
  className?: string
  cameraPosition?: [number, number, number]
  fov?: number
}

/**
 * Wraps React Three Fiber's Canvas with an error boundary and sensible
 * performance defaults (capped DPR, power-friendly antialiasing).
 */
export function WebGLSafeCanvas({
  children,
  fallback,
  className = 'h-full w-full',
  cameraPosition = [0, 0, 7],
  fov = 52,
}: WebGLSafeCanvasProps) {
  return (
    <WebGLErrorBoundary fallback={fallback}>
      <div className={className} aria-hidden="true">
        <Canvas
          dpr={[1, 1.75]}
          camera={{ position: cameraPosition, fov, near: 0.1, far: 120 }}
          gl={{ antialias: true, powerPreference: 'high-performance', alpha: true }}
        >
          {children}
        </Canvas>
      </div>
    </WebGLErrorBoundary>
  )
}
