import { useEffect, useState } from 'react';
import { KeyRound, Save, Trash2, Check, ExternalLink } from 'lucide-react';
import { SITE, SITE_SLUG, TOKEN_KEY } from '../data/site';

const CREATE_TOKEN_URL =
  'https://github.com/settings/personal-access-tokens/new';

export default function TokenPanel() {
  const [token, setToken] = useState('');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const existing = localStorage.getItem(TOKEN_KEY);
    if (existing) setToken(existing);
  }, []);

  const handleSave = () => {
    const trimmed = token.trim();
    if (!trimmed) return;
    localStorage.setItem(TOKEN_KEY, trimmed);
    setToken(trimmed);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const handleClear = () => {
    localStorage.removeItem(TOKEN_KEY);
    setToken('');
    setSaved(false);
  };

  return (
    <section className="project-card border-purple mt-3">
      <div className="flex-between">
        <h4 className="project-name">
          <KeyRound size={20} className="text-purple mr-2" /> GitHub Upload Token
        </h4>
        <span className="badge bg-purple">Local Only</span>
      </div>

      <p className="project-desc">
        Stored in this browser only, never sent anywhere except GitHub. Scope it to{' '}
        <strong>{SITE_SLUG}</strong> with <strong>Contents: Read and write</strong>. Nothing
        else. A leaked wide-scope token can touch every repo you own.
      </p>

      <div className="token-row mt-2">
        <input
          type="password"
          className="input"
          value={token}
          onChange={(e) => setToken(e.target.value)}
          placeholder="github_pat_..."
          spellCheck={false}
          autoComplete="off"
          aria-label="GitHub personal access token"
        />
        <button
          type="button"
          className="btn bg-blue"
          onClick={handleSave}
          disabled={!token.trim()}
        >
          {saved ? <Check size={16} className="mr-2" /> : <Save size={16} className="mr-2" />}
          {saved ? 'Saved' : 'Save'}
        </button>
        <button
          type="button"
          className="btn bg-dark border-gray text-gray"
          onClick={handleClear}
          disabled={!token}
          aria-label="Clear saved token"
        >
          <Trash2 size={16} />
        </button>
      </div>

      <a
        className="btn bg-dark border-purple text-purple mt-2 flex-center"
        href={CREATE_TOKEN_URL}
        target="_blank"
        rel="noreferrer"
      >
        Create a Token <ExternalLink size={14} className="ml-1" />
      </a>

      <p className="hint mt-2">
        Fine-grained token → Repository access: Only select repositories → {SITE.repo} →
        Permissions: Contents = Read and write. Branch: {SITE.branch}.
      </p>
    </section>
  );
}