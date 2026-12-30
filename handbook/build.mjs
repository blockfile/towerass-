import { readFileSync, writeFileSync, mkdirSync, copyFileSync, cpSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import * as g from '../shared/src/index.js';
import { articles } from './articles.mjs';
import { catalogue } from './catalogue.mjs';
process.chdir(fileURLToPath(new URL('.',import.meta.url)));
const base='https://docs.tower-ascension.online', game='https://tower-ascension.online/';
const out=(file,data)=>{
  mkdirSync('dist/'+file.split('/').slice(0,-1).join('/'),{recursive:true});
  writeFileSync('dist/'+file,data);
};
const assets='dist/media';
mkdirSync(assets,{recursive:true});
cpSync('media',assets,{recursive:true});
for(const [src,target] of Object.entries({
  'client/src/assets/lastlight.webp':'lastlight.webp','client/public/favicon.svg':'mark.svg',
  'client/src/art/gate-crest.svg':'crest.svg','client/src/art/field-chest.svg':'chest.svg',
  'client/src/assets/rooms/forge.webp':'forge.webp','client/src/assets/rooms/hall.webp':'hall.webp',
  'client/src/assets/rooms/market.webp':'market.webp',
}))copyFileSync('../'+src,assets+'/'+target);
for(const font of ['cinzel','asap','alegreya']){
  const f='../node_modules/@fontsource-variable/'+font;
  copyFileSync(`${f}/files/${font}-latin-wght-normal.woff2`,`${assets}/${font}.woff2`);
  copyFileSync(f+'/LICENSE',`${assets}/${font}-license.txt`);
}
for(const file of ['site.css','site.js'])copyFileSync(file,'dist/'+file);
const nav=[
  ['The project',{'':'Overview',world:'World & lore',devlog:'Devlog #1',updates:'Patch notes',technology:'How it works',testing:'Playtesting'}],
  ['Getting started',{start:'First climb',controls:'Controls',town:'Lastlight & shops',account:'Accounts & wallets'}],
  ['Heroes',{classes:'Classes & skills',progression:'Jobs & stats',combat:'Combat',elements:'Elements & ailments'}],
  ['Adventures',{explore:'Dungeon routes',floors:'Floor atlas',party:'Party & voice',arena:'PvP arena'}],
  ['Equipment',{gear:'Equipment & arrows',items:'Item catalogue',forge:'Forging & sockets',cards:'Monster cards',market:'Trading'}]
];
const icons=['M3 5q4-2 9 0 5-2 9 0v15q-5-2-9 0-5-2-9 0zM12 5v15','M4 20 8 9l12-5-5 12zM12 11a1.4 1.4 0 1 0 .01 0','M4 5l8-3 8 3v6q0 6-8 11-8-5-8-11zM12 6v10m-4-6h8','M3 21 6 8l6 4 6-8 4 17zM8 21l4-9','M3 9l5-6h8l5 6-9 13zM3 9h18M8 3l4 19 4-19'];
const svg=d=>`<svg aria-hidden="true" viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const url=key=>key?'/'+key+'/':'/';
const link=(key,label,part='')=>`<a href="${url(key)}${part}">${esc(label)}</a>`;
const table=(titles,rows)=>`<div class="overflow"><table><thead><tr>${titles.map(v=>`<th scope="col">${v}</th>`).join('')}</tr></thead><tbody>${rows.map(row=>`<tr>${row.map(x=>`<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const fig=(id,alt,caption='')=>`<figure><a href="/media/${id}.jpg"><img loading="lazy" src="/media/${id}.jpg" width="1536" height="864" alt="${esc(alt)}"></a>${caption?`<figcaption>${esc(caption)}</figcaption>`:''}</figure>`;
const heading=(id,text)=>`<h2 id="${esc(id)}"><a href="#${esc(id)}">${esc(text)}</a></h2>`;
const art=(id,folder='skills')=>{
  const src=`../client/src/art/${folder}/${id}.webp`;
  if(!existsSync(src))return '';
  const file=`${folder}-${id}.webp`;
  copyFileSync(src,assets+'/'+file);
  return `<img class="icon" src="/media/${file}" loading="lazy" width="46" height="46" alt="">`;
};
const pages=new Map(), index=[];
const add=(title,path,detail,group)=>index.push([title,path,detail,group]);
function page(key,title,desc,body,opts={}){
  if(pages.has(key)) throw Error(key);
  const section=key.split('/')[0];
  const group=nav.find(([,links])=>Object.hasOwn(links,section))?.[0];
  if(!group)throw Error('Missing section for '+key);
  pages.set(key,{key,title,desc,body,section,group,...opts});
  add(title,url(key),desc,group);
}
const ctx={g,esc,url,link,table,fig,h:heading,art,page,add,game,svg};
articles(ctx);
catalogue(ctx);
const topLinks=[['','Overview'],['start','Play guide'],['floors','Floor atlas'],['devlog','Devlog']];
function render({key,title,desc,body,section,group,cover,related=[],wide=false}){
  const home=!key;
  const toc=Array.from(body.matchAll(/<h2 id="([^"]+)"><a [^>]*>([^<]+)<\/a><\/h2>/g));
  const side=nav.map(([category,links],i)=>`<section><h2>${svg(icons[i])}${category}</h2>${Object.entries(links).map(([k,v])=>`<a href="${url(k)}" ${section===k?'aria-current="page"':''}>${v}</a>`).join('')}</section>`).join('');
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#101a2c">
<title>${esc(title)} · The Ascension Docs</title><meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${base+url(key)}"><meta property="og:title" content="${esc(title)} · The Ascension"><meta property="og:description" content="${esc(desc)}"><meta property="og:image" content="${base}/media/xnow.jpg"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/media/mark.svg"><link rel="stylesheet" href="/site.css"><script src="/site.js" defer></script></head>
<body><a class="skip" href="#content">Skip to content</a>
<header><div class="bar"><button class="menu" type="button" aria-expanded="false" aria-controls="nav" aria-label="Open navigation">${svg('M3 5h18M3 12h18M3 19h18')}</button>
<a href="/" class="brand"><img src="/media/crest.svg" alt="" width="42" height="42">The Ascension <span>Docs</span></a>
<nav aria-label="Sections">${topLinks.map(([id,label])=>`<a href="${url(id)}" ${section===id?'aria-current="page"':''}>${label}</a>`).join('')}</nav>
<button class="search" type="button" aria-label="Search documentation">${svg('M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0M16 16l6 6')}<span>Search docs</span><kbd>/</kbd></button>
<a class="play" href="${game}">Play<span> now</span> ↗</a></div></header>
<div class="page"><div class="veil" hidden></div><nav id="nav" aria-label="All pages">${side}</nav>
<main id="content" class="${home?'home ':''}${wide?'wide':''}">
${home?'':`<div class="trail"><a href="/">Docs</a><span>›</span>${group}${key.includes('/')?'<span>›</span>'+link(section,section==='floors'?'Floor atlas':'Classes'):''}</div>`}
<div class="inside"><article>
${home?'':`<h1>${esc(title)}</h1><p class="intro">${esc(desc)}</p>`}${cover||''}${body}
${related.length?`<footer><strong>Keep reading</strong>${related.map(k=>link(k,pages.get(k).title+' →')).join('')}</footer>`:''}
</article>
${toc.length>1&&!wide?`<aside><strong>On this page</strong>${toc.map(([,id,label])=>`<a href="#${id}">${label}</a>`).join('')}</aside>`:''}</div>
<div class="foot"><span>The Ascension · Project documentation</span><a href="/testing/">Share feedback ↗</a></div></main></div>
<dialog id="finder" aria-label="Search documentation"><div class="findbar"><input type="search" aria-label="Search" placeholder="Search floors, skills, gear and topics…" autocomplete="off"><button aria-label="Close search">Esc</button></div><div id="hits" aria-live="polite"></div></dialog></body></html>`;
}
for(const [key,p] of pages) out((key?key+'/':'')+'index.html',render(p));
out('search.json',JSON.stringify(index));
out('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+[...pages.keys()].map(k=>`<url><loc>${base+url(k)}</loc></url>`).join('')+'</urlset>');
out('robots.txt',`User-agent: *\nAllow: /\nSitemap: ${base}/sitemap.xml\n`);
const anchors=new Map();
const links=index.map(([,path])=>['search',path]);
for(const [key] of pages){
  const path=url(key);
  const html=readFileSync(`dist${path}index.html`,'utf8');
  if(/undefined|NaN|\[object Object\]/.test(html))throw Error(`Invalid data on ${path}`);
  const ids=new Set();
  for(const [,id] of html.matchAll(/\sid="([^"]+)"/g)){
    if(ids.has(id))throw Error(`Duplicate id ${path}#${id}`);
    ids.add(id);
  }
  anchors.set(path,ids);
  for(const [,target] of html.matchAll(/(?:href|src|poster)="([/#][^"]*)"/g)){
    links.push([path,target.startsWith('#')?path+target:target]);
  }
}
for(const [from,link] of links){
  const [path,id]=link.split('#');
  if(path.startsWith('/media/')||path==='/site.css'||path==='/site.js'){
    if(!existsSync('dist'+path))throw Error(`Missing asset ${link}`);
  }else if(!anchors.has(path)||(id&&!anchors.get(path).has(id))){
    throw Error(`${from} links to missing destination ${link}`);
  }
}
for(const section of nav)for(const key of Object.keys(section[1])){
  if(!pages.has(key))throw Error('Missing page '+key);
}
console.log(`${pages.size} published pages, ${index.length} searchable entries.`);
