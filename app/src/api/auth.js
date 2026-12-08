const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api'

async function trimite(cale, email, parola) {
  const response = await fetch(`${API_URL}/auth${cale}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, parola }),
  })

  // Corpul se citește înainte de verificarea lui ok: mesajul de eroare este chiar în el.
  const date = await response.json().catch(() => null)

  if (!response.ok) {
    throw new Error(date?.eroare || `Serverul a răspuns cu ${response.status}`)
  }

  return date
}

export function inregistrare(email, parola) {
  return trimite('/inregistrare', email, parola)
}

export function autentificare(email, parola) {
  return trimite('/autentificare', email, parola)
}
