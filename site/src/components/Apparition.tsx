import { useEffect, useRef, useState, type ReactNode } from 'react'

// Fait apparaître doucement son contenu quand il entre à l'écran.
// L'animation elle-même est dans index.css (classes .apparition et .est-visible),
// et elle est coupée si prefers-reduced-motion est actif.
function Apparition({ children, delai = 0, className = '' }: { children: ReactNode; delai?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null)

  // Si le navigateur ne connaît pas IntersectionObserver, on affiche tout de suite
  const [visible, setVisible] = useState(() => typeof IntersectionObserver === 'undefined')

  useEffect(() => {
    const element = ref.current
    if (!element || visible) return

    // L'observateur nous prévient quand l'élément devient visible à l'écran
    const observateur = new IntersectionObserver(
      (entrees) => {
        if (entrees[0].isIntersecting) {
          setVisible(true)
          observateur.disconnect() // une seule fois suffit
        }
      },
      { rootMargin: '0px 0px -10% 0px' },
    )
    observateur.observe(element)

    // Nettoyage quand le composant disparaît
    return () => observateur.disconnect()
  }, [visible])

  return (
    <div
      ref={ref}
      className={`apparition ${visible ? 'est-visible' : ''} ${className}`}
      style={{ transitionDelay: `${delai}ms` }}
    >
      {children}
    </div>
  )
}

export default Apparition
