'use strict';
// Deliberately small, explicit browser-learning protection list.
// This is not an EasyList engine or a Brave Shields equivalent.
const KNOWN_TRACKER_HOSTS=Object.freeze([
 'google-analytics.com','googletagmanager.com','doubleclick.net',
 'facebook.net','hotjar.com','scorecardresearch.com',
 'segment.io','mixpanel.com','amplitude.com','clarity.ms',
 'connect.facebook.net','analytics.twitter.com'
]);
function hostOf(raw){
 try{
  const url=new URL(String(raw||''));
  if(!['http:','https:'].includes(url.protocol))return null;
  return url.hostname.toLowerCase();
 }catch{return null;}
}
function matchesDomain(host,domain){return host===domain||host.endsWith('.'+domain);}
function isKnownTracker(url){
 const host=hostOf(url);
 return Boolean(host&&KNOWN_TRACKER_HOSTS.some(domain=>matchesDomain(host,domain)));
}
function isThirdParty(url,pageUrl){
 const host=hostOf(url), page=hostOf(pageUrl);
 if(!host||!page)return false;
 if(matchesDomain(host,page)||matchesDomain(page,host))return false;
 return true;
}
function shouldBlockTracker({url,pageUrl,resourceType,enabled}){
 if(!enabled||resourceType==='mainFrame'||resourceType==='main-frame')return false;
 return isKnownTracker(url)&&isThirdParty(url,pageUrl);
}
function normalizeRules(raw){
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return {};
 const out={};
 for(const [host,value] of Object.entries(raw).slice(0,250)){
  if(typeof host==='string'&&host.length<250&&/^[a-z0-9.-]+$/.test(host)&&typeof value==='boolean'&&value)out[host]=true;
 }
 return out;
}
module.exports={KNOWN_TRACKER_HOSTS,hostOf,isKnownTracker,isThirdParty,shouldBlockTracker,normalizeRules};
