import { Route, Routes } from 'react-router-dom'

import { PageTitle } from './components/PageTitle'
import { PageViews } from './components/PageViews'
import { UpdatePrompt } from './components/UpdatePrompt'
import { ProgressProvider } from './game/ProgressContext'
import { TitlePage } from './pages/TitlePage'
import { IntroPage } from './pages/IntroPage'
import { MapPage } from './pages/MapPage'
import { LevelPage } from './pages/LevelPage'
import { RecapPage } from './pages/RecapPage'
import { RoadmapPage } from './pages/RoadmapPage'
import { WhatsNewPage } from './pages/WhatsNewPage'
import { SandboxPage } from './pages/SandboxPage'
import { SettingsPage } from './pages/SettingsPage'
import { SkipPage } from './pages/SkipPage'
import { BadgesPage } from './pages/BadgesPage'
import { AboutPage } from './pages/AboutPage'
import { CertificatePage } from './pages/CertificatePage'
import { BreakRoomPage } from './pages/BreakRoomPage'
import { BuilderPage } from './pages/BuilderPage'
import { CheatSheetPage } from './pages/CheatSheetPage'
import { NotFoundPage } from './pages/NotFoundPage'
import { PracticePage } from './pages/PracticePage'
import { PrivacyPage } from './pages/PrivacyPage'
import { TermsPage } from './pages/TermsPage'
import { ReviewPage } from './pages/ReviewPage'
import { DailyPage } from './pages/DailyPage'
import { EmbedPage } from './pages/EmbedPage'
import { ExplainPage } from './pages/ExplainPage'
import { FaqPage } from './pages/FaqPage'
import { GlossaryPage } from './pages/GlossaryPage'
import { SpellbookPage } from './pages/SpellbookPage'
import { SyllabusPage } from './pages/SyllabusPage'
import { TryItPage } from './pages/TryItPage'
import { TeachersPage } from './pages/TeachersPage'
import { WorldCardPage } from './pages/WorldCardPage'
import { ScrollManager } from './components/ScrollManager'
import { useRememberPage } from './game/returnTo'

export function App() {
  // Remember where the learner is, so the Break Room can send them back.
  useRememberPage()
  return (
    <ProgressProvider>
      <PageViews />
      <ScrollManager />
      <PageTitle />
      <UpdatePrompt />
      <Routes>
        <Route path="/" element={<TitlePage />} />
        <Route path="/intro" element={<IntroPage />} />
        <Route path="/map" element={<MapPage />} />
        <Route path="/level/:id" element={<LevelPage />} />
        <Route path="/sandbox" element={<SandboxPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="/teachers" element={<TeachersPage />} />
        <Route path="/skip/:world" element={<SkipPage />} />
        <Route path="/try/:world" element={<TryItPage />} />
        <Route path="/badges" element={<BadgesPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/certificate" element={<CertificatePage />} />
        <Route path="/card/:world" element={<WorldCardPage />} />
        <Route path="/break" element={<BreakRoomPage />} />
        <Route path="/cheatsheet/:world" element={<CheatSheetPage />} />
        <Route path="/embed" element={<EmbedPage />} />
        <Route path="/practice" element={<PracticePage />} />
        <Route path="/privacy" element={<PrivacyPage />} />
        <Route path="/terms" element={<TermsPage />} />
        <Route path="/review" element={<ReviewPage />} />
        <Route path="/recap" element={<RecapPage />} />
        <Route path="/roadmap" element={<RoadmapPage />} />
        <Route path="/whats-new" element={<WhatsNewPage />} />
        <Route path="/daily" element={<DailyPage />} />
        <Route path="/explain" element={<ExplainPage />} />
        <Route path="/faq" element={<FaqPage />} />
        <Route path="/builder" element={<BuilderPage />} />
        <Route path="/glossary" element={<GlossaryPage />} />
        <Route path="/spellbook" element={<SpellbookPage />} />
        <Route path="/syllabus" element={<SyllabusPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </ProgressProvider>
  )
}
