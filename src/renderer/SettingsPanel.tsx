import {useState} from 'react';
import {AlertTriangle,Shield,SlidersHorizontal,Trash2,Monitor,Search,ZoomIn,Info} from 'lucide-react';
import {SurfaceSection,Toggle,Modal} from './ui/Primitives';
export type Preferences={theme:'light'|'dark'|'system';searchEngine:'google'|'duckduckgo'|'bing';restoreTabs:boolean;showBookmarksBar:boolean;showEngineeringRail:boolean;compactTabs:boolean;zoomFactor:number};
export function SettingsPanel({preferences,onChange,onClear,version}:{
 preferences:Preferences;onChange:(updates:Partial<Preferences>)=>void;onClear:(kinds:string[])=>void;version:string;
}){
 const [selected,setSelected]=useState<string[]>([]);
 const [confirmClear,setConfirmClear]=useState(false);
 const toggle=(name:string)=>setSelected(old=>old.includes(name)?old.filter(x=>x!==name):[...old,name]);
 return <div className="side-section settings-page">
   <div className="lab-intro"><span className="lab-logo"><SlidersHorizontal size={21}/></span><div><strong>Browser settings</strong><small>Simple controls. Local-first defaults.</small></div></div>
   <SurfaceSection title="Appearance" description="A familiar layout inspired by modern desktop browsers.">
     <label className="field-label">Color scheme<select value={preferences.theme} onChange={e=>onChange({theme:e.target.value as Preferences['theme']})}>
       <option value="light">Light — crisp and calm</option><option value="dark">Dark — comfortable at night</option><option value="system">Follow my system</option>
     </select></label>
     <Toggle checked={preferences.compactTabs} onChange={v=>onChange({compactTabs:v})} label="Compact tabs" description="Fit more open webpages on the tab strip."/>
     <Toggle checked={preferences.showBookmarksBar} onChange={v=>onChange({showBookmarksBar:v})} label="Bookmarks bar" description="Quick access directly below the address bar."/>
     <Toggle checked={preferences.showEngineeringRail} onChange={v=>onChange({showEngineeringRail:v})} label="Engineering sidebar" description="Show or hide developer tools so websites get more viewing space."/>
   </SurfaceSection>
   <SurfaceSection title="Search and navigation">
     <label className="field-label"><Search size={14}/> Default search engine<select value={preferences.searchEngine} onChange={e=>onChange({searchEngine:e.target.value as Preferences['searchEngine']})}>
       <option value="google">Google</option><option value="duckduckgo">DuckDuckGo</option><option value="bing">Microsoft Bing</option>
     </select></label>
     <Toggle checked={preferences.restoreTabs} onChange={v=>onChange({restoreTabs:v})} label="Restore previous tabs" description="Reopen saved websites at startup."/>
     <div className="settings-zoom"><span><ZoomIn size={16}/> Default page zoom</span><div>
       <button onClick={()=>onChange({zoomFactor:Math.max(.5,+(preferences.zoomFactor-.1).toFixed(2))})}>−</button>
       <strong>{Math.round(preferences.zoomFactor*100)}%</strong>
       <button onClick={()=>onChange({zoomFactor:Math.min(2,+(preferences.zoomFactor+.1).toFixed(2))})}>+</button>
     </div></div>
   </SurfaceSection>
   <SurfaceSection title="Privacy and data" description="Choose exactly which browser data to clear.">
     <div className="settings-checks">{[['history','Browsing history'],['cache','Cached website resources'],['cookies','Cookies and local site storage']].map(([value,label])=>
       <label key={value}><input type="checkbox" checked={selected.includes(value)} onChange={()=>toggle(value)}/>{label}</label>)}</div>
     <button className="settings-danger" disabled={!selected.length} onClick={()=>setConfirmClear(true)}><Trash2 size={15}/> Clear selected data</button>
     <Modal open={confirmClear} onOpenChange={setConfirmClear} title="Clear browsing data?" description="This action cannot be undone.">
       <div className="confirm-content"><p>You selected {selected.length} category{selected.length!==1?'ies':'y'} of browser data. Bookmarks and reports will not be deleted.</p>
         <div className="confirm-actions"><button onClick={()=>setConfirmClear(false)}>Cancel</button>
           <button className="danger" onClick={()=>{onClear(selected);setSelected([]);setConfirmClear(false);}}>Clear selected data</button>
         </div>
       </div>
     </Modal>
     <div className="privacy-note"><Shield size={14}/> Site permissions remain denied by default in this alpha.</div>
   </SurfaceSection>
   <SurfaceSection title="About Layer One">
     <div className="about-version"><Monitor size={16}/><span>Layer One <strong>{version}</strong></span></div>
     <p className="lab-copy"><Info size={13}/> Chromium-powered engineering browser, with live network diagnostics and independent OS/SQL learning labs.</p>
     <p className="privacy-note"><AlertTriangle size={14}/> This is an unsigned testing build, not a security-audited replacement for your everyday browser.</p>
   </SurfaceSection>
 </div>;
}
