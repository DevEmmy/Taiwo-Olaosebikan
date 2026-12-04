import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { PageTransition } from "@/components/site/PageTransition";
import { PageViewTracker } from "@/components/site/PageViewTracker";
import { RevealObserver } from "@/components/site/RevealObserver";
import { getProfile } from "@/lib/data";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const profile = await getProfile();
  return (
    <>
      <Header name={profile.fullName} title={profile.memorialTitle} />
      <main id="main">
        <PageTransition>{children}</PageTransition>
      </main>
      <Footer profile={profile} />
      <RevealObserver />
      <PageViewTracker />
    </>
  );
}
