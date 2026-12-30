import Pricing from '../components/sections/Pricing';
import { useDocumentMetadata } from '../hooks/useDocumentMetadata';

export default function PricingPage() {
  useDocumentMetadata({
    title: 'Pricing | Axoraa',
    description: 'Fixed project prices for landing pages, custom websites, and internal software from Axoraa. Three years of maintenance included.',
    canonical: 'https://axoraa.tech/pricing'
  });

  return <Pricing />;
}
