(function(root){
"use strict";
function parse(text, kind){
 const keys=kind==="sales"?["sale_id","amount_inr","reference"]:["reference","amount_inr"];
 const lines=text.trim().split(/\r?\n/).filter(x=>x.trim());
 const split=x=>x.split(",").map(a=>a.trim());
 if(split((lines[0]||"").replace(/^\uFEFF/,"")).join()!==keys.join()) throw Error("Expected header: "+keys.join(","));
 if(lines.length>1001) throw Error("Use at most 1,000 rows per file.");
 const seen=new Set();
 return lines.slice(1).map((line,i)=>{
   const cols=split(line), amount=cols[1]??"";
   if(cols.length!==keys.length||!cols[0]||!/^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/.test(cols[0])|| (cols[2]&&!/^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/.test(cols[2]))||!/^(?:0|[1-9]\d{0,7})(?:\.\d{1,2})?$/.test(amount)) throw Error("Invalid "+kind+" row "+(i+2)+". Use plain IDs and a rupee amount with up to two decimals.");
   const [rupees,frac=""]=amount.split(".");const paise=Number(rupees)*100+Number(frac.padEnd(2,"0")); if(!paise)throw Error("Zero amount on "+kind+" row "+(i+2)+".");
   const id=cols[0].toUpperCase(); if(seen.has(id))throw Error("Duplicate "+kind+" ID/reference: "+id);seen.add(id);
   return {id,paise,ref:kind==="sales"?(cols[2]||"").toUpperCase():id};
 });
}
function reconcile(sales,payments){
 const byRef=new Map(payments.map(p=>[p.ref,p]));
 const claims=new Map(), used=new Set();
 for(const s of sales) if(s.ref)claims.set(s.ref,(claims.get(s.ref)||0)+1);
 const results=sales.map(s=>{
   if(!s.ref)return {...s,state:"Missing reference",detail:"Never match by amount alone"};
   if(claims.get(s.ref)>1)return {...s,state:"Duplicate sale reference",detail:"More than one sale claims this reference"};
   const p=byRef.get(s.ref);
   if(!p)return {...s,state:"Not found",detail:"No payment with this reference"};
   if(p.paise!==s.paise)return {...s,state:"Amount differs",detail:"Payment: ₹"+(p.paise/100).toFixed(2)};
   used.add(s.ref);
   return {...s,state:"Matched",detail:"Exact reference and amount"};
 });
 return {results,unmatched:payments.filter(p=>!used.has(p.ref)),matchedPaise:results.reduce((n,s)=>n+(s.state==="Matched"?s.paise:0),0)};
}
const api={parse,reconcile};
if(typeof module!=="undefined")module.exports=api;else root.Ledger=api;
})(globalThis);
