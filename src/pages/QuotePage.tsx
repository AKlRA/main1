import Quote from '../components/sections/Quote';
import { useDocumentMetadata } from '../hooks/useDocumentMetadata';

export default function QuotePage() {
  useDocumentMetadata({
    title: 'Let’s talk | Axoraa',
    description: 'Tell us what you want to build and get a free quote in writing. We reply within one working day.',
    canonical: 'https://axoraa.tech/quote'
  });

  return <Quote />;
}
