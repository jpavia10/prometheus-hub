// node tools/fort/pack-gemini.cjs /path/to/approved/exports
// sharp 0.35.6. Source names and digests are an allowlist. Never scan an
// unreviewed Drive folder, embed source metadata or replace a master.
const fs=require('node:fs'), path=require('node:path'), crypto=require('node:crypto');
const sharp=require('sharp');
const dir=process.argv[2], out=path.resolve(__dirname,'../../pillars/mythos/fort/art/gemini');
const list=require('./gemini-sources.json');
const read=name=>{
 const data=fs.readFileSync(path.join(dir,name+'.png'));
 if(crypto.createHash('sha256').update(data).digest('hex')!==list[name]) throw Error('Unreviewed source '+name);
 return sharp(data);
};
const dest=name=>path.join(out,name+'.webp');
async function pack(){
 fs.mkdirSync(out,{recursive:true});
 const groups={},width=540,height=320,background='#24221d';
 for(let g=1;g<=62;g++){
  const names=Object.keys(list).filter(n=>n.startsWith('GA-'+g+'_'));
  if(!names.length)throw Error('Missing group '+g);
  groups[g]=names.map(n=>n.slice(n.indexOf('_')+1));
  for(let i=0;i<names.length;i+=9){
   const panels=[];
   for(const [j,n] of names.slice(i,i+9).entries()){
    const input=await read(n).resize(width,height,{fit:'contain',background}).png().toBuffer();
    panels.push({input,left:j%3*width,top:Math.floor(j/3)*height});
   }
   const rows=Math.ceil(panels.length/3);
   await sharp({create:{width:width*3,height:height*rows,channels:3,background}})
    .composite(panels).webp({quality:81,effort:5}).toFile(dest(g+'-'+i/9));
  }
 }
 // Separate hot UI textures. No gallery atlas needed for the HUD or boot.
 for(const [name,w] of Object.entries({'59_title':1600,'59_title_phone':800,'56_dust':1024,
   '56_campfire':1024,'50_11':480,'31_1':448,'31_3':448,'31_4':448,'61_harvest':800})){
  await read('GA-'+name).resize(w).webp({quality:86}).toFile(dest(name));
 }
 fs.writeFileSync(path.join(out,'index.json'),JSON.stringify(groups,null,1)+'\n');
}
pack().catch(err=>{console.error(err);process.exitCode=1});
