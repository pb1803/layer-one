'use strict';
/**
 * Harden remote Chromium views: no privileged schemes, Node, IPC preload,
 * unrequested camera/microphone/geolocation/device access, or remote popups.
 */
const BLOCKED_PROTOCOLS=new Set(['file:','javascript:','data:','chrome:','devtools:','about:','blob:','ftp:','ws:','wss:']);
function safeWebUrl(raw){
  if(typeof raw!=='string'||raw.length>4096)return false;
  try{
    const u=new URL(raw);
    return (u.protocol==='http:'||u.protocol==='https:') &&
      !u.username&&!u.password && Boolean(u.hostname);
  }catch{return false;}
}
function sanitizeDestination(raw){
  if(!safeWebUrl(raw))return null;
  return new URL(raw).toString();
}
function installSessionGuards(ses){
  // Browser features requiring special consent are intentionally unavailable
  // in the alpha; future permission UI may ask the user per origin.
  ses.setPermissionRequestHandler((_webContents,_permission,callback)=>callback(false));
  ses.setPermissionCheckHandler(()=>false);
  if(typeof ses.setDevicePermissionHandler==='function')ses.setDevicePermissionHandler(()=>false);
}
function guardRemoteView(contents,onAllowedPopup){
  contents.setWindowOpenHandler(({url})=>{
    const target=sanitizeDestination(url);
    if(target)onAllowedPopup(target);
    return {action:'deny'};
  });
  const enforce=(event,target)=>{
    if(!safeWebUrl(target))event.preventDefault();
  };
  contents.on('will-navigate',enforce);
  contents.on('will-redirect',enforce);
  contents.on('will-frame-navigate',(event,details)=>{
    // Guard the main frame only. Subframes may use sandboxed about:blank
    // and blob: URLs during normal page operation.
    if(details?.isMainFrame && !safeWebUrl(details.url))event.preventDefault();
  });
}
module.exports={safeWebUrl,sanitizeDestination,installSessionGuards,guardRemoteView,BLOCKED_PROTOCOLS};
