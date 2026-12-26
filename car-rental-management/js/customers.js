function customerForm(cu={}){
  openForm(cu.id?'Edit customer':'Add customer',[['name','Name'],['phone','Phone','tel'],['address','Address'],['licence','Driving licence no.'],['expiry','Licence expiry date','date']],cu,d=>{
    if(!/^\+?[\d\s-]{7,15}$/.test(d.phone))return 'Enter a valid phone number.';
    cu.id?Object.assign(cu,d):db.customers.push({id:uid(),...d});
  });
}
const customersPage=()=>listPage('Customers','Add customer',()=>customerForm(),[],q=>
  table(['Name','Phone','Address','Licence','Expires',''],db.customers
    .filter(c=>`${c.name} ${c.phone} ${c.licence}`.toLowerCase().includes(q))
    .map(c=>[c.name,c.phone,c.address,c.licence,c.expiry+(c.expiry<today()?' (expired)':''),[btn('Edit',()=>customerForm(c)),btn('Delete',()=>remove('customers',c.id,'custId'),'bad')]])));
