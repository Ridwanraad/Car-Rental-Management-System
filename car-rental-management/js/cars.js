const TYPES=['Sedan','SUV','Microbus','Hatchback','Pickup'];
function carForm(car={}){
  openForm(car.id?'Edit car':'Add car',[['reg','Registration no.'],['brand','Brand'],['model','Model'],['year','Year','number'],
    ['type','Type','select',TYPES.map(t=>[t,t])],['rate','Daily rate','number'],['status','Status','select',[['available','Available'],['maintenance','In maintenance']]]],car,d=>{
    d.reg=d.reg.toUpperCase();d.year=+d.year;d.rate=+d.rate;
    if(db.cars.some(c=>c.reg===d.reg&&c.id!==car.id))return 'This registration number already exists.';
    if(d.year<1950||d.year>new Date().getFullYear()+1)return 'Enter a valid year.';
    if(d.rate<=0)return 'Daily rate must be above 0.';
    if(d.status==='maintenance'&&isRented(car.id))return 'This car is rented now. Record the return first.';
    car.id?Object.assign(car,d):db.cars.push({id:uid(),...d});
  });
}
const carsPage=()=>listPage('Cars','Add car',()=>carForm(),[['All statuses',['available','rented','maintenance']],['All types',TYPES]],(q,[st,ty])=>
  table(['Registration','Car','Year','Type','Daily rate','Status',''],db.cars
    .filter(c=>`${c.reg} ${c.brand} ${c.model}`.toLowerCase().includes(q)&&(!st||carStatus(c)===st)&&(!ty||c.type===ty))
    .map(c=>[plate(c.reg),c.brand+' '+c.model,String(c.year),c.type,money(c.rate),carStatus(c),[btn('Edit',()=>carForm(c)),btn('Delete',()=>remove('cars',c.id,'carId'),'bad')]])));
