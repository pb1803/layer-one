import {useState} from 'react';
import {Activity,ArrowRight,BookOpen,Check,Clock3,Command,Cpu,Database,FileText,FlaskConical,Gauge,Globe2,HelpCircle,Keyboard,ShieldCheck} from 'lucide-react';
const features=[
 {id:'network',title:'Network X-Ray',icon:<Activity size={18}/>,desc:'Inspect every HTTP resource and API call from the active tab.',try:'Open a site, reload, then click a request row.'},
 {id:'performance',title:'Page Performance',icon:<Gauge size={18}/>,desc:'Measure first byte, first paint, DOM readiness and total navigation.',try:'Open a website, then Reload and measure.'},
 {id:'experiments',title:'Network Lab',icon:<FlaskConical size={18}/>,desc:'Compare caching or simulated network speeds through two page reloads.',try:'Open a site, select cache comparison and run both passes.'},
 {id:'os',title:'OS Explorer',icon:<Cpu size={18}/>,desc:'See real Electron processes, plus simulated CPU and memory algorithms.',try:'Start with Processes, then try Round Robin scheduling.'},
 {id:'sql',title:'SQL Laboratory',icon:<Database size={18}/>,desc:'Run SELECT queries on sample data and explore indexing.',try:'Select the Join example, run it and inspect the query plan.'},
 {id:'workspace',title:'Engineering Workspace',icon:<FileText size={18}/>,desc:'Save observations and export notes as Markdown.',try:'Run a simulation, add a title and save a report.'},
 {id:'privacy',title:'Site controls',icon:<ShieldCheck size={18}/>,desc:'Check HTTPS and optionally block a limited list of known trackers.',try:'Open a site and use the shield beside the address bar.'}
];
const shortcuts=[['Ctrl + L','Focus the address bar'],['Ctrl + T','New tab'],['Ctrl + K','Search commands'],
 ['Ctrl + F','Find text on page'],['Ctrl + D','Bookmark page'],['Ctrl + H','History'],
 ['Ctrl + J','Downloads'],['Ctrl + Shift + T','Reopen closed tab'],['Ctrl + Tab','Switch tabs']];
export function HelpCenterPanel({openPanel}: {openPanel:(id:string)=>void}){
 const [checked,setChecked]=useState<string[]>([]);
 return <div className="side-section learn-panel">
  <div className="lab-intro"><span className="lab-logo"><HelpCircle size={21}/></span><div><strong>Learn Layer One</strong><small>Everything you need to use this browser</small></div></div>
  <div className="learn-welcome"><BookOpen size={19}/><div><strong>Two browsers in one</strong>
   <p>Browse normally like Chrome or Brave. When you're curious about what happens behind the scenes, open an engineering tool. All tools are optional.</p></div></div>
  <div className="learn-sections-heading"><span><Check size={15}/> Your first 3 minutes</span><small>{checked.length}/3 tried</small></div>
  {[
   ['browse','Browse: enter a website in the top address bar and switch tabs.'],
   ['inspect','Inspect: open Network X-Ray, reload, and click one resource to see why it was requested.'],
   ['explore','Explore: open SQL Lab and run a sample SELECT, or try OS Explorer scheduling.']
  ].map(([id,label])=><label className="learn-step" key={id}>
   <input type="checkbox" checked={checked.includes(id)} onChange={event=>setChecked(old=>event.target.checked?[...old,id]:old.filter(x=>x!==id))}/>
   <span>{label}</span>
  </label>)}
  <div className="learn-sections-heading"><span><Globe2 size={16}/> Engineering tools</span></div>
  <div className="learn-tools">{features.map(feature=><button key={feature.id} onClick={()=>openPanel(feature.id)}>
    <span className="learn-tool-icon">{feature.icon}</span><span><strong>{feature.title}</strong><small>{feature.desc}</small><em>Try: {feature.try}</em></span>
    <ArrowRight size={16}/></button>)}</div>
  <div className="learn-sections-heading"><span><Keyboard size={16}/> Keyboard shortcuts</span></div>
  <dl className="learn-shortcuts">{shortcuts.map(([keys,action])=><div key={keys}><dt><kbd>{keys}</kbd></dt><dd>{action}</dd></div>)}</dl>
  <div className="learn-footer"><Clock3 size={16}/><span>Real network and process readings are distinguished from simulations. Your browsing and report data stays in this device's Layer One profile.</span></div>
  <div className="learn-footer"><Command size={16}/><span>Press Ctrl + K at any time to search commands and tools.</span></div>
 </div>;
}
