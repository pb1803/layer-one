'use strict';
const fs = require('node:fs');
const path = require('node:path');

/*
 * A real SQLite database powered by sql.js (SQLite compiled to WebAssembly).
 * No native node-gyp compilation is necessary. Disk writes are atomic, and
 * all mutations stay local to the user's Electron application-data directory.
 */
async function createStore(directory) {
  fs.mkdirSync(directory, { recursive: true });
  const filename = path.join(directory, 'layer-one.sqlite');
  const initSqlJs = require('sql.js');
  const sql = await initSqlJs({
    locateFile: file => path.join(path.dirname(require.resolve('sql.js/dist/sql-wasm.js')), file)
  });
  const db = fs.existsSync(filename)
    ? new sql.Database(new Uint8Array(fs.readFileSync(filename)))
    : new sql.Database();
  db.run('CREATE TABLE IF NOT EXISTS bookmarks (url TEXT PRIMARY KEY, title TEXT NOT NULL, added_at INTEGER NOT NULL)');
  db.run('CREATE TABLE IF NOT EXISTS visits (id INTEGER PRIMARY KEY AUTOINCREMENT, url TEXT NOT NULL, title TEXT NOT NULL, visited_at INTEGER NOT NULL)');
  db.run('CREATE TABLE IF NOT EXISTS downloads (id INTEGER PRIMARY KEY AUTOINCREMENT, filename TEXT NOT NULL, url TEXT NOT NULL, state TEXT NOT NULL, recorded_at INTEGER NOT NULL)');
  db.run('CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL)');
  db.run('CREATE TABLE IF NOT EXISTS experiments (id INTEGER PRIMARY KEY AUTOINCREMENT, payload TEXT NOT NULL, created_at INTEGER NOT NULL)');
  db.run('CREATE TABLE IF NOT EXISTS reports (id INTEGER PRIMARY KEY AUTOINCREMENT, kind TEXT NOT NULL, payload TEXT NOT NULL, created_at INTEGER NOT NULL)');
  let dirty = false;
  const readCache = new Map();
  let lastSessionJson = null;
  let timer = null;
  function flush() {
    if (timer) clearTimeout(timer);
    timer = null;
    if (!dirty) return;
    const temp = filename + '.tmp';
    fs.writeFileSync(temp, Buffer.from(db.export()), { mode: 0o600 });
    fs.renameSync(temp, filename);
    dirty = false;
  }
  function changed() {
    dirty = true;
    if (timer) clearTimeout(timer);
    timer = setTimeout(flush, 1800);
  }
  function query(statement, params = []) {
    const stmt = db.prepare(statement);
    try {
      stmt.bind(params);
      const results = [];
      while (stmt.step()) results.push(stmt.getAsObject());
      return results;
    } finally { stmt.free(); }
  }
  function cached(name, getter) {
    if (!readCache.has(name)) readCache.set(name,getter());
    return readCache.get(name);
  }
  function invalidate(name) { readCache.delete(name); }
  function execute(statement, params = []) {
    db.run(statement, params);
    changed();
  }
  return {
    bookmarks: () => cached('bookmarks',()=>query('SELECT url,title,added_at FROM bookmarks ORDER BY added_at DESC LIMIT 500')),
    history: () => cached('history',()=>query('SELECT id,url,title,visited_at FROM visits ORDER BY id DESC LIMIT 150')),
    downloads: () => cached('downloads',()=>query('SELECT id,filename,url,state,recorded_at FROM downloads ORDER BY id DESC LIMIT 100')),
    addBookmark(url, title) {
      execute('INSERT OR REPLACE INTO bookmarks(url,title,added_at) VALUES(?,?,?)', [url, String(title).slice(0, 200), Date.now()]);
      invalidate('bookmarks');
    },
    deleteBookmark(url) { execute('DELETE FROM bookmarks WHERE url=?', [url]); invalidate('bookmarks'); },
    visit(url, title) {
      if (!/^https?:\/\//.test(url)) return;
      execute('INSERT INTO visits(url,title,visited_at) VALUES(?,?,?)', [url, String(title).slice(0, 200), Date.now()]);
      execute('DELETE FROM visits WHERE id NOT IN (SELECT id FROM visits ORDER BY id DESC LIMIT 2000)');
      invalidate('history');
    },
    clearHistory() { execute('DELETE FROM visits'); invalidate('history'); },
    download(filename, url, state) {
      execute('INSERT INTO downloads(filename,url,state,recorded_at) VALUES(?,?,?,?)',
        [String(filename).slice(0, 255), String(url).slice(0, 2048), String(state), Date.now()]);
      invalidate('downloads');
    },
    experiments(){
      return cached('experiments',()=>query('SELECT payload FROM experiments ORDER BY id DESC LIMIT 20')
        .flatMap(row=>{try{return [JSON.parse(row.payload)];}catch{return [];}}));
    },
    saveExperiment(result){
      execute('INSERT INTO experiments(payload,created_at) VALUES(?,?)',[JSON.stringify(result),Date.now()]);
      execute('DELETE FROM experiments WHERE id NOT IN (SELECT id FROM experiments ORDER BY id DESC LIMIT 20)');
      invalidate('experiments');
    },
    clearExperiments(){execute('DELETE FROM experiments');invalidate('experiments');},
    reports(){
      return cached('reports',()=>query('SELECT id, payload FROM reports ORDER BY id DESC LIMIT 100').flatMap(row=>{
        try{return [{id:row.id,...JSON.parse(row.payload)}];}catch{return [];}
      }));
    },
    saveReport(report){
      execute('INSERT INTO reports(kind,payload,created_at) VALUES(?,?,?)',[report.kind,JSON.stringify(report),report.createdAt]);
      execute('DELETE FROM reports WHERE id NOT IN (SELECT id FROM reports ORDER BY id DESC LIMIT 100)');
      invalidate('reports');
    },
    deleteReport(id){execute('DELETE FROM reports WHERE id=?',[id]);invalidate('reports');},
    getSiteRules(){
      try{
        const row=query("SELECT value FROM settings WHERE key='siteProtections'")[0];
        return row?JSON.parse(row.value):{};
      }catch{return {};}
    },
    saveSiteRules(value){
      execute("INSERT OR REPLACE INTO settings(key,value) VALUES('siteProtections',?)",[JSON.stringify(value)]);
    },
    getPreferences(){
      try{
        const row=query("SELECT value FROM settings WHERE key='preferences'")[0];
        return row?JSON.parse(row.value):null;
      }catch{return null;}
    },
    savePreferences(value){
      execute("INSERT OR REPLACE INTO settings(key,value) VALUES('preferences',?)",[JSON.stringify(value)]);
    },
    getSession() {
      try {
        const row = query("SELECT value FROM settings WHERE key='session'")[0];
        return row ? JSON.parse(row.value) : null;
      } catch { return null; }
    },
    saveSession(tabs, activeIndex) {
      const session = {
        tabs: tabs.filter(tab => /^https?:\/\//.test(tab.url)).slice(0, 20).map(tab => tab.url),
        activeIndex: Math.max(0, Number(activeIndex) || 0)
      };
      const serialized=JSON.stringify(session);
      if(serialized===lastSessionJson)return;
      lastSessionJson=serialized;
      execute("INSERT OR REPLACE INTO settings(key,value) VALUES('session',?)", [serialized]);
    },
    flush
  };
}
module.exports = { createStore };
