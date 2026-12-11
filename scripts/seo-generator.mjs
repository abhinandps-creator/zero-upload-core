"use strict";

import fs from "node:fs";
import path from "node:path";

const ROOT=process.cwd();
const BASE="https://zeroupload.online";
const catalog=JSON.parse(fs.readFileSync(path.join(ROOT,"tools.json"),"utf8"));
const CATEGORY_PATH={"Image conversion":"image-converters","Image compression":"image-compression","Image resizing":"image-resizing","Image editing":"image-editing","Developer tools":"developer-tools","Calculators":"calculators","Unit conversion":"unit-converters","Data conversion":"data-converters","Text utilities":"text-utilities","Time conversion":"time-converters"};
const esc=s=>String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
const compact=s=>String(s||"").replace(/\s+/g," ").trim();

function findRecord(file){
 const rel=path.relative(ROOT,file).split(path.sep).join("/");
 return catalog.find(x=>rel===x.slug+"/index.html" && x.type!=="hub");
}
function answer(item){
 const known={
 "heic-to-jpg":"Convert a selected HEIC or HEIF still image to JPEG in your browser. Decoding support depends on your browser and the available decoder. JPEG does not preserve transparency, and you should inspect the downloaded image before using it.",
 "sq-ft-to-cents":"Convert square feet to land cents by dividing the area by 435.6. One land cent is 435.6 square feet. This arithmetic conversion does not establish surveyed plot boundaries or legal area.",
 "cm-to-inches":"Convert centimetres to inches by dividing by 2.54. One inch is exactly 2.54 centimetres.",
 "inches-to-cm":"Convert inches to centimetres by multiplying by 2.54. One inch is exactly 2.54 centimetres.",
 "kg-to-lbs":"Convert kilograms to pounds by multiplying by approximately 2.20462262185.",
 "lbs-to-kg":"Convert pounds to kilograms by dividing by approximately 2.20462262185."
 };
 return known[item.slug]||compact(item.description)+" The supported operation runs in your browser; browser support and device resources can affect the result.";
}
function questions(item){
 return [
 ["Is this tool free?","Yes. This ZeroUpload tool is free to use and does not require a ZeroUpload account."],
 ["Is my input uploaded?","The supported operation is handled in your browser. Visiting the site still downloads page assets, and public runtime libraries may make their own requests."],
 ["Can I use it on a phone?","It works on compatible modern mobile browsers. Large images and files can require substantial device memory."],
 ["Are results guaranteed?","No. Browser features, input characteristics and device limits affect results. Check important outputs and keep the original."],
 ["Does it need an account?","No ZeroUpload account is required."]
 ];
}
function related(item){return catalog.filter(x=>x.slug!==item.slug&&x.category===item.category&&x.type!=="hub").slice(0,6);}
function schema(item,canonical){
 const category=item.category;
 const parent=CATEGORY_PATH[category]||"";
 return {"@context":"https://schema.org","@graph":[
  {"@type":"SoftwareApplication","@id":canonical+"#application",name:item.title,applicationCategory:"UtilitiesApplication",operatingSystem:"Modern web browser",isAccessibleForFree:true,offers:{"@type":"Offer",price:"0",priceCurrency:"USD"},description:item.description,url:canonical},
  {"@type":"BreadcrumbList","itemListElement":[{"@type":"ListItem",position:1,name:"Home",item:BASE+"/"},{"@type":"ListItem",position:2,name:category,item:BASE+"/"+parent+"/"},{"@type":"ListItem",position:3,name:item.title,item:canonical}]}
 ]};
}
function head(item){
 const canonical=BASE+"/"+item.slug+"/";
 const title=compact(item.title+" | ZeroUpload").slice(0,59);
 const description=compact(item.description).slice(0,154).replace(/[\s,;:.!?-]+$/,"");
 return [
 "<title>"+esc(title)+"</title>",
 '<meta name="description" content="'+esc(description)+'">',
 '<link rel="canonical" href="'+canonical+'">',
 '<meta property="og:type" content="website">',
 '<meta property="og:title" content="'+esc(title)+'">',
 '<meta property="og:description" content="'+esc(description)+'">',
 '<meta property="og:url" content="'+canonical+'">',
 '<meta name="twitter:card" content="summary">',
 '<meta name="twitter:title" content="'+esc(title)+'">',
 '<meta name="twitter:description" content="'+esc(description)+'">',
 '<script type="application/ld+json">'+JSON.stringify(schema(item,canonical))+'</script>'
 ].join("\n");
}
// Preserve hand-authored tool-page content; never append templated editorial blocks.
function walk(dir){
 let files=[];
 for(const entry of fs.readdirSync(dir,{withFileTypes:true})){
  if([".git",".github","node_modules","scripts"].includes(entry.name))continue;
  const full=path.join(dir,entry.name);
  if(entry.isDirectory())files.push(...walk(full));
  else if(entry.isFile()&&entry.name==="index.html")files.push(full);
 }
 return files;
}
const write=process.argv.includes("--write"),check=process.argv.includes("--check");
if(write===check){console.error("Choose --check or --write");process.exit(2);}
let processed=0,changed=0;
for(const file of walk(ROOT)){
 const item=findRecord(file);if(!item)continue;
 const before=fs.readFileSync(file,"utf8");
 let html=before;
 // Preserve explicitly authored pages with their own verified copy and matching structured data.
 if(html.includes("data-geo-enhancement")){processed++;continue;}
 const metadata=head(item);
 html=html.replace(/<title>[\s\S]*?<\/title>/i,"")
  .replace(/<meta\s+name="description"[^>]*>/i,"")
  .replace(/<link\s+rel="canonical"[^>]*>/i,"")
  .replace(/<meta\s+property="og:type"[^>]*>/i,"")
  .replace(/<meta\s+property="og:title"[^>]*>/i,"")
  .replace(/<meta\s+property="og:description"[^>]*>/i,"")
  .replace(/<meta\s+property="og:url"[^>]*>/i,"")
  .replace(/<meta\s+name="twitter:card"[^>]*>/i,"")
  .replace(/<meta\s+name="twitter:title"[^>]*>/i,"")
  .replace(/<meta\s+name="twitter:description"[^>]*>/i,"")
  .replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/i,"");
 html=html.replace(/<meta charset="[^"]+">/i,m=>m+"\n"+metadata);
   processed++;
 if(html!==before){changed++;if(write)fs.writeFileSync(file,html);}
}
console.log(JSON.stringify({mode:write?"write":"check",processed,changed},null,2));
