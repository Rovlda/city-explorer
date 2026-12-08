const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api'

async function cerere(cale, optiuni = {}) {
  const response = await fetch(`${API_URL}${cale}`, optiuni)
  if (!response.ok) {
    const date = await response.json().catch(() => null)
    const error = new Error(date?.eroare || `Serverul a răspuns cu ${response.status}`)
    error.status = response.status
    throw error
  }
  // 204 înseamnă „am făcut, nu am ce să-ți trimit”: răspunsul nu are corp.
  if (response.status === 204) return null
  return response.json()
}

function antete(token) {
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  }
}

export function getDestinatii() {
  return cerere('/destinatii')
}
export function postDestinatie(d, token) {
  return cerere('/destinatii', {
    method: 'POST', headers: antete(token), body: JSON.stringify(d),
  })
}
export function patchVizitat(id, vizitat, token) {
  return cerere(`/destinatii/${encodeURIComponent(id)}`, {
    method: 'PATCH', headers: antete(token), body: JSON.stringify({ vizitat }),
  })
}
export async function stergeDestinatie(id, token) {
  await cerere(`/destinatii/${encodeURIComponent(id)}`, {
    method: 'DELETE', headers: { Authorization: `Bearer ${token}` },
  })
}
