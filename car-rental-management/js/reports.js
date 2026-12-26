function download(name,text,type){
  const a=h('a',{href:URL.createObjectURL(new Blob([text],{type})),download:name});
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}
// quote every cell and neutralise spreadsheet formulas
const toCSV=rows=>rows.map(r=>r.map(v=>{let s=String(v);if(/^[=+\-@]/.test(s))s="'"+s;return `"${s.replace(/"/g,'""')}"`}).join(',')).join('\r\n');
function reportsPage(){
  const from=h('input',{type:'date',value:today().slice(0,8)+'01'}),to=h('input',{type:'date',value:today()}),out=h('div');
  const heads=['Start','End','Customer','Car','Total','Late fee','Damage','Status'];
  let rows=[];
  const run=()=>{
    const inRange=d=>d>=from.value&&d<=to.value;
    // rentals whose period touches the range; income counts payments dated inside it
    const list=db.bookings.filter(b=>b.start<=to.value&&b.end>=from.value);
    rows=list.map(b=>[b.start,b.end,byId('customers',b.custId).name,byId('cars',b.carId).reg,b.total,b.lateFee||0,b.damage||0,b.returned?'returned':'open']);
    const income=payments().filter(p=>inRange(p.date)).reduce((a,p)=>a+p.amount,0);
    out.replaceChildren(h('div',{className:'stats'},h('div',{className:'stat'},h('b',{},money(income)),h('span',{},'Income received'))),table(heads,rows.map(r=>r.map(String))));
  };
  from.onchange=to.onchange=run;run();
  return [h('h1',{},'Reports'),h('div',{className:'bar'},'From',from,'To',to,btn('Export CSV',()=>download('rentals.csv','\ufeff'+toCSV([heads,...rows]),'text/csv'),'pri')),out];
}
