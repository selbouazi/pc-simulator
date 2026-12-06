import { useEffect, useRef } from 'react'
import { parts } from '../../data/parts'
import type { PartId } from '../../types'

interface PartInfoDialogProps {
  partId: PartId | null
  onClose: () => void
}

export function PartInfoDialog({ partId, onClose }: PartInfoDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const info = partId ? parts[partId] : null

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (partId && !dialog.open) dialog.showModal()
    if (!partId && dialog.open) dialog.close()
  }, [partId])

  return (
    <dialog
      ref={dialogRef}
      className="part-dialog"
      aria-labelledby="part-dialog-title"
      onClose={onClose}
    >
      {info && (
        <div className="part-dialog-body">
          <header className="part-dialog-header">
            <h2 id="part-dialog-title">{info.name}</h2>
            <button type="button" className="btn btn--icon" onClick={onClose} aria-label="Cerrar explicación">
              <span aria-hidden="true">×</span>
            </button>
          </header>
          <p className="part-dialog-summary">{info.summary}</p>
          <ul>
            {info.details.map((detail) => (
              <li key={detail}>{detail}</li>
            ))}
          </ul>
          {info.fact && (
            <p className="part-dialog-fact">
              <strong>Dato:</strong> {info.fact}
            </p>
          )}
        </div>
      )}
    </dialog>
  )
}
