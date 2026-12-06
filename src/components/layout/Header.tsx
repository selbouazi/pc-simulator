import type { Theme } from '../../hooks/useTheme'

interface HeaderProps {
  theme: Theme
  onToggleTheme: () => void
}

export function Header({ theme, onToggleTheme }: HeaderProps) {
  const nextLabel = theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'

  return (
    <header className="site-header">
      <div className="site-header-inner">
        <p className="site-title">
          <span className="site-logo" aria-hidden="true" />
          Cómo funciona un PC por dentro
        </p>
        <button type="button" className="btn btn--ghost" onClick={onToggleTheme} aria-label={nextLabel}>
          <span aria-hidden="true">{theme === 'dark' ? '☀' : '☾'}</span>
          <span className="theme-text">{theme === 'dark' ? 'Modo claro' : 'Modo oscuro'}</span>
        </button>
      </div>
    </header>
  )
}
