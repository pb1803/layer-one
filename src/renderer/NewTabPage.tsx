import {useState} from 'react';
import {ArrowRight,Search,Globe2,BookOpen,Code2,FlaskConical,Cpu,Database,FileText,ArrowUpRight,Plus,Command,Gauge,HelpCircle} from 'lucide-react';
import {Skeleton} from './ui/Primitives';
type Item={title:string;url:string;accent:string;icon:string};
const favorites:Item[]=[
 {title:'GitHub',url:'https://github.com',accent:'navy',icon:'GH'},
 {title:'MDN Web Docs',url:'https://developer.mozilla.org',accent:'blue',icon:'M'},
 {title:'Stack Overflow',url:'https://stackoverflow.com',accent:'amber',icon:'SO'},
 {title:'Wikipedia',url:'https://wikipedia.org',accent:'slate',icon:'W'},
 {title:'Excalidraw',url:'https://excalidraw.com',accent:'purple',icon:'EX'},
 {title:'Can I use',url:'https://caniuse.com',accent:'teal',icon:'CSS'}
];
const tools=[{name:'Network X-Ray',desc:'Inspect every request',icon:<Globe2 size={19}/>,id:'network'},
{name:'Page Performance',desc:'Understand site loading',icon:<Gauge size={19}/>,id:'performance'},
{name:'Experiments',desc:'Test network conditions',icon:<FlaskConical size={19}/>,id:'experiments'},
{name:'OS Explorer',desc:'Scheduling and paging',icon:<Cpu size={19}/>,id:'os'},
{name:'SQL Laboratory',desc:'Explore query plans',icon:<Database size={19}/>,id:'sql'},
{name:'Workspace',desc:'Saved engineering notes',icon:<FileText size={19}/>,id:'workspace'}];
export function NewTabPage({navigate,openPanel,ready,bookmarks}:{
 navigate:(url:string)=>void;openPanel:(name:string)=>void;ready:boolean;bookmarks:{title:string;url:string}[];
}){
 const [search,setSearch]=useState('');
 const tiles=bookmarks.length?bookmarks.slice(0,6).map((x,i)=>({...x,accent:['navy','blue','amber','slate','purple','teal'][i],icon:x.title.slice(0,2).toUpperCase()})):favorites;
 return <main className="newtab" aria-label="Layer One new tab">
   <div className="newtab-bg"/>
   <div className="newtab-layout">
     <div className="newtab-topline"><div className="eyebrow"><span className="eyebrow-dot"/> YOUR ENGINEERING BROWSER</div><button className="newtab-hint newtab-help" onClick={()=>openPanel('learn')}><HelpCircle size={14}/> First time? Take a tour</button></div>
     <div className="newtab-hero"><div className="newtab-monogram">L<span>1</span></div><h1>A better way to <em>explore.</em></h1><p>Explore the web. Understand the systems behind it.</p></div>
     <form className="newtab-search" onSubmit={event=>{event.preventDefault();if(search.trim())navigate(search);}}>
       <Search size={20}/><input aria-label="Search the web" placeholder="Search the web or enter an address" value={search} onChange={e=>setSearch(e.target.value)}/>
       <kbd>↵</kbd><button type="submit" aria-label="Search"><ArrowRight size={19}/></button>
     </form>
     <section className="newtab-group"><div className="newtab-sectiontitle"><div><h2>Quick access</h2><p>{bookmarks.length?'Your recently saved sites':'Useful places for building and learning'}</p></div><span><BookOpen size={14}/> FAVORITES</span></div>
       <div className="newtab-sites">{!ready?Array.from({length:6},(_,i)=><div className="newtab-site skeleton-site" key={i}><Skeleton height={47} width={47}/><Skeleton height={12} width={76}/></div>):
         tiles.map((site,i)=><button key={site.url+i} className="newtab-site" onClick={()=>navigate(site.url)}>
           <span className={'site-icon '+site.accent}>{site.icon}</span><strong>{site.title}</strong><span className="site-arrow"><ArrowUpRight size={13}/></span>
         </button>)}</div>
     </section>
     <section className="newtab-group tool-section"><div className="newtab-sectiontitle"><div><h2>Engineer workspace</h2><p>Your tools, one click away</p></div><span><Code2 size={14}/> WORKBENCH</span></div>
       <div className="newtab-tools">{!ready?Array.from({length:5},(_,i)=><div className="newtab-tool" key={i}><Skeleton height={36} width={36}/><div><Skeleton height={12} width={86}/><Skeleton height={10} width={110}/></div></div>):
         tools.map(tool=><button className="newtab-tool" key={tool.id} onClick={()=>openPanel(tool.id)}>
           <span className="newtab-tool-icon">{tool.icon}</span><span><strong>{tool.name}</strong><small>{tool.desc}</small></span><ArrowUpRight size={15} className="tool-arrow"/>
         </button>)}</div>
     </section>
     <div className="newtab-footer"><span><Plus size={13}/> Built for engineers, not just browsing</span><span>Chromium engine · Local-first tools</span></div>
   </div>
 </main>;
}
