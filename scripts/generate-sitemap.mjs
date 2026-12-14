"use strict";

import fs from "node:fs";
import path from "node:path";

const ROOT=process.cwd();
const BASE="https://zeroupload.online";
const SKIP=new Set([".git",".github","node_modules","scripts"]);
const PRIORITY=new Map([["index.html","1.0"],["developer-tools/index.html","0.8"],["calculators/index.html","0.8"]]);
const REQUIRED=["about/index.html","contact/index.html","privacy/index.html","terms/index.html"];\nconst EXPECTED_TOOLS=JSON.parse(fs.readFileSync(path.join(ROOT,"tools.json"),"utf8")).filter(item=>item.type!=="hub").map(item=>item.slug);\nconst errors=[];
function walk(dir){
 const files=[];
 for(const entry of fs.readdirSync(dir,{withFileTypes:true})){
  if(SKIP.has(entry.name))continue;
  const full=path.join(dir,entry.name);
  if(entry.isDirectory())files.push(...walk(full));
  else if(entry.isFile()&&entry.name==="index.html")files.push(full);
 }
 return files;
}
function esc(s){return s.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&apos;");}
function route(file){
 const rel=path.relative(ROOT,file).split(path.sep).join("/");
 return rel==="index.html"?"/":"/"+rel.replace(/\/index\.html$/,"")+"/";
}
const files=walk(ROOT);
for(const required of REQUIRED)if(!fs.existsSync(path.join(ROOT,required)))errors.push("Required legal/contact route missing: "+required);
const discovered=files.map(file=>{
 const rel=path.relative(ROOT,file).split(path.sep).join("/");
 const html=fs.readFileSync(file,"utf8");
 if(/<meta\b(?=[^>]*\bname=["']robots["'])[^>]*\bcontent=["'][^"']*noindex/i.test(html))return null;
 const canonical=html.match(/<link\s+rel=["']canonical["']\s+href=["']([^"']+)["']/i)?.[1];
 const expected=BASE+route(file);
 if(canonical&&canonical!==expected)errors.push("Canonical mismatch for "+rel+": "+canonical);
 if(!canonical)errors.push("Missing canonical for "+rel);
 return {loc:expected,lastmod:fs.statSync(file).mtime.toISOString().slice(0,10),priority:PRIORITY.get(rel)||"0.6"};
}).filter(Boolean);\nconst routeSet=new Set(discovered.map(item=>new URL(item.loc).pathname));\nfor(const slug of EXPECTED_TOOLS)if(!routeSet.has("/"+slug+"/"))errors.push("Tool route missing from sitemap generation: "+slug);\nfor(const required of ["about","contact","privacy","terms"])if(!routeSet.has("/"+required+"/"))errors.push("Required information route missing from sitemap generation: "+required);\nconst urls=discovered.sort((a,b)=>a.loc.localeCompare(b.loc));
const unique=new Set(urls.map(u=>u.loc));
if(unique.size!==urls.length)errors.push("Duplicate sitemap URLs detected");
if(errors.length){console.error(errors.join("\n"));process.exit(1);}
const xml='<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+urls.map(u=>'  <url><loc>'+esc(u.loc)+'</loc><lastmod>'+u.lastmod+'</lastmod><changefreq>'+(u.priority==="1.0"?"weekly":"monthly")+'</changefreq><priority>'+u.priority+'</priority></url>').join("\n")+'\n</urlset>\n';
fs.writeFileSync(path.join(ROOT,"sitemap.xml"),xml);
console.log("Generated "+urls.length+" indexable HTML routes; required legal/contact routes checked.");
