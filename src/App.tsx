import { useAppSession } from './app/useAppSession';
import { AppScreenRouter } from './app/AppScreenRouter';

/** Orquesta sesión (`useAppSession`) y presentación (`AppScreenRouter`). */
export default function App() {
  const session = useAppSession();
  return <AppScreenRouter session={session} />;
}
