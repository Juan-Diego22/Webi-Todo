import { useState } from 'react'

// Muestra el avatar solo si la imagen carga; si falla, no se muestra.
export function UserAvatar({ url }: { url: string }) {
  const [failed, setFailed] = useState(false)
  if (failed) return null
  return (
    <img
      src={url}
      alt=""
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className="size-8 rounded-full object-cover ring-1 ring-navy-700"
    />
  )
}
