import { Routes, Route } from 'react-router';
import AgeGate from './components/AgeGate.jsx';
import Layout from './components/Layout.jsx';
import ComingSoonPage from './pages/ComingSoonPage.jsx';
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
          <Route path="games" element={<ComingSoonPage title="Games" story="GAL-32" />} />
          <Route path="games/:slug" element={<ComingSoonPage title="Game details" story="GAL-33" />} />
          <Route path="check" element={<ComingSoonPage title="Check my ticket" story="GAL-31" />} />
          <Route path="cart" element={<ComingSoonPage title="Cart" story="GAL-35" />} />
          <Route path="sign-in" element={<ComingSoonPage title="Sign in" story="GAL-38" />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </AgeGate>
  );
}
