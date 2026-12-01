const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
global.decodePlusCode = require('../js/plus-code.js').decodePlusCode;
const { parseTxt } = require('../js/data.js');
const root = path.join(__dirname,'..');
const sources = require('../data/sources.json');
const records=[], ignored=[], files=[];
for (const source of sources) {
  const data=fs.readFileSync(path.join(root,'data/original',source.file));
  const parsed=parseTxt(data.toString('utf8'),source);
  records.push(...parsed.records);
  ignored.push(...parsed.ignored.map(r=>({...r,file:source.file})));
  files.push({file:source.file,gitBlobSha:crypto.createHash('sha1').update('blob '+data.length+'\0').update(data).digest('hex'),records:parsed.records.length,mappable:parsed.records.filter(r=>r.lat!==undefined).length});
}
const byName=new Map();
for(const r of records.filter(r=>r.lat!==undefined)) {
  const key=r.name.replace(/\s+/g,'');
  if(!byName.has(key)) byName.set(key,[]);
  byName.get(key).push(r);
}
const conflicts=[...byName].filter(([name,rows])=>new Set(rows.map(r=>r.lat.toFixed(4)+','+r.lng.toFixed(4))).size>1).map(([name,rows])=>({name,locations:rows.map(r=>({sourceFile:r.sourceFile,line:r.sourceLine,locationText:r.locationText,lat:r.lat,lng:r.lng}))}));
const report={files,total:records.length,mappable:records.filter(r=>r.lat!==undefined).length,uniquePins:new Set(records.filter(r=>r.lat!==undefined).map(r=>r.lat+','+r.lng)).size,excluded:records.filter(r=>r.lat===undefined),ignored,conflicts};
fs.mkdirSync(path.join(root,'docs'),{recursive:true});
fs.writeFileSync(path.join(root,'docs/data-audit.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({files:report.files,total:report.total,mappable:report.mappable,uniquePins:report.uniquePins,excluded:report.excluded.length,ignored:report.ignored,conflictingNames:conflicts.map(r=>r.name)},null,2));
