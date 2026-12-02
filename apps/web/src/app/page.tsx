import { SiteHeader } from '@/components/layout/SiteHeader';
import { Hero } from '@/components/home/Hero';

export default function Home() {
  return (
    <>
      <SiteHeader />
      <main>
        <Hero />
        {/* Future: ValueProps, LandlordCTA, SiteFooter */}
      </main>
    </>
  );
}