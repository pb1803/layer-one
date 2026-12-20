'use strict';
const ALLOWED_THEMES = new Set(['light','dark','system']);
const ALLOWED_ENGINES = new Set(['google','duckduckgo','bing']);
const DEFAULT_PREFS=Object.freeze({theme:'light',searchEngine:'google',restoreTabs:true,showBookmarksBar:false,showEngineeringRail:true,compactTabs:false,zoomFactor:1});
function normalizePreferences(input={}){
  if(!input||typeof input!=='object'||Array.isArray(input))return {...DEFAULT_PREFS};
  const zoom=Number(input.zoomFactor);
  return {
    theme:ALLOWED_THEMES.has(input.theme)?input.theme:DEFAULT_PREFS.theme,
    searchEngine:ALLOWED_ENGINES.has(input.searchEngine)?input.searchEngine:DEFAULT_PREFS.searchEngine,
    restoreTabs:typeof input.restoreTabs==='boolean'?input.restoreTabs:DEFAULT_PREFS.restoreTabs,
    showBookmarksBar:typeof input.showBookmarksBar==='boolean'?input.showBookmarksBar:DEFAULT_PREFS.showBookmarksBar,
    showEngineeringRail:typeof input.showEngineeringRail==='boolean'?input.showEngineeringRail:DEFAULT_PREFS.showEngineeringRail,
    compactTabs:typeof input.compactTabs==='boolean'?input.compactTabs:DEFAULT_PREFS.compactTabs,
    zoomFactor:Number.isFinite(zoom)&&zoom>=0.5&&zoom<=2?Math.round(zoom*100)/100:DEFAULT_PREFS.zoomFactor
  };
}
function searchUrl(query,engine){
  const value=String(query||'').trim();
  if(!value)return null;
  if(engine==='duckduckgo')return 'https://duckduckgo.com/?q='+encodeURIComponent(value);
  if(engine==='bing')return 'https://www.bing.com/search?q='+encodeURIComponent(value);
  return 'https://www.google.com/search?q='+encodeURIComponent(value);
}
function validateTabTitle(title){
 return String(title||'New tab').replace(/[\u0000-\u001f\u007f]/g,'').slice(0,120);
}
module.exports={DEFAULT_PREFS,normalizePreferences,searchUrl,validateTabTitle};
