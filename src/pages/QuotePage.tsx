import Quote from '../components/sections/Quote';
import { useDocumentMetadata } from '../hooks/useDocumentMetadata';

export default function QuotePage() {
  useDocumentMetadata({
    title: 'Free quotation | Axoraa',
    description: 'Tell Axoraa what you want to build and get a free, written quotation. An engineer replies within one working day.',
    canonical: 'https://axoraa.tech/quote'
  });

  return <Quote />;
}
