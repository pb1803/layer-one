import {useEffect,useMemo,useState} from 'react';
import {Search,Globe2,History,Bookmark,Command,ArrowUpRight,PanelRight,FlaskConical,Cpu,Database,FileText,Settings2,Plus,RefreshCw} from 'lucide-react';
import {Modal,EmptyState} from './ui/Primitives';
export type CommandItem={id:string;label:string;description:string;icon:React.ReactNode;action:()=>void;shortcut?:string;keywords?:string};
type Visit={url:string;title:string};type Mark={url:string;title:string};
export function CommandMenu({open,onOpenChange,onCommand,onNavigate,history,bookmarks}:{
 open:boolean;onOpenChange:(open:boolean)=>void;onCommand:(command:string,payload?:Record<string,unknown>)=>void;
 onNavigate:(url:string)=>void;history:Visit[];bookmarks:Mark[];
}){
 const [query,setQuery]=useState('');const [selected,setSelected]=useState(0);
 useEffect(()=>{if(open){setQuery('');setSelected(0);}},[open]);
 const commands:CommandItem[]=[
   {id:'new',label:'New tab',description:'Open a clean workspace',icon:<Plus size={16}/>,action:()=>onCommand('new-tab'),shortcut:'Ctrl T'},
   {id:'reopen',label:'Reopen closed tab',description:'Restore the last closed webpage',icon:<RefreshCw size={16}/>,action:()=>onCommand('reopen-closed-tab'),shortcut:'Ctrl Shift T'},
   {id:'refresh',label:'Reload active tab',description:'Refresh the current page',icon:<RefreshCw size={16}/>,action:()=>onCommand('reload'),shortcut:'Ctrl R'},
   {id:'network',label:'Network X-Ray',description:'Inspect live Chromium requests',icon:<PanelRight size={16}/>,action:()=>onCommand('open-panel',{name:'network'})},
   {id:'performance',label:'Page Performance',description:'Find what makes a website load slowly',icon:<Globe2 size={16}/>,action:()=>onCommand('open-panel',{name:'performance'})},
   {id:'experiments',label:'Network experiments',description:'Test caching and network performance',icon:<FlaskConical size={16}/>,action:()=>onCommand('open-panel',{name:'experiments'})},
   {id:'os',label:'OS Explorer',description:'CPU scheduling and paging simulations',icon:<Cpu size={16}/>,action:()=>onCommand('open-panel',{name:'os'})},
   {id:'sql',label:'SQL Laboratory',description:'Queries, query plans and indexing',icon:<Database size={16}/>,action:()=>onCommand('open-panel',{name:'sql'})},
   {id:'workspace',label:'Engineering Workspace',description:'Saved technical reports',icon:<FileText size={16}/>,action:()=>onCommand('open-panel',{name:'workspace'})},
   {id:'bookmarks',label:'Bookmarks',description:'Your saved webpages',icon:<Bookmark size={16}/>,action:()=>onCommand('open-panel',{name:'bookmarks'})},
   {id:'history',label:'History',description:'Recently visited websites',icon:<History size={16}/>,action:()=>onCommand('open-panel',{name:'history'})},
   {id:'settings',label:'Browser settings',description:'Personalize Layer One',icon:<Settings2 size={16}/>,action:()=>onCommand('open-panel',{name:'settings'})},
   {id:'learn',label:'Help and getting started',description:'Step-by-step guides for every engineering tool',icon:<Command size={16}/>,action:()=>onCommand('open-panel',{name:'learn'})}
 ];
 const choices=useMemo(()=>{
   const q=query.trim().toLowerCase();
   const items=[...commands,...bookmarks.slice(0,25).map((b,i):CommandItem=>({id:'mark'+i,label:b.title,description:b.url,icon:<Bookmark size={16}/>,action:()=>onNavigate(b.url),keywords:b.url})),...history.slice(0,40).map((h,i):CommandItem=>({id:'history'+i,label:h.title,description:h.url,icon:<Globe2 size={16}/>,action:()=>onNavigate(h.url),keywords:h.url}))];
   return (q?items.filter(item=>(item.label+' '+item.description+' '+(item.keywords||'')).toLowerCase().includes(q)):items.slice(0,14)).slice(0,15);
 },[query,history,bookmarks]);
 const searchAction=()=>{const value=query.trim();if(value)onNavigate(value);onOpenChange(false);};
 const doAction=(item:CommandItem)=>{item.action();onOpenChange(false);};
 return <Modal open={open} onOpenChange={onOpenChange} title="Quick commands" description="Search your tabs, browse history, or open an engineering tool.">
   <div className="cmd-search"><Search size={20}/><input autoFocus value={query} onChange={e=>{setQuery(e.target.value);setSelected(0);}} placeholder="Search commands, pages, or type a URL" onKeyDown={e=>{
     if(e.key==='ArrowDown'){e.preventDefault();setSelected(Math.min(choices.length,selected+1));}
     if(e.key==='ArrowUp'){e.preventDefault();setSelected(Math.max(0,selected-1));}
     if(e.key==='Enter'){e.preventDefault();if(selected<choices.length)doAction(choices[selected]);else searchAction();}
   }}/><kbd>ESC</kbd></div>
   <div className="cmd-list">{choices.map((item,i)=><button key={item.id} className={'cmd-item '+(selected===i?'selected':'')} onMouseEnter={()=>setSelected(i)} onClick={()=>doAction(item)}>
     <span className="cmd-icon">{item.icon}</span><span className="cmd-content"><strong>{item.label}</strong><small>{item.description}</small></span>{item.shortcut&&<kbd>{item.shortcut}</kbd>}<ArrowUpRight size={14}/>
   </button>)}
   {query.trim()&&<button className={'cmd-item '+(selected===choices.length?'selected':'')} onClick={searchAction}><span className="cmd-icon"><Globe2 size={16}/></span><span className="cmd-content"><strong>Search the web for “{query}”</strong><small>Open using your default search engine</small></span><ArrowUpRight size={15}/></button>}
   {choices.length===0&&!query.trim()&&<EmptyState icon={<Command size={22}/>} heading="No commands" description="Try typing a website or a keyword."/>}
   </div>
   <div className="cmd-footer"><span><kbd>↑</kbd><kbd>↓</kbd> Move</span><span><kbd>↵</kbd> Select</span><span><Command size={12}/> Ctrl K to open</span></div>
 </Modal>;
}
