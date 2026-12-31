import { Shield, Wrench, Brain, Gamepad2, Puzzle } from 'lucide-react';
import ApkSlot from './ApkSlot';

const ICONS = { Shield, Wrench, Brain, Gamepad2, Puzzle };

export default function AppCard({ app, manifest, admin, onManifestChange }) {
  const Icon = ICONS[app.icon] || Puzzle;

  return (
    <div className={`project-card ${app.border}`}>
      <div className="flex-between">
        <h4 className="project-name">
          <Icon size={20} className={`${app.color} mr-2`} /> {app.name}
        </h4>
        <span className={`badge ${app.badgeClass}`}>{app.badge}</span>
      </div>

      <p className="project-desc">{app.description}</p>

      <ApkSlot
        appId={app.id}
        appName={app.name}
        manifest={manifest}
        admin={admin}
        downloadCode={app.downloadCode}
        onManifestChange={onManifestChange}
      />
    </div>
  );
}