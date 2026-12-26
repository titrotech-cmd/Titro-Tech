const $=s=>document.querySelector(s);
const api=async(u,method='GET',b)=>{const r=await fetch('/api/'+u,{method,headers:{'content-type':'application/json'},body:b&&JSON.stringify(b)}),d=await r.json().catch(()=>({}));if(!r.ok){$('#msg').textContent=d.error||'Request failed';throw Error()}$('#msg').textContent='';return d};
const blank={invoices:{client:{name:'',email:'',phone:'',address:''},project:'',items:[{description:'',qty:1,price:0}],discount:0,tax:0,status:'unpaid',terms:'',notes:''},reviews:{name:'Wildmine Studio',text:'',logo:'',approved:false},projects:{title:'',category:'',description:'',tech:''},services:{title:'',description:'',price:0},founders:{name:'',role:'',bio:''},settings:{key:'',value:''},inquiries:{name:'',email:'',phone:'',description:''}};
const btn=(t,f)=>{const b=document.createElement('button');b.textContent=t;b.onclick=f;return b};
function row(t,d){const box=document.createElement('div'),a=document.createElement('textarea');a.rows=8;a.value=JSON.stringify(d,null,2);
 box.append(a,btn('Save',async()=>{let v;try{v=JSON.parse(a.value)}catch{$('#msg').textContent='Invalid JSON';return}await api(`admin/${t}${d._id?'/'+d._id:''}`,d._id?'PUT':'POST',v);load()}));
 if(d._id&&t!=='invoices')box.append(btn('Delete',async()=>{await api(`admin/${t}/${d._id}`,'DELETE');load()}));
 if(d._id&&t==='invoices')box.append(btn('Download PDF',()=>location.href=`/api/admin/invoices/${d._id}/pdf`),btn('Print',()=>window.open(`/api/admin/invoices/${d._id}/pdf`)));
 return box}
async function load(){const s=await api('admin/stats');$('#login').hidden=true;$('#dash').hidden=false;$('#stats').textContent=Object.entries(s).map(x=>x.join(': ')).join(' | ');const t=$('#type').value;$('#list').replaceChildren(...(await api('admin/'+t)).map(d=>row(t,d)))}
$('#login').onsubmit=async e=>{e.preventDefault();await api('login','POST',Object.fromEntries(new FormData(e.target)));load()};
$('#type').onchange=load;$('#new').onclick=()=>$('#list').prepend(row($('#type').value,blank[$('#type').value]));$('#out').onclick=async()=>{await api('logout','POST');location.reload()};load().catch(()=>{});
