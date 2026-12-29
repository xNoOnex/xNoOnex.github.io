import { useEffect, useState } from 'react';
import {
  Briefcase,
  Shield,
  Wrench,
  ArrowRight,
  Calculator,
  Brain,
  Gamepad2,
  Puzzle,
  Lock,
  FolderGit2,
  Files,
} from 'lucide-react';
import TokenPanel from './components/TokenPanel';
import Uploader from './components/Uploader';
import Gallery from './components/Gallery';
import Apps from './components/Apps';
import SiteDetails from './components/SiteDetails';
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
        if (!cancelled) setManifest({ images: [], videos: [], apks: [] });
      } finally {
        if (!cancelled) setLoadingManifest(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="portfolio-container">
      <main className="projects-section">
        <h3 className="section-heading">
          <FolderGit2 size={14} className="mr-2" /> Live Deployments
        </h3>

        <div
          className="project-card border-green"
          style={{ backgroundColor: '#11161d' }}
        >
          <div className="flex-between">
            <h4 className="project-name text-green">
              <Calculator size={20} className="mr-2" /> Universal Deployment Estimator
            </h4>
            <span className="badge bg-green">Live Engine</span>
          </div>
          <p className="project-desc">
            Configure offline-first software requirements, calculate flat-rate deployment
            scopes, and generate binding fleet service agreements dynamically.
          </p>
          <a
            href="https://sovereigntyisprivacy.com/sovereign-invoicing/"
            target="_blank"
            rel="noreferrer"
            className="btn bg-dark border-green text-green mt-2 flex-center"
          >
            Configure Custom App &amp; Estimate <ArrowRight size={16} className="ml-1" />
          </a>
        </div>

        <h3 className="section-heading mt-4">Commercial &amp; Fleet Operations</h3>

        <div className="project-card border-green">
          <div className="flex-between">
            <h4 className="project-name">
              <Briefcase size={20} className="text-green mr-2" /> Chronos Engine
            </h4>
            <span className="badge bg-green">Live B2B Demo</span>
          </div>
          <p className="project-desc">
            A standalone dispatch and invoicing toolkit for independent fleet operators.
            Features sign-on-glass BOLs, FMCSA HOS compliance logs, and exact crew payouts
            via offline epoch timestamping. Zero monthly SaaS fees.
          </p>
          <a
            href="https://sovereigntyisprivacy.com/chronos-demo/"
            target="_blank"
            rel="noreferrer"
            className="btn bg-dark text-green border-green mt-2 flex-center"
          >
            Launch Interactive Demo <ArrowRight size={16} className="ml-1" />
          </a>
        </div>

        <h3 className="section-heading mt-4">Privacy &amp; Security Infrastructure</h3>

        <div className="project-card border-purple">
          <div className="flex-between">
            <h4 className="project-name">
              <Shield size={20} className="text-purple mr-2" /> Sovereign Tools
            </h4>
            <span className="badge bg-purple">GPL-3.0 License</span>
          </div>
          <p className="project-desc">
            A comprehensive, local-first privacy utility suite for Android. Includes local
            AES encryption, a secure media vault, offline educational databases, and
            zero-telemetry barcode scanning.
          </p>
          <a
            href="https://sovereigntyisprivacy.com/SovereignTools1/#download"
            target="_blank"
            rel="noreferrer"
            className="btn bg-dark text-purple border-purple mt-2 flex-center"
          >
            Download App <ArrowRight size={16} className="ml-1" />
          </a>
        </div>

        <h3 className="section-heading mt-4">Specialized Consumer Utilities</h3>

        <div className="project-card border-orange">
          <div className="flex-between">
            <h4 className="project-name">
              <Wrench size={20} className="text-orange mr-2" /> Tools of the Trade
            </h4>
            <span className="badge bg-orange">Proprietary</span>
          </div>
          <p className="project-desc">
            A highly specialized mobile toolkit featuring multi-track media editing,
            culinary measurement algorithms, and rapid local-device React development
            environments. Built entirely on mobile.
          </p>
        </div>

        <div className="project-card border-blue mt-3">
          <div className="flex-between">
            <h4 className="project-name">
              <Brain size={20} className="text-blue mr-2" /> Sovereign Memory
            </h4>
            <span className="badge bg-blue">Offline Utility</span>
          </div>
          <p className="project-desc">
            A dedicated daily routine application architected to assist with structured task
            tracking, schedule planning, and localized medication logging without cloud
            syncing.
          </p>
          <a
            href="https://github.com/xNoOnex/Sovereign-Memory"
            target="_blank"
            rel="noreferrer"
            className="btn bg-dark text-blue border-blue mt-2 flex-center"
          >
            View Release <ArrowRight size={16} className="ml-1" />
          </a>
        </div>

        <div className="project-card border-gray mt-3">
          <div className="flex-between">
            <h4 className="project-name">
              <Gamepad2 size={20} className="text-gray mr-2" /> Digital D&amp;D Companion
            </h4>
            <span className="badge bg-dark border-gray text-gray">Tabletop Tool</span>
          </div>
          <p className="project-desc">
            An automated tabletop engine engineered to track 5th Edition combat math,
            initiative queues, bestiary entries, and dynamic player character sheets entirely
            offline.
          </p>
          <a
            href="https://github.com/xNoOnex/No-hassle-D-D"
            target="_blank"
            rel="noreferrer"
            className="btn bg-dark text-gray border-gray mt-2 flex-center"
          >
            View Release <ArrowRight size={16} className="ml-1" />
          </a>
        </div>

        <div className="project-card border-purple mt-3">
          <div className="flex-between">
            <h4 className="project-name">
              <Puzzle size={20} className="text-purple mr-2" /> Sovereign Jigsaw
            </h4>
            <span className="badge bg-purple">Open-Source</span>
          </div>
          <p className="project-desc">
            A custom Android jigsaw puzzle generator compiled via GitHub Actions featuring
            dynamic piece configuration, adjustable grid layouts, and secure custom offline
            image uploads.
          </p>
          <a
            href="https://github.com/xNoOnex/Sovereign-Jigsaw"
            target="_blank"
            rel="noreferrer"
            className="btn bg-dark text-purple border-purple mt-2 flex-center"
          >
            View Source Code <ArrowRight size={16} className="ml-1" />
          </a>
        </div>

        <h3 className="section-heading mt-4">
          <Files size={14} className="mr-2" /> Files
        </h3>

        {admin && <Uploader onManifestChange={setManifest} />}

        <Gallery manifest={manifest} loading={loadingManifest} />

        <Apps
          manifest={manifest}
          loading={loadingManifest}
          onManifestChange={setManifest}
        />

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