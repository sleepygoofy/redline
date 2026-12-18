import { useEffect, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { XIcon } from '@phosphor-icons/react'

/** Pop-up window with a title bar, like an old-school site dialog. */
export function Modal({ open, onClose, title, children, wide = false }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-50 grid place-items-center bg-black/55 p-3" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.12 }} onClick={onClose}>
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={title}
            className={`box max-h-[92vh] w-full overflow-auto shadow-[4px_4px_0_rgba(0,0,0,.4)] ${wide ? 'max-w-4xl' : 'max-w-md'}`}
            initial={{ scale: 0.95 }}
            animate={{ scale: 1 }}
            exit={{ scale: 0.95 }}
            transition={{ duration: 0.12 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="box-head gloss-blue">
              <h2 className="flex-1">{title}</h2>
              <button className="grid h-5 w-5 place-items-center rounded-[3px] border border-black/60 bg-[linear-gradient(#f08080,#c0141c)] text-white" onClick={onClose} aria-label="Close">
                <XIcon weight="bold" size={11} />
              </button>
            </div>
            <div className="p-3">{children}</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
