const assert=require("node:assert/strict"),{parse,reconcile}=require("./core");
const s=(str)=>parse("sale_id,amount_inr,reference\n"+str,"sales"),p=(str)=>parse("reference,amount_inr\n"+str,"payments");
const r=reconcile(s("s1,180.50,abc\ns2,90,x\ns3,95,\ns4,120,z\ns5,65,a\ns6,65,A"),p("ABC,180.5\nx,85\nb,95\na,65"));
assert.deepEqual(r.results.map(x=>x.state),["Matched","Amount differs","Missing reference","Not found","Duplicate sale reference","Duplicate sale reference"]);
assert.equal(r.matchedPaise,18050); assert.deepEqual(r.unmatched.map(x=>x.id),["X","B","A"]);
assert.equal(reconcile(s("s8,0.10,r1"),p("r1,0.1")).matchedPaise,10);
assert.equal(reconcile([],p("r2,5")).unmatched.length,1);
assert.throws(()=>p("r,0")); assert.throws(()=>p("r,5.001"));assert.throws(()=>p("r,5\nR,5"));assert.throws(()=>s("=1+1,40,r"));assert.throws(()=>parse("wrong,header","sales"));
console.log("PASS: exact matches, every discrepancy, integer paise, unmatched credits, invalid data, duplicate transactions, and spreadsheet-safe identifiers.");
