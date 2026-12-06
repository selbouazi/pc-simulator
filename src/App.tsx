import { AnimationView } from './components/AnimationView'
import { Header } from './components/layout/Header'
import { defaultAnimation } from './data/animations'
import { useTheme } from './hooks/useTheme'

export default function App() {
  const { theme, toggle } = useTheme()

  return (
    <>
      <a className="skip-link" href="#contenido">
        Saltar al contenido
      </a>
      <Header theme={theme} onToggleTheme={toggle} />
      <AnimationView animation={defaultAnimation} />
      <footer className="site-footer">
        <p>Proyecto educativo. Los diagramas están simplificados para que se entienda la idea general.</p>
      </footer>
    </>
  )
}
