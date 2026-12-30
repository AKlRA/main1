import Hero from '../components/sections/Hero';
import Statement from '../components/sections/Statement';
import Work from '../components/sections/Work';
import Services from '../components/sections/Services';
import Process from '../components/sections/Process';
import CaseStudy from '../components/sections/CaseStudy';
import { useDocumentMetadata } from '../hooks/useDocumentMetadata';

export default function Home() {
  useDocumentMetadata({
    title: 'Axoraa | Websites, apps and automation that bring business',
    description: 'Axoraa is a team of senior developers in Bengaluru building fast websites, mobile apps, workflow automation and AI integrations.',
    canonical: 'https://axoraa.tech/',
  });
  return (
    <>
      <Hero />
      <Services />
      <Statement />
      <Work />
      <Process />
      <CaseStudy />
    </>
  );
}
