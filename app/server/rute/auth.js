import { Router } from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { pool } from '../db.js'

const router = Router()
const COST = 10
const MESAJ_ESEC = 'Email sau parolă greșite.'

// Hash fals, calculat o singură dată. Când emailul nu există se compară parola
// tot cu un hash, ca durata răspunsului să nu spună dacă există contul.
const HASH_FALS = bcrypt.hashSync('parola-care-nu-exista', COST)

function normalizeazaEmail(email) {
  return typeof email === 'string' ? email.trim().toLowerCase() : ''
}

router.post('/inregistrare', async (req, res) => {
  const email = normalizeazaEmail(req.body?.email)
  const parola = req.body?.parola

  if (!email.includes('@') || email.length > 150) {
    return res.status(400).json({ eroare: 'Emailul lipsește sau nu este valid.' })
  }
  if (typeof parola !== 'string' || parola.length < 8) {
    return res.status(400).json({ eroare: 'Parola trebuie să aibă cel puțin 8 caractere.' })
  }
  // bcrypt folosește doar primii 72 de octeți; restul s-ar ignora în tăcere.
  if (Buffer.byteLength(parola, 'utf8') > 72) {
    return res.status(400).json({ eroare: 'Parola poate avea cel mult 72 de caractere.' })
  }

  const hash = await bcrypt.hash(parola, COST)

  try {
    const [rezultat] = await pool.query(
      'INSERT INTO utilizatori (email, parola_hash) VALUES (?, ?)',
      [email, hash],
    )
    res.status(201).json({ id: String(rezultat.insertId), email })
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ eroare: 'Există deja un cont cu acest email.' })
    }
    throw error
  }
})

router.post('/autentificare', async (req, res) => {
  const email = normalizeazaEmail(req.body?.email)
  const parola = req.body?.parola

  if (!email || typeof parola !== 'string' || parola === '') {
    return res.status(400).json({ eroare: 'Emailul și parola sunt obligatorii.' })
  }

  const [randuri] = await pool.query(
    'SELECT id, email, parola_hash FROM utilizatori WHERE email = ?',
    [email],
  )
  const utilizator = randuri[0]

  // compare rulează în ambele situații, deci durata este aproape aceeași.
  const corecta = await bcrypt.compare(parola, utilizator ? utilizator.parola_hash : HASH_FALS)

  // Un singur răspuns pentru email inexistent și pentru parolă greșită.
  if (!utilizator || !corecta) {
    return res.status(401).json({ eroare: MESAJ_ESEC })
  }

  const token = jwt.sign(
    { sub: String(utilizator.id), email: utilizator.email },
    process.env.JWT_SECRET,
    { expiresIn: '2h' },
  )
  res.json({ token, email: utilizator.email })
})

export default router
