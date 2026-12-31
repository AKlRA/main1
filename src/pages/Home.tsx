import Hero from '../components/sections/Hero';
import Facts from '../components/sections/Facts';
import Statement from '../components/sections/Statement';
import Work from '../components/sections/Work';
import Services from '../components/sections/Services';
import Process from '../components/sections/Process';
import Vision from '../components/sections/Vision';
import CaseStudy from '../components/sections/CaseStudy';
import { useDocumentMetadata } from '../hooks/useDocumentMetadata';

export default function Home() {
  useDocumentMetadata({
    title: 'Axoraa | Websites, software and AI, engineered in Bengaluru',
    description: 'Axoraa is a team of engineers in Bengaluru designing and building websites, mobile apps, internal software and AI tools.',
    canonical: 'https://axoraa.tech/',
  });
  return (
    <>
      <Hero />
      <Facts />
      <Services />
      <Statement />
      <Work />
      <Process />
      <Vision />
      <CaseStudy />
    </>
  );
}
