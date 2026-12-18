import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, RotateCw, X, Plus, Search, Globe2, House, LockKeyhole, Code2, PanelRightOpen, Command, AlertCircle, LoaderCircle } from 'lucide-react';

type BrowserTab = { id: number; title: string; url: string; loading: boolean; canGoBack: boolean; canGoForward: boolean; error: string | null };
type BrowserState = { tabs: BrowserTab[]; activeId: number | null };
type CommandName = 'new-tab' | 'close-tab' | 'activate-tab' | 'navigate' | 'back' | 'forward' | 'reload' | 'stop' | 'home' | 'toggle-devtools';
interface Bridge { dispatch: (command: CommandName, payload?: Record<string, unknown>) => Promise<BrowserState>; getState: () => Promise<BrowserState>; onState: (callback: (state: BrowserState) => void) => () => void; onFocusAddress: (callback: () => void) => () => void; }
declare global { interface Window { layerOne: Bridge } }

const empty: BrowserState = { tabs: [], activeId: null };
const suggestions = [{ label: 'GitHub', url: 'https://github.com', mark: 'GH' }, { label: 'MDN Web Docs', url: 'https://developer.mozilla.org', mark: 'MDN' }, { label: 'Wikipedia', url: 'https://wikipedia.org', mark: 'W' }, { label: 'Example domain', url: 'https://example.com', mark: 'EX' }];

export default function App() {
  const [state, setState] = useState<BrowserState>(empty);
  const [address, setAddress] = useState('');
  const [focused, setFocused] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const active = state.tabs.find(tab => tab.id === state.activeId);
  const isHome = !active || active.url === 'layerone://newtab';
  const cmd = useCallback(async (name: CommandName, payload: Record<string, unknown> = {}) => {
    try { setState(await window.layerOne.dispatch(name, payload)); } catch (error) { console.error('Browser command failed:', error); }
  }, []);

  useEffect(() => {
    const off = window.layerOne.onState(setState);
    const offFocus = window.layerOne.onFocusAddress(() => {
      inputRef.current?.focus();
      inputRef.current?.select();
    });
    void window.layerOne.getState().then(setState);
    return () => { off(); offFocus(); };
  }, []);
  useEffect(() => { if (!focused) setAddress(isHome ? '' : active?.url || ''); }, [active?.id, active?.url, focused, isHome]);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'l') {
        event.preventDefault(); inputRef.current?.focus(); inputRef.current?.select();
      } else if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 't') {
        event.preventDefault(); void cmd('new-tab');
      } else if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'w') {
        event.preventDefault(); void cmd('close-tab');
      } else if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'r') {
        event.preventDefault(); void cmd('reload');
      } else if (event.key === 'Escape' && document.activeElement === inputRef.current) {
        inputRef.current?.blur();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [cmd]);

  const submit = (value: string) => {
    if (!value.trim()) return;
    inputRef.current?.blur();
    void cmd('navigate', { input: value });
  };

  return (
    <div className="app-shell">
      <header className="browser-chrome">
        <div className="tab-row">
          <div className="brand-mark" aria-label="Layer One"><span className="brand-symbol">L<span>1</span></span></div>
          <div className="tab-strip" role="tablist" aria-label="Browser tabs">
            {state.tabs.map(tab => (
              <button key={tab.id} role="tab" aria-selected={tab.id === state.activeId}
                className={'tab ' + (tab.id === state.activeId ? 'selected' : '')}
                onClick={() => void cmd('activate-tab', { id: tab.id })}>
                {tab.loading ? <LoaderCircle size={14} className="spin" /> : <Globe2 size={14} />}
                <span className="tab-title">{tab.title || 'New tab'}</span>
                <span className="tab-close" role="button" tabIndex={0} aria-label={'Close ' + tab.title}
                  onClick={event => { event.stopPropagation(); void cmd('close-tab', { id: tab.id }); }}
                  onKeyDown={event => { if (event.key === 'Enter') { event.stopPropagation(); void cmd('close-tab', { id: tab.id }); } }}><X size={13}/></span>
              </button>
            ))}
          </div>
          <button className="icon-button add-tab" onClick={() => void cmd('new-tab')} title="New tab (Ctrl+T)" aria-label="New tab"><Plus size={18}/></button>
          <div className="window-label">LAYER ONE <span className="prealpha">ALPHA</span></div>
        </div>
        <div className="nav-row">
          <div className="nav-actions">
            <button className="icon-button" disabled={!active?.canGoBack} title="Back" onClick={() => void cmd('back')}><ArrowLeft size={18}/></button>
            <button className="icon-button" disabled={!active?.canGoForward} title="Forward" onClick={() => void cmd('forward')}><ArrowRight size={18}/></button>
            <button className="icon-button" title={active?.loading ? 'Stop' : 'Reload'} onClick={() => void cmd(active?.loading ? 'stop' : 'reload')}>{active?.loading ? <X size={17}/> : <RotateCw size={17}/>}</button>
            <button className="icon-button home-button" title="New tab" onClick={() => void cmd('new-tab')}><House size={17}/></button>
          </div>
          <form className={'address-bar ' + (focused ? 'is-focused' : '')} onSubmit={event => { event.preventDefault(); submit(address); }}>
            {isHome ? <Search size={16} className="address-icon"/> : active?.url.startsWith('https:') ? <LockKeyhole size={15} className="secure-icon"/> : <Globe2 size={16} className="address-icon"/>}
            <input ref={inputRef} aria-label="Search or enter address" spellCheck={false}
              placeholder="Search Google or enter a URL" value={address} onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)} onChange={event => setAddress(event.target.value)}/>
            <span className="shortcut">Ctrl L</span>
          </form>
          <div className="nav-end">
            <button className="engineer-toggle" title="Engineer Mode — coming in phase 4" disabled><PanelRightOpen size={16}/><span>Engineer</span></button>
            <button className="icon-button" title="Open Chromium DevTools (phase 2 utility)" onClick={() => void cmd('toggle-devtools')}><Code2 size={18}/></button>
          </div>
        </div>
      </header>
      {isHome && <main className="start-page">
        <div className="hero">
          <div className="hero-badge"><span className="badge-dot"/> THE BROWSER FOR CURIOUS MINDS</div>
          <div className="hero-logo"><div className="hero-logo-icon">L<span>1</span></div></div>
          <h1>Browse beyond <span>the surface.</span></h1>
          <p>A real Chromium browser, built to explore the computer science behind the web.</p>
          <form className="home-search" onSubmit={event => { event.preventDefault(); submit(address); }}>
            <Search size={21}/>
            <input aria-label="Search the web" placeholder="Search anything, or enter a website…" value={address}
              onChange={event => setAddress(event.target.value)}/>
            <button type="submit">Explore <ArrowRight size={16}/></button>
          </form>
          <div className="quick-links">
            {suggestions.map(link => <button key={link.label} className="quick-link" onClick={() => submit(link.url)}>
              <span className="quick-icon">{link.mark}</span><span>{link.label}</span>
            </button>)}
          </div>
          {active?.error && <div className="error" role="alert"><AlertCircle size={16}/>{active.error}</div>}
        </div>
        <footer className="start-footer"><span><Command size={13}/> Ctrl+L to search · Ctrl+T for a new tab</span><span>Built on Chromium · Designed for engineers</span></footer>
      </main>}
      {!isHome && active?.error && <div className="error-toast" role="alert"><AlertCircle size={16}/>{active.error}</div>}
    </div>
  );
}
