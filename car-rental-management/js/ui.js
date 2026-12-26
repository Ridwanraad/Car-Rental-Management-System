// h() builds DOM nodes; user text is always added as text, never as HTML
function h(tag,props={},...kids){
  const el=Object.assign(document.createElement(tag),props);
  el.append(...kids.flat().filter(k=>k!=null&&k!==false));return el;
}
const $=s=>document.querySelector(s);
const money=n=>db.settings.currency+' '+Number(n).toLocaleString('en-US');
const btn=(text,onclick,className='')=>h('button',{type:'button',textContent:text,onclick,className});
const plate=t=>h('span',{className:'plate',textContent:t});
const table=(heads,rows)=>h('div',{className:'scroll'},h('table',{},
  h('tr',{},heads.map(x=>h('th',{},x))),
  rows.length?rows.map(r=>h('tr',{},r.map(c=>h('td',{},c)))):h('tr',{},h('td',{colSpan:heads.length},'Nothing here yet.'))));

// fields: [name,label,type,options]; onSave returns an error message or nothing
function openForm(title,fields,values,onSave){
  const m=$('#modal'),err=h('p',{className:'err'});
  const inputs=fields.map(([name,label,type='text',opts])=>{
    const el=type==='select'?h('select',{},opts.map(([v,t])=>h('option',{value:v},t))):h('input',{type});
    el.name=name;el.required=true;
    if(type==='number'){el.min=0;el.step=1}
    if(values[name]!=null)el.value=values[name];
    return h('label',{},label,el);
  });
  const form=h('form',{},h('h3',{},title),inputs,err,h('div',{className:'bar'},h('button',{className:'pri'},'Save'),btn('Cancel',()=>m.close())));
  form.onsubmit=e=>{
    e.preventDefault();
    const data=Object.fromEntries([...new FormData(form)].map(([k,v])=>[k,v.trim()]));
    if(Object.values(data).some(v=>!v))return err.textContent='Fill in every field.';
    const msg=onSave(data);
    if(msg)return err.textContent=msg;
    save();m.close();render();
  };
  m.replaceChildren(form);m.showModal();
  return form;
}
function remove(list,id,key){
  if(db.bookings.some(b=>b[key]===id))return alert('This record has rental history, so it cannot be deleted.');
  if(confirm('Delete this record?')){db[list]=db[list].filter(x=>x.id!==id);save();render()}
}
// search box (and optional filter) that redraws only the list
function listPage(title,addText,add,filters,draw){
  const out=h('div'),search=h('input',{placeholder:'Search',type:'search'});
  const selects=filters.map(([all,opts])=>h('select',{},h('option',{value:''},all),opts.map(o=>h('option',{},o))));
  const run=()=>out.replaceChildren(draw(search.value.toLowerCase(),selects.map(s=>s.value)));
  search.oninput=run;selects.forEach(s=>s.onchange=run);run();
  return [h('h1',{},title),h('div',{className:'bar'},btn(addText,add,'pri'),search,selects),out];
}

function dashboard(){
  const st=db.cars.map(carStatus),count=s=>st.filter(x=>x===s).length,month=today().slice(0,7);
  const stats=[['Total cars',db.cars.length],['Available',count('available')],['Rented',count('rented')],['In maintenance',count('maintenance')],
    ['Active rentals',db.bookings.filter(b=>!b.returned&&b.start<=today()).length],['Overdue returns',db.bookings.filter(isOverdue).length],
    ['Income this month',money(payments().filter(p=>p.date.startsWith(month)).reduce((a,p)=>a+p.amount,0))]];
  return [h('h1',{},'Dashboard'),h('div',{className:'stats'},stats.map(([l,v])=>h('div',{className:'stat'},h('b',{},String(v)),h('span',{},l)))),
    h('h3',{},'Open bookings'),bookingTable(db.bookings.filter(b=>!b.returned))];
}

function settings(){
  const s=db.settings;
  const edit=()=>openForm('Edit settings',[['business','Business name'],['currency','Currency symbol'],['lateFee','Late fee per day','number'],['password','Admin password']],s,d=>{Object.assign(s,d,{lateFee:+d.lateFee})});
  const file=h('input',{type:'file',accept:'.json'});
  file.onchange=async()=>{
    try{
      const d=JSON.parse(await file.files[0].text());
      if(!['cars','customers','bookings'].every(k=>Array.isArray(d[k]))||!d.settings?.password)throw 0;
      if(confirm('Replace all current data with this backup?')){db=d;save();render()}
    }catch{alert('This is not a valid backup file.')}
  };
  const wipe=(text,make)=>btn(text,()=>{if(confirm(text+'? Current records will be lost.')){const keep=db.settings;db=make();db.settings=keep;save();render()}},'bad');
  return [h('h1',{},'Settings'),h('div',{className:'box'},
    h('p',{},`${s.business}. Currency ${s.currency}. Late fee ${money(s.lateFee)} per day.`),
    h('div',{className:'bar'},btn('Edit settings',edit,'pri'),btn('Download backup',()=>download('backup.json',JSON.stringify(db,null,2),'application/json'))),
    h('label',{},'Restore from backup',file),
    h('div',{className:'bar'},wipe('Clear all data',blank),wipe('Load sample data',sample)))];
}

const pages={Dashboard:dashboard,Cars:()=>carsPage(),Customers:()=>customersPage(),Bookings:()=>bookingsPage(),Reports:()=>reportsPage(),Settings:settings};
let page='Dashboard',logged=false;
function render(){
  const app=$('#app');
  if(!logged){
    const u=h('input',{required:true}),p=h('input',{type:'password',required:true}),err=h('p',{className:'err'});
    const f=h('form',{className:'box login'},h('h1',{},db.settings.business),h('label',{},'Username',u),h('label',{},'Password',p),err,h('button',{className:'pri'},'Log in'),h('p',{},'Demo login: admin / admin123'));
    f.onsubmit=e=>{e.preventDefault();if(u.value==='admin'&&p.value===db.settings.password){logged=true;page='Dashboard';render()}else err.textContent='Wrong username or password.'};
    return app.replaceChildren(f);
  }
  const theme=()=>{const t=document.documentElement.dataset.theme==='dark'?'':'dark';document.documentElement.dataset.theme=t;try{localStorage.setItem('crms-theme',t)}catch{}};
  app.replaceChildren(h('div',{className:'shell'},
    h('aside',{},h('h2',{},db.settings.business),Object.keys(pages).map(n=>btn(n,()=>{page=n;render()},n===page?'on':'')),btn('Dark mode',theme),btn('Log out',()=>{logged=false;render()})),
    h('main',{},pages[page]())));
}
function start(){try{document.documentElement.dataset.theme=localStorage.getItem('crms-theme')||''}catch{}render()}
