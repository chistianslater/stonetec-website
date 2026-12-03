import { Routes, Route } from 'react-router-dom'
import Layout from './components/Layout.jsx'
import ScrollToTop from './components/ScrollToTop.jsx'
import Home from './pages/Home.jsx'
import Leistungen from './pages/Leistungen.jsx'
import Projekte from './pages/Projekte.jsx'
import Lookbook from './pages/Lookbook.jsx'
import Team from './pages/Team.jsx'
import Kontakt from './pages/Kontakt.jsx'
import Magazin from './pages/Magazin.jsx'
import MagazinPost from './pages/MagazinPost.jsx'
import LandingPage from './pages/LandingPage.jsx'
import Preisrahmen from './pages/Preisrahmen.jsx'
import Angebot from './pages/Angebot.jsx'
import Impressum from './pages/Impressum.jsx'
import Datenschutz from './pages/Datenschutz.jsx'

export default function App() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="leistungen" element={<Leistungen />} />
          <Route path="projekte" element={<Projekte />} />
          <Route path="lookbook" element={<Lookbook />} />
          <Route path="team" element={<Team />} />
          <Route path="kontakt" element={<Kontakt />} />
          <Route path="magazin" element={<Magazin />} />
          <Route path="magazin/:id" element={<MagazinPost />} />
          <Route path="impressum" element={<Impressum />} />
          <Route path="datenschutz" element={<Datenschutz />} />
          {/* Persönliche Preisrahmen- und Angebotsseiten — vor dem Landingpage-Catch-all. */}
          <Route path="preisrahmen/:id" element={<Preisrahmen />} />
          <Route path="angebot/:id" element={<Angebot />} />
          <Route path=":slug" element={<LandingPage />} />
        </Route>
      </Routes>
    </>
  )
}
