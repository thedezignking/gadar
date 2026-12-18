import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';import ts from 'typescript';import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);const module={exports:{}};vm.runInNewContext(ts.transpileModule(fs.readFileSync('src/lib/attendees/model.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{exports:module.exports,module});
const {csvCell,parseQR}=module.exports;
for(const value of ['=SUM(A1:A2)',' +cmd','-1','@formula','\ttext','\rtext'])assert.ok(csvCell(value).startsWith('"\''));
assert.equal(csvCell('A "quoted", name'),'"A ""quoted"", name"');
assert.equal(parseQR('https://example.com'),null);
const qr={id:'11111111-1111-4111-8111-111111111111',barcode:'11111111-1111-4111-8111-11111111111122222222-2222-4222-8222-222222222222'};
assert.equal(parseQR('gadar:ticket:'+qr.id+':'+qr.barcode).ticket,qr.id);
const QRCode=require('qrcode'),jsQR=require('jsqr');const code=QRCode.create('gadar:ticket:'+qr.id+':'+qr.barcode,{errorCorrectionLevel:'M'}),scale=8,size=(code.modules.size+8)*scale,pixels=new Uint8ClampedArray(size*size*4);
for(let y=0;y<size;y++)for(let x=0;x<size;x++){const mx=Math.floor(x/scale)-4,my=Math.floor(y/scale)-4,black=mx>=0&&my>=0&&mx<code.modules.size&&my<code.modules.size&&code.modules.get(my,mx);const i=(y*size+x)*4;pixels[i]=pixels[i+1]=pixels[i+2]=black?0:255;pixels[i+3]=255;}
assert.equal(jsQR(pixels,size,size).data,'gadar:ticket:'+qr.id+':'+qr.barcode);
console.log('CSV formula protection, QR format validation and real encoder/decoder roundtrip passed.');
