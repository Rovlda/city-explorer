import { useEffect, useRef, useState } from 'react'
import { getDestinatii, postDestinatie, patchVizitat, stergeDestinatie } from './api/destinatii.js'
import { getNevizitate, totalZile } from './utils/destinatii.js'
import { citesteSesiune, scrieSesiune, stergeSesiune } from './sesiune.js'
import Rezumat from './components/Rezumat.jsx'
import FormularDestinatie from './components/FormularDestinatie.jsx'
import ListaDestinatii from './components/ListaDestinatii.jsx'
import Cautare from './components/Cautare.jsx'
import PanouStatistici from './components/PanouStatistici.jsx'
import PaginaAutentificare from './components/PaginaAutentificare.jsx'
import BaraCont from './components/BaraCont.jsx'
import './App.css'

// Transformă eroarea unei operații de scriere într-un rând de text pentru pagină.
function explica(error) {
  if (error.status === 401 || error.message.includes('401')) {
    return 'Serverul a refuzat operația: sesiunea nu este valabilă.'
  }
  return `Operația nu a reușit: ${error.message}`
}

export default function App() {
  const [sesiune, setSesiune] = useState(citesteSesiune)
  const [destinatii, setDestinatii] = useState([])
  const [incarcare, setIncarcare] = useState(true)
  // Eroarea de încărcare a listei: dacă există, lista nu se desenează.
  const [eroare, setEroare] = useState(null)
  // Eroarea operațiilor de scriere: separată, ca un 401 să nu golească pagina.
  const [eroareSalvare, setEroareSalvare] = useState(null)
  const [seTrimite, setSeTrimite] = useState(false)
  const [ocupate, setOcupate] = useState([])
  const [cautare, setCautare] = useState('')
  const [revizie, setRevizie] = useState(0)
  const modificari = useRef(new Set())
  const adaugare = useRef(false)

  useEffect(() => {
    let activ = true
    getDestinatii()
      .then((date) => { if (activ) setDestinatii(date) })
      .catch((err) => { if (activ) setEroare(err.message) })
      .finally(() => { if (activ) setIncarcare(false) })
    return () => { activ = false }
  }, [])

  function schimbaSesiune(noua) {
    if (noua) scrieSesiune(noua)
    else stergeSesiune()
    setSesiune(noua)
    setEroareSalvare(null)
  }

  function handleIntrare(token, email) {
    schimbaSesiune({ rol: 'utilizator', email, token })
  }

  function handleVizitator() {
    schimbaSesiune({ rol: 'vizitator' })
  }

  function handleIesire() {
    schimbaSesiune(null)
  }

  function marcheazaOcupat(id) {
    modificari.current.add(id)
    setOcupate((curent) => [...curent, id])
  }

  function elibereaza(id) {
    modificari.current.delete(id)
    setOcupate((curent) => curent.filter((valoare) => valoare !== id))
  }

  async function handleToggle(id) {
    if (modificari.current.has(id)) return
    const destinatie = destinatii.find((d) => d.id === id)
    if (!destinatie) return
    marcheazaOcupat(id)
    setEroareSalvare(null)
    try {
      const salvata = await patchVizitat(id, !destinatie.vizitat, sesiune?.token)
      setDestinatii((curent) => curent.map((d) => d.id === id ? salvata : d))
    } catch (err) {
      setEroareSalvare(explica(err))
    } finally {
      elibereaza(id)
    }
  }

  async function handleSterge(id) {
    if (modificari.current.has(id)) return
    marcheazaOcupat(id)
    setEroareSalvare(null)
    try {
      await stergeDestinatie(id, sesiune?.token)
      // Se scoate din listă numai după ce serverul a confirmat.
      setDestinatii((curent) => curent.filter((d) => d.id !== id))
      setRevizie((curent) => curent + 1)
    } catch (err) {
      setEroareSalvare(explica(err))
    } finally {
      elibereaza(id)
    }
  }

  async function handleAdd(destinatie) {
    if (adaugare.current) return false
    adaugare.current = true
    setSeTrimite(true)
    setEroareSalvare(null)
    try {
      const salvata = await postDestinatie(destinatie, sesiune?.token)
      setDestinatii((curent) => [...curent, salvata])
      setRevizie((curent) => curent + 1)
      return true
    } catch (err) {
      setEroareSalvare(explica(err))
      return false
    } finally {
      adaugare.current = false
      setSeTrimite(false)
    }
  }

  // Întoarcerea devreme stă după toate hook-urile.
  if (!sesiune) {
    return <PaginaAutentificare onIntrare={handleIntrare} onVizitator={handleVizitator} />
  }

  const autentificat = sesiune.rol === 'utilizator'
  const nevizitate = getNevizitate(destinatii)
  const text = cautare.trim().toLowerCase()
  const afisate = destinatii.filter((d) => d.oras.toLowerCase().includes(text) || d.tara.toLowerCase().includes(text))
  return (
    <main>
      <h1>City Explorer</h1>
      <BaraCont sesiune={sesiune} onIesire={handleIesire} />
      {incarcare ? <p className="stare" role="status">Se încarcă destinațiile...</p>
        : eroare ? <p className="stare eroare" role="alert">{eroare}</p> : <>
          <Rezumat total={destinatii.length} nevizitate={nevizitate.length} zile={totalZile(nevizitate)} />
          {eroareSalvare && <p className="stare eroare" role="alert">{eroareSalvare}</p>}
          {autentificat
            ? <FormularDestinatie onAdd={handleAdd} seTrimite={seTrimite} />
            : <p className="doar-citire">Ești vizitator. Intră în cont ca să adaugi, să marchezi sau să ștergi destinații.</p>}
          <Cautare valoare={cautare} onChange={setCautare} />
          {destinatii.length === 0 ? <p className="gol">Nu există destinații.{autentificat && ' Adaugă prima destinație folosind formularul.'}</p>
            : afisate.length === 0 ? <p className="gol">Niciun rezultat pentru «{cautare.trim()}».</p>
              : <ListaDestinatii destinatii={afisate} onToggle={handleToggle} onSterge={handleSterge}
                autentificat={autentificat} ocupate={ocupate} />}
        </>}
      <PanouStatistici revizie={revizie} />
    </main>
  )
}
