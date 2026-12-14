"use strict";

import fs from "node:fs";
import path from "node:path";

const ROOT=process.cwd();
const BASE="https://zeroupload.online";
const catalog=JSON.parse(fs.readFileSync(path.join(ROOT,"tools.json"),"utf8"));
const CATEGORY_PATH={"Image conversion":"image-converters","Image compression":"image-compression","Image resizing":"image-resizing","Image editing":"image-editing","Developer tools":"developer-tools","Calculators":"calculators","Unit conversion":"unit-converters","Data conversion":"data-converters","Text utilities":"text-utilities","Time conversion":"time-converters"};
const esc=s=>String(s||"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");
const compact=s=>String(s||"").replace(/\s+/g," ").trim();
const content=JSON.parse(fs.readFileSync(path.join(ROOT,"scripts/tool-content.json"),"utf8"));
const q=(s)=>s.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
function guideFor(item){return content[item.slug]||[item.description,item.intro];}
function questions(item){
 const [guide,use]=guideFor(item);
 return [
  ["How do I use "+item.title+"?", "Enter or select the input described on this page, run the operation if needed, and review the result before copying or downloading it."],
  ["What is "+item.title+" useful for?", use],
  ["Is my input uploaded to ZeroUpload?", "The supported operation is processed in your browser. The website still loads its pages, scripts and styles over the network, and hosting or third-party resource providers may receive ordinary connection metadata."],
  ["Does it work on mobile devices?", "It works on compatible modern mobile browsers. Large images or long text can require more memory, and browser feature support varies by device."],
  ["Are the results guaranteed to be accepted everywhere?", "No. Browser behavior, input quality, formats, rounding and external submission rules can differ. Review outputs and check the receiving service's requirements."]
 ];
}
function jsonLd(item,canonical,faq){
 const parent=CATEGORY_PATH[item.category]||"";
 return {"@context":"https://schema.org","@graph":[
  {"@type":"SoftwareApplication","@id":canonical+"#application",name:item.title,applicationCategory:"UtilitiesApplication",operatingSystem:"Modern web browser",isAccessibleForFree:true,offers:{"@type":"Offer",price:"0",priceCurrency:"USD"},description:item.description,url:canonical},
  {"@type":"BreadcrumbList","itemListElement":[{"@type":"ListItem",position:1,name:"Home",item:BASE+"/"},{"@type":"ListItem",position:2,name:item.category,item:BASE+"/"+parent+"/"},{"@type":"ListItem",position:3,name:item.title,item:canonical}]},
  {"@type":"FAQPage","mainEntity":faq.map(([name,answer])=>({"@type":"Question",name,acceptedAnswer:{"@type":"Answer",text:answer}}))}
 ]};
}
function metaHead(item,faq){
 const canonical=BASE+"/"+item.slug+"/";
 const title=compact(item.title+" | ZeroUpload").slice(0,60);
 const description=compact(item.description).slice(0,155).replace(/[\s,;:.!?-]+$/,"");
 return ["<title>"+q(title)+"</title>",'<meta name="description" content="'+q(description)+'">','<link rel="canonical" href="'+canonical+'">','<meta property="og:type" content="website">','<meta property="og:title" content="'+q(title)+'">','<meta property="og:description" content="'+q(description)+'">','<meta property="og:url" content="'+canonical+'">','<meta name="twitter:card" content="summary">','<meta name="twitter:title" content="'+q(title)+'">','<meta name="twitter:description" content="'+q(description)+'">','<script type="application/ld+json">'+JSON.stringify(jsonLd(item,canonical,faq))+'</script>'].join("\n");
}
function replaceOne(html,regex,replacement){
 if(regex.test(html))return html.replace(regex,replacement);
 return html;
}
function makeEditorial(item,faq){
 const [guide,use]=guideFor(item);
 const title=item.title;
 const steps=[
  "Read the supported input types and any size or browser requirements shown in the tool.",
  "Enter your value or choose a file from your device. Check that the selected input is the one you intend to process.",
  "Run the tool or review the live result. For converters, check the output unit or format; for image tools, inspect dimensions and visual quality.",
  "Copy or download the result, then compare important outputs with the original or the receiving service's requirements."
 ];
 const escapedFaq=faq.map(([question,answer])=>'<div class="faq"><h3>'+q(question)+'</h3><p>'+q(answer)+'</p></div>').join("\n");
 const related=catalog.filter(x=>x.slug!==item.slug&&x.type!=="hub"&&x.category===item.category).slice(0,5);
 return '<section class="tool-guide" aria-labelledby="tool-guide-heading"><h2 id="tool-guide-heading">How '+q(title)+' works</h2><p>'+q(guide)+'</p><h3>Step-by-step instructions</h3><ol>'+steps.map(s=>'<li>'+q(s)+'</li>').join("")+'</ol><h3>Practical examples and use cases</h3><p>'+q(use)+'</p><h3>Privacy and processing</h3><p>ZeroUpload performs this tool operation in your browser; selected files and entered values are not sent to a ZeroUpload file-processing server. Your browser still downloads this page and its assets, and the hosting provider or any external library may receive ordinary technical connection information. Browser support and device memory can affect the experience.</p><h3>Limitations and checking results</h3><p>'+q(item.intro)+' Keep the original input and verify important outputs before using them for official forms, financial decisions, production systems or other consequential tasks.</p>'+(related.length?'<h3>Related '+q(item.category.toLowerCase())+' tools</h3><ul>'+related.map(x=>'<li><a href="/'+q(x.slug)+'/">'+q(x.title)+'</a></li>').join("")+'</ul>':'')+'<h2>Frequently asked questions</h2>'+escapedFaq+'</section>';
}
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
let processed=0,changed=0,missing=0;
for(const file of walk(ROOT)){
 const rel=path.relative(ROOT,file).split(path.sep).join("/");
 const item=catalog.find(x=>rel===x.slug+"/index.html"&&x.type!=="hub");
 if(!item)continue;
 const before=fs.readFileSync(file,"utf8");
 if(before.includes("data-geo-enhancement")){processed++;continue;}
 const faq=questions(item);
 const metadata=metaHead(item,faq);
 const editorial=makeEditorial(item,faq);
 let html=before;
 // Replace previously generated SEO payload and remove duplicate head metadata.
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
 // Replace the short, duplicated article for catalog tools while preserving the interactive widget.
 const articlePattern=/<article class="article">[\s\S]*?<\/article>/i;
 if(articlePattern.test(html))html=html.replace(articlePattern,'<article class="article">'+editorial+'</article>');
 else missing++;
 processed++;
 if(html!==before){changed++;if(write)fs.writeFileSync(file,html);}
}
console.log(JSON.stringify({mode:write?"write":"check",processed,changed,missingContent:missing,catalogTools:catalog.filter(x=>x.type!=="hub").length},null,2));
