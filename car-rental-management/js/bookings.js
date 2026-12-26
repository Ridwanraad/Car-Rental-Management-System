function bookingError(d){
  const car=byId('cars',d.carId),cu=byId('customers',d.custId);
  if(d.start<today())return 'Start date cannot be in the past.';
  if(d.end<d.start)return 'End date must be on or after the start date.';
  if(car.status==='maintenance')return 'This car is in maintenance.';
  if(cu.expiry<d.end)return 'The driving licence expires before the rental ends.';
  if(overlaps(d.carId,d.start,d.end))return 'This car is already booked for those dates.';
  if(+d.advance>rentalDays(d.start,d.end)*car.rate)return 'Advance cannot be more than the total.';
}
function bookingForm(){
  if(!db.cars.length||!db.customers.length)return alert('Add a car and a customer first.');
  const info=h('p');
  const form=openForm('New booking',[['custId','Customer','select',db.customers.map(c=>[c.id,c.name])],['carId','Car','select',db.cars.map(c=>[c.id,`${c.reg} (${c.brand} ${c.model})`])],
    ['start','Start date','date'],['end','End date','date'],['advance','Advance payment','number']],{start:today(),end:today(),advance:0},d=>{
    const msg=bookingError(d);if(msg)return msg;
    const rate=byId('cars',d.carId).rate,days=rentalDays(d.start,d.end);
    db.bookings.push({id:uid(),...d,advance:+d.advance,rate,days,total:days*rate,created:today()});
  });
  const calc=()=>{const f=form.elements,days=rentalDays(f.start.value,f.end.value);info.textContent=days>0?`${days} day(s), total ${money(days*byId('cars',f.carId.value).rate)}`:''};
  form.insertBefore(info,form.querySelector('.err'));form.oninput=calc;calc();
}
function returnForm(b){
  const lateFee=Math.max(0,gap(b.end,today()))*db.settings.lateFee;
  const info=h('p');
  const form=openForm('Record return',[['returned','Return date','date'],['lateFee','Late fee','number'],['damage','Damage charge','number']],{returned:today(),lateFee,damage:0},d=>{
    if(d.returned<b.start||d.returned>today())return 'Return date must be between the start date and today.';
    Object.assign(b,{returned:d.returned,lateFee:+d.lateFee,damage:+d.damage});
    b.paid=due(b); // full remaining amount is collected at return
  });
  const f=form.elements;
  const calc=()=>info.textContent='Remaining payment to collect: '+money(b.total+ +f.lateFee.value+ +f.damage.value-b.advance);
  f.returned.oninput=()=>{f.lateFee.value=Math.max(0,gap(b.end,f.returned.value)||0)*db.settings.lateFee};
  form.insertBefore(info,form.querySelector('.err'));form.oninput=calc;calc();
}
function invoice(b){
  const car=byId('cars',b.carId),cu=byId('customers',b.custId);
  const rows=[['Invoice no.',b.id.toUpperCase()],['Booked on',b.created],['Customer',`${cu.name}, ${cu.phone}, ${cu.address}`],['Licence',cu.licence],
    ['Car',`${car.brand} ${car.model} (${car.reg})`],['Period',`${b.start} to ${b.end}`],['Rental',`${b.days} day(s) × ${money(b.rate)} = ${money(b.total)}`],
    ['Returned on',b.returned||'Not yet'],['Late fee',money(b.lateFee||0)],['Damage charge',money(b.damage||0)],['Advance paid',money(b.advance)],['Paid at return',money(b.paid||0)],['Balance due',money(due(b))]];
  $('main').replaceChildren(h('div',{className:'bar'},btn('Print',()=>print(),'pri'),btn('Back',render)),
    h('div',{className:'box invoice'},h('h2',{},db.settings.business+' invoice'),table(['Item','Details'],rows)));
}
function bookingTable(list){
  return table(['Customer','Car','Start','End','Total','Status',''],[...list].reverse().map(b=>[byId('customers',b.custId).name,plate(byId('cars',b.carId).reg),b.start,b.end,money(b.total),
    b.returned?'returned':isOverdue(b)?'overdue':b.start>today()?'upcoming':'active',
    [!b.returned&&b.start<=today()&&btn('Return',()=>returnForm(b)),btn('Invoice',()=>invoice(b))]]));
}
const bookingsPage=()=>[h('h1',{},'Bookings and returns'),h('div',{className:'bar'},btn('New booking',bookingForm,'pri')),bookingTable(db.bookings)];
