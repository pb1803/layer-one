'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {spawnSync}=require('node:child_process');
const path=require('node:path');
const fs=require('node:fs');
test('original Layer One icon generator creates valid PNG and Windows ICO',()=>{
 const result=spawnSync(process.execPath,[path.join(__dirname,'../scripts/generate-icons.cjs')],{encoding:'utf8'});
 assert.equal(result.status,0,result.stderr);
 const png=fs.readFileSync(path.join(__dirname,'../build/icon.png'));
 const ico=fs.readFileSync(path.join(__dirname,'../build/icon.ico'));
 assert.equal(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
 assert.equal(png.readUInt32BE(16),256);
 assert.equal(png.readUInt32BE(20),256);
 assert.equal(ico.readUInt16LE(2),1);
 assert.equal(ico.readUInt16LE(4),1);
 assert.equal(ico.readUInt32LE(14),png.length);
 assert.equal(ico.subarray(22,30).toString('hex'),'89504e470d0a1a0a');
});
