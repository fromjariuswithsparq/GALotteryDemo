import { Routes, Route } from 'react-router';
import AgeGate from './components/AgeGate.jsx';
import Layout from './components/Layout.jsx';
import CheckTicketPage from './pages/CheckTicketPage.jsx';
import ComingSoonPage from './pages/ComingSoonPage.jsx';
import GameDetailPage from './pages/GameDetailPage.jsx';
import GamesPage from './pages/GamesPage.jsx';
import HomePage from './pages/HomePage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';
import PlayResponsiblyPage from './pages/PlayResponsiblyPage.jsx';
import ResultsPage from './pages/ResultsPage.jsx';

export default function App() {
  return (
    <AgeGate>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<HomePage />} />
          <Route path="results" element={<ResultsPage />} />
          <Route path="play-responsibly" element={<PlayResponsiblyPage />} />
          <Route path="games" element={<GamesPage />} />
          <Route path="games/:slug" element={<GameDetailPage />} />
          <Route path="check" element={<CheckTicketPage />} />
          <Route path="cart" element={<ComingSoonPage title="Cart" story="GAL-35" />} />
          <Route path="sign-in" element={<ComingSoonPage title="Sign in" story="GAL-38" />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </AgeGate>
  );
}
