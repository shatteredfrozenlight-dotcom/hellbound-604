// packs raw pixels so a phone's graphics chip can read them without unpacking: node pack.mjs <folder with ktx2-encoder> in.rgba w h colour|relief out.ktx2
import fs from 'node:fs';import {pathToFileURL} from 'node:url';
const [,,MO,i,w,h,kind,o]=process.argv;const {encodeToKTX2}=await import(pathToFileURL(MO+'/node_modules/ktx2-encoder/dist/node/index.js'));const c=kind=='colour';
fs.writeFileSync(o,await encodeToKTX2(new Uint8Array(fs.readFileSync(i)),{isUASTC:false,qualityLevel:c?225:kind=='guns'?120:200,compressionLevel:2,generateMipmap:true,isPerceptual:c,isSetKTX2SRGBTransferFunc:c,isKTX2File:true,isYFlip:false,imageDecoder:async data=>({data,width:+w,height:+h})}));
