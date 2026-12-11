// Traceability: GAL-17 (app shell) · FR-21. Placeholder for routes delivered in later slices.
import { Link } from 'react-router';

export default function ComingSoonPage({ title, story }) {
  return (
    <section>
      <h1>{title}</h1>
      <p>This page is coming in a later release ({story}).</p>
      <p>
        <Link to="/results">See the latest winning numbers</Link>
      </p>
    </section>
  );
}
