import type {ReactNode,ButtonHTMLAttributes} from 'react';
import * as Tooltip from '@radix-ui/react-tooltip';
import * as Dialog from '@radix-ui/react-dialog';
import * as Dropdown from '@radix-ui/react-dropdown-menu';
import {X} from 'lucide-react';

export function IconAction({label,children,className='',...props}:ButtonHTMLAttributes<HTMLButtonElement>&{label:string;children:ReactNode}){
  return <Tooltip.Root delayDuration={350}><Tooltip.Trigger asChild>
    <button type="button" className={'ui-icon-action '+className} aria-label={label} {...props}>{children}</button>
  </Tooltip.Trigger><Tooltip.Portal><Tooltip.Content className="ui-tooltip" sideOffset={7}>{label}<Tooltip.Arrow className="ui-tooltip-arrow"/></Tooltip.Content></Tooltip.Portal></Tooltip.Root>;
}
export function Skeleton({className='',width,height}: {className?:string;width?:number|string;height?:number|string}){
 return <span className={'ui-skeleton '+className} style={{width,height}} aria-hidden="true"/>;
}
export function EmptyState({icon,heading,description}: {icon:ReactNode;heading:string;description:string}){
 return <div className="ui-empty"><span className="ui-empty-icon">{icon}</span><strong>{heading}</strong><p>{description}</p></div>;
}
export function Modal({open,onOpenChange,title,description,children}: {open:boolean;onOpenChange:(open:boolean)=>void;title:string;description?:string;children:ReactNode}){
 return <Dialog.Root open={open} onOpenChange={onOpenChange}><Dialog.Portal>
   <Dialog.Overlay className="ui-modal-overlay"/>
   <Dialog.Content className="ui-modal" aria-describedby={description?'modal-description':undefined}>
     <div className="ui-modal-header"><div><Dialog.Title>{title}</Dialog.Title>{description&&<Dialog.Description id="modal-description">{description}</Dialog.Description>}</div>
       <Dialog.Close className="ui-icon-action" aria-label="Close dialog"><X size={17}/></Dialog.Close></div>
     {children}
   </Dialog.Content>
 </Dialog.Portal></Dialog.Root>;
}
export const Menu=Dropdown;
export function SurfaceSection({title,description,children}: {title:string;description?:string;children:ReactNode}){
 return <section className="ui-surface-section"><div className="ui-section-heading"><strong>{title}</strong>{description&&<p>{description}</p>}</div>{children}</section>;
}
export function Toggle({checked,onChange,label,description}: {checked:boolean;onChange:(value:boolean)=>void;label:string;description?:string}){
 return <label className="ui-toggle-row"><span><strong>{label}</strong>{description&&<small>{description}</small>}</span>
   <input type="checkbox" checked={checked} onChange={e=>onChange(e.target.checked)}/><span className="ui-switch" aria-hidden="true"/></label>;
}
