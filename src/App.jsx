import { useEffect, useState } from 'react';
import { Lock, Package, Image as ImageIcon } from 'lucide-react';
import TokenPanel from './components/TokenPanel';
import Uploader from './components/Uploader';
import Gallery from './components/Gallery';
import AppCard from './components/AppCard';
import SiteDetails from './components/SiteDetails';
import { APPS } from './data/site';
import { fetchPublicManifest } from './lib/github';
import { disableAdmin, isAdmin } from './lib/admin';
import './App.css';

function App() {
  const [manifest, setManifest] = useState(null);
  const [loadingManifest, setLoadingManifest] = useState(true);
  const [admin, setAdmin] = useState(() => isAdmin());

  const handleExitAdmin = () => {
    disableAdmin();
    const url = new URL(window.location.href);
    url.searchParams.delete('admin');
    window.history.replaceState({}, '', url.pathname + url.search + url.hash);
    setAdmin(false);
  };

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await fetchPublicManifest();
        if (!cancelled) setManifest(data);
      } catch (err) {
        console.warn('Manifest load failed', err);
        if (!cancelled) setManifest({ images: [], apks: [] });
      } finally {
        if (!cancelled) setLoadingManifest(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const images = manifest?.images || [];

  return (
    <div className="portfolio-container">
      <main className="projects-section">
        <div className="bio">
          <p>
            Solo developer in Tucson. I build offline-first tools that don&apos;t break
            when the signal drops — no cloud accounts, no forced updates, no telemetry.
            Your data stays on your device.
          </p>
        </div>

        <div className="manifesto">
          <p className="manifesto-title">Manifesto</p>
          <p>
            Sovereignty is privacy. Software you have to log in to isn&apos;t software
            anymore — it&apos;s a lease.
          </p>
          <p>
            Every app on this page runs offline, without accounts, without reporting back.
          </p>
          <p>
            No ads. No analytics. No tracking. The tool works. That&apos;s the promise.
          </p>
        </div>

        <h3 className="section-heading mt-4">
          <Package size={14} className="mr-2" /> Apps
        </h3>

        <div className="app-list">
          {APPS.map((app) => (
            <AppCard
              key={app.id}
              app={app}
              manifest={manifest}
              admin={admin}
              onManifestChange={setManifest}
            />
          ))}
        </div>

        <h3 className="section-heading mt-4">
          <ImageIcon size={14} className="mr-2" /> Images ({images.length})
        </h3>

        {admin && (
          <div className="mb-3">
            <Uploader onManifestChange={setManifest} />
          </div>
        )}

        <Gallery images={images} loading={loadingManifest} />

        {admin && (
          <>
            <h3 className="section-heading mt-4">
              Site Controls
              <button
                type="button"
                className="admin-badge"
                onClick={handleExitAdmin}
                title="Click to return to the public view"
              >
                admin · exit
              </button>
            </h3>

            <div id="token-panel">
              <TokenPanel />
            </div>

            <SiteDetails />
          </>
        )}
      </main>

      <div style={{ height: '70px' }}></div>

      <div className="sticky-ethos">
        <Lock size={14} className="text-purple mr-2 inline-icon" />
        <span className="italic font-bold text-sm">
          &quot;Sovereignty is Privacy. Take back your freedom. Stay sovereign.&quot;
        </span>
      </div>
    </div>
  );
}

export default App;