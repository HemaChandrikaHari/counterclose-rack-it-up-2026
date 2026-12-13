"use strict";
const $=id=>document.getElementById(id);
const money=p=>new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR"}).format(p/100);
let current=null;
function reset(){
 current=null;$("report").hidden=true;$("download").disabled=true;$("error").textContent="";
}
function render(){
 reset();
 try {
 const s=Ledger.parse($("sales").value,"sales"),p=Ledger.parse($("payments").value,"payments");
 if(!s.length&&!p.length)throw Error("Add at least one sale or payment row.");
 current=Ledger.reconcile(s,p);
 $("total").textContent=money(current.matchedPaise);
 $("pending").textContent=current.results.filter(x=>x.state!=="Matched").length;
 $("unmatched").textContent=current.unmatched.length;
 $("rows").replaceChildren(...current.results.map(x=>{
 const tr=document.createElement("tr");
 for(const value of [x.id,money(x.paise),x.ref||"—",x.state,x.detail]){
 const td=document.createElement("td");td.textContent=value;tr.append(td);
 }
 tr.cells[3].className=x.state==="Matched"?"match":"pending";
 return tr;
 }));
 $("unmatchedList").replaceChildren(...(current.unmatched.length?current.unmatched.map(x=>x.id+" · "+money(x.paise)):["None"]).map(s=>{const li=document.createElement("li");li.textContent=s;return li;}));
 $("report").hidden=false;$("download").disabled=false;
 }catch(e){$("error").textContent=e.message}
}
$("run").onclick=render;
for(const key of ["sales","payments"])$(key).addEventListener("input",reset);
$("sample").onclick=()=>{
 $("sales").value="sale_id,amount_inr,reference\nS101,180.50,UPI001\nS102,90,UPI002\nS103,95,\nS104,120,UPI004\nS105,65,UPI005\nS106,65,UPI005";
 $("payments").value="reference,amount_inr\nUPI001,180.50\nUPI002,85\nUPI003,95\nUPI005,65";render();
};
$("download").onclick=()=>{
 if(!current)return;
 const out=["type,id,reference,amount_inr,status",...current.results.map(x=>["sale",x.id,x.ref,(x.paise/100).toFixed(2),x.state].join(",")),...current.unmatched.map(x=>["payment",x.id,x.ref,(x.paise/100).toFixed(2),"Unmatched"].join(","))].join("\n");
 const url=URL.createObjectURL(new Blob([out],{type:"text/csv"}));const a=document.createElement("a");a.href=url;a.download="counterclose-review.csv";a.click();setTimeout(()=>URL.revokeObjectURL(url),3000);
};
