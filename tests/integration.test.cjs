const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');
const root = path.join(__dirname,'..');
const read = p => fs.readFileSync(path.join(root,p),'utf8');
global.decodePlusCode = require('../js/plus-code.js').decodePlusCode;
const data = require('../js/data.js');
const sources = require('../data/sources.json');
const records = sources.flatMap(s=>data.parseTxt(read('data/original/'+s.file),s).records);

test('11 original TXT files match the exact GitHub blob hashes', () => {
  const manifest = require('../docs/source-manifest.json');
  for (const s of sources) {
    const bytes=fs.readFileSync(path.join(root,'data/original',s.file));
    const sha=crypto.createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
    assert.equal(sha,manifest.files.find(f=>f.ref==='feature/stores' && f.path===s.file).sha);
  }
  assert.equal(sources.length,11);
});
test('Plus Code centers, short codes, explicit coordinates, placeholder and region rejection',()=>{
  const a=data.resolveLocation('8R2Q+PC 안산시 경기도');
  assert.ok(Math.abs(a.lat-37.3018125)<1e-9);
  assert.ok(Math.abs(a.lng-126.8385625)<1e-9);
  assert.equal(data.resolveLocation('8Q988R2Q+PC').lat,a.lat);
  assert.equal(data.resolveLocation('8R2Q+PC').lng,a.lng);
  assert.equal(data.resolveLocation('37.306500, 126.850417').lat,37.3065);
  for(const input of ['8Q987RWP+XX','8Q987RWP+XX2','H288+PR 서울특별시','8X2M+7J 수원시 경기도','07082508345','91.000, 126.000','INVALID','']) assert.equal(data.resolveLocation(input).lat,undefined,input);
});
test('424 records retained with multiline benefits; only headings ignored',()=>{
  assert.equal(records.length,424);
  assert.equal(records.filter(r=>r.lat!==undefined).length,350);
  const pork=records.find(r=>r.name==='돼지우리' && r.orgName==='공학대학');
  assert.match(pork.benefit,/냉면 주문 시 500원 할인/);
  assert.match(pork.benefit,/소주 500원 할인/);
  assert.ok(pork.lat);
  assert.match(records.find(r=>r.name==='YBM').benefit,/토플/);
  for(const s of sources) for(const row of data.parseTxt(read('data/original/'+s.file),s).ignored) assert.match(row.text,/^(?:.*대학|LIONS칼리지|1\. 총학생회|식당|카페|주류|기타)$/);
  assert.ok(records.every(r=>!r.period && !r.condition));
});
test('all local HTML asset and link paths resolve under GitHub Pages subpath',()=>{
  for(const file of ['index.html','partners.html']) for(const m of read(file).matchAll(/(?:src|href)="(\.\/[^"#]+)"/g)) assert.ok(fs.existsSync(path.join(root,m[1])),m[1]);
  assert.match(read('index.html'),/href="\.\/partners.html"/);
  assert.match(read('partners.html'),/href="\.\/index.html"/);
  assert.equal((read('js/app.js').match(/function initMap\(/g)||[]).length,1);
  assert.doesNotMatch(read('index.html'),/stores\.csv|papaparse/);
});
test('latest final information page retains its complete script and design',()=>{
  const source=require('../docs/board-source.json');
  const html=read('partners.html');
  for(const tag of ['script','style']) {
    const body=html.match(new RegExp('<'+tag+'>([\\s\\S]*?)</'+tag+'>'))[1];
    assert.equal(crypto.createHash('sha256').update(body).digest('hex'),source[tag+'Sha256']);
  }
  const data=JSON.parse(html.match(/const partnersData = (\[[\s\S]*?\]);/)[1]);
  assert.equal(data.length,416);
  assert.equal(new Set(data.map(r=>r.orgType)).size,11);
  new vm.Script(html.match(/<script>([\s\S]*?)<\/script>/)[1]);
});
test('final board renders organization filters, search and empty results',()=>{
  const elements=new Map();
  const make=()=>({value:'',innerHTML:'',textContent:'',addEventListener(){},classList:{toggle(){},add(){},remove(){}}});
  const context={document:{getElementById:id=>{if(!elements.has(id)) elements.set(id,make());return elements.get(id);},querySelectorAll:()=>[]}};
  vm.createContext(context);
  vm.runInContext(read('partners.html').match(/<script>([\s\S]*?)<\/script>/)[1],context);
  assert.match(elements.get('result-count').innerHTML,/>42</);
  vm.runInContext("selectedOrg='디자인대학'; renderArticles()",context);
  assert.match(elements.get('result-count').innerHTML,/>6</);
  elements.get('search-input').value='마라미방';
  vm.runInContext('renderArticles()',context);
  assert.match(elements.get('result-count').innerHTML,/>1</);
  elements.get('search-input').value='존재하지않는검색어';
  vm.runInContext('renderArticles()',context);
  assert.match(elements.get('article-list').innerHTML,/해당 조건의 제휴 정보가 없습니다/);
});

function environment() {
  const elements=new Map();
  const make=()=>({value:'ALL',disabled:false,innerHTML:'',textContent:'',children:[],listeners:{},appendChild(c){this.children.push(c);},addEventListener(k,f){this.listeners[k]=f;}});
  for(const id of ['main-category','sub-category','map','status','location-status']) elements.set(id,make());
  const markers=[],maps=[],events={},geo={watches:0,cleared:[],watchPosition(ok,error,opts){this.watches++;this.ok=ok;this.error=error;return 7;},clearWatch(id){this.cleared.push(id);}};
  class MapMock { constructor(el,opts){this.opts=opts;maps.push(this);} }
  class InfoWindow {close(){} setContent(content){this.content=content;} open(opts){this.opened=opts;}}
  class Marker {constructor(opts){Object.assign(this,opts);this.listeners={};markers.push(this);}addEventListener(k,f){this.listeners[k]=f;}}
  const context={console,document:{getElementById:id=>elements.get(id),createElement:make},CampusData:{loadAll:async()=>({records})},navigator:{geolocation:geo},google:{maps:{importLibrary:async name=>name==='maps'?{Map:MapMock,InfoWindow}:{AdvancedMarkerElement:Marker,PinElement:class{constructor(opts){Object.assign(this,opts);}}}}},CAMPUS_CONFIG:{mapId:'DEMO_MAP_ID'},isSecureContext:true,addEventListener:(k,f)=>events[k]=f};
  context.window=context;vm.createContext(context);vm.runInContext(read('js/app.js'),context);
  return {context,elements,markers,maps,events,geo,run:s=>vm.runInContext(s,context)};
}
test('map bootstrap, all pins, filters, overlapping locations, safe card contents and single init',async()=>{
  const e=environment();await e.context.initMap();await e.context.initMap();
  assert.equal(e.maps.length,1);
  assert.equal(e.run('currentMarkers.length'),new Set(records.filter(r=>r.lat!==undefined).map(r=>r.lat+','+r.lng)).size);
  const first=e.run('currentMarkers[0]');first.listeners['gmp-click']();
  assert.match(e.run('currentInfoWindow.content'),/제휴 혜택/);
  assert.equal(e.run('escapeHtml("<script>")'),'&lt;script&gt;');
  e.elements.get('main-category').value='단과대';e.elements.get('main-category').listeners.change();
  assert.ok(e.elements.get('sub-category').children.some(o=>o.value==='첨단융합대학'));
  e.elements.get('sub-category').value='디자인대학';e.elements.get('sub-category').listeners.change();
  assert.equal(e.run('currentMarkers.length'),15);
  e.elements.get('sub-category').value='첨단융합대학';e.elements.get('sub-category').listeners.change();
  assert.equal(e.run('currentMarkers.length'),0);
  assert.equal(first.map,null);
});
test('location updates, denied permission, cleanup and back-forward restore',async()=>{
  const e=environment();await e.context.initMap();assert.equal(e.geo.watches,1);
  e.geo.ok({coords:{latitude:37.3,longitude:126.8}});
  assert.equal(e.run('userMarker.position.lat'),37.3);
  e.geo.ok({coords:{latitude:37.4,longitude:126.9}});
  assert.equal(e.run('userMarker.position.lat'),37.4);
  e.geo.error({code:1});assert.match(e.elements.get('location-status').textContent,/거부/);
  assert.equal(e.run('userMarker.map'),null);
  e.events.pagehide();assert.deepEqual(e.geo.cleared,[7]);
  e.events.pageshow({persisted:true});assert.equal(e.geo.watches,2);
});
test('TXT load failure is visible and does not start location tracking',async()=>{
  const e=environment();e.context.CampusData.loadAll=async()=>{throw Error('test missing TXT');};
  await e.context.initMap();assert.match(e.elements.get('status').textContent,/test missing TXT/);assert.equal(e.geo.watches,0);
});
