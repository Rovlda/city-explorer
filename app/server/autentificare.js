import jwt from 'jsonwebtoken'

// Se trece ca argument doar pe rutele care cer cont; restul rămân publice.
export function cereToken(req, res, next) {
  const antet = req.headers.authorization ?? ''

  if (!antet.startsWith('Bearer ')) {
    return res.status(401).json({ eroare: 'Lipsește tokenul.' })
  }

  try {
    req.utilizator = jwt.verify(antet.slice(7), process.env.JWT_SECRET)
  } catch {
    // Semnătură greșită, token modificat sau expirat.
    return res.status(401).json({ eroare: 'Tokenul nu este valid sau a expirat.' })
  }

  next()
}
