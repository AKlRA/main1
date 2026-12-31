import Team from '../components/sections/Team';
import { useDocumentMetadata } from '../hooks/useDocumentMetadata';

export default function TeamPage() {
  useDocumentMetadata({
    title: 'Team | Axoraa',
    description: 'The four engineers who make up Axoraa. You deal with us directly.',
    canonical: 'https://axoraa.tech/team'
  });

  return <Team />;
}
