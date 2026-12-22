import { DEFAULT_PROXY, useProxy } from '../../store/proxy'

// the built-in connection, tried again. render's free server naps, so the first try can miss
export function reconnect() {
  void useProxy.getState().connect(DEFAULT_PROXY.id)
}

export function ReconnectButton({ className = 'link font-bold underline' }: { className?: string }) {
  const status = useProxy((s) => s.status)
  if (status === 'checking') return <span className="text-muted">Connecting…</span>
  return (
    <button type="button" className={className} onClick={reconnect}>
      Try connecting again
    </button>
  )
}
