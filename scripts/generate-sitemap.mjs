"use strict";

import fs from "node:fs";
import path from "node:path";

const ROOT=process.cwd();
const BASE="https://zeroupload.online";
const SKIP=new Set([".git",".github","node_modules","scripts"]);
const priority=new Map([["index.html","1.0"],["developer-tools/index.html","0.8"],["calculators/index.html","0.8"]]);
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
function esc(s){return s.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&apos;")}
function route(file){
 const rel=path.relative(ROOT,file).split(path.sep).join("/");
 return rel==="index.html"?"/":"/"+rel.replace(/\/index\.html$/,"")+"/";
}
const urls=walk(ROOT).map(file=>{
 const rel=path.relative(ROOT,file).split(path.sep).join("/");
 const lastmod=fs.statSync(file).mtime.toISOString().slice(0,10);
 return {loc:BASE+route(file),lastmod,priority:priority.get(rel)||"0.6"};
}).sort((a,b)=>a.loc.localeCompare(b.loc));
const xml='<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+urls.map(u=>'  <url><loc>'+esc(u.loc)+'</loc><lastmod>'+u.lastmod+'</lastmod><changefreq>'+(u.priority==="1.0"?"weekly":"monthly")+'</changefreq><priority>'+u.priority+'</priority></url>').join("\n")+'\n</urlset>\n';
fs.writeFileSync(path.join(ROOT,"sitemap.xml"),xml);
console.log("Generated "+urls.length+" existing HTML routes.");
