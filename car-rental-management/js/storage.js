const KEY='crms-v1';
const pad=n=>String(n).padStart(2,'0');
const iso=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const today=(add=0)=>{const d=new Date();d.setDate(d.getDate()+add);return iso(d)};
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const gap=(a,b)=>Math.round((Date.parse(b)-Date.parse(a))/864e5);
const rentalDays=(s,e)=>gap(s,e)+1; // start and end day both count
const blank=()=>({cars:[],customers:[],bookings:[],settings:{business:'My Car Rental',currency:'৳',lateFee:500,password:'admin123'}});

function sample(){
  const d=blank();
  d.cars=[['DHA-GA-11-2345','Toyota','Axio',2019,'Sedan',3500],['DHA-GHA-13-7788','Toyota','Noah',2018,'Microbus',5500],['DHA-KHA-15-1020','Honda','Vezel',2020,'SUV',5000]]
    .map((c,i)=>({id:'c'+i,reg:c[0],brand:c[1],model:c[2],year:c[3],type:c[4],rate:c[5],status:'available'}));
  d.customers=[{id:'u0',name:'Rahim Uddin',phone:'01700000000',address:'Mirpur, Dhaka',licence:'DL-100200',expiry:today(700)},
    {id:'u1',name:'Karim Hasan',phone:'01800000000',address:'Uttara, Dhaka',licence:'DL-300400',expiry:today(400)}];
  d.bookings=[{id:'b0',carId:'c0',custId:'u0',start:today(-1),end:today(2),days:4,rate:3500,total:14000,advance:5000,created:today(-1)}];
  return d;
}
let db=load();
function load(){
  try{const s=localStorage.getItem(KEY);if(s)return JSON.parse(s)}catch(e){console.error(e);return blank()}
  return sample();
}
function save(){try{localStorage.setItem(KEY,JSON.stringify(db))}catch(e){alert('Could not save data: '+e.message)}}

const byId=(list,id)=>db[list].find(x=>x.id===id);
const isOverdue=b=>!b.returned&&b.end<today();
const isRented=carId=>db.bookings.some(b=>b.carId===carId&&!b.returned&&b.start<=today());
const carStatus=c=>isRented(c.id)?'rented':c.status;
// an overdue car has not come back, so it stays blocked until today
const overlaps=(carId,s,e)=>db.bookings.some(b=>b.carId===carId&&!b.returned&&s<=(isOverdue(b)?today():b.end)&&b.start<=e);
const payments=()=>db.bookings.flatMap(b=>[{date:b.created,amount:b.advance,b},...(b.returned?[{date:b.returned,amount:b.paid,b}]:[])]);
const due=b=>b.total+(b.lateFee||0)+(b.damage||0)-b.advance-(b.paid||0);
