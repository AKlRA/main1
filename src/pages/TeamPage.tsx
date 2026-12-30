import Team from '../components/sections/Team';
import { useDocumentMetadata } from '../hooks/useDocumentMetadata';

export default function TeamPage() {
  useDocumentMetadata({
    title: 'Team | Axoraa',
    description: 'Meet the four engineers behind Axoraa, building websites, apps and automation in Bengaluru.',
    canonical: 'https://axoraa.tech/team'
  });

  return <Team />;
}
