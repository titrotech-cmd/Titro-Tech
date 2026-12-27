require('dotenv').config();
const express=require('express'),mongoose=require('mongoose'),bcrypt=require('bcryptjs'),jwt=require('jsonwebtoken'),
cookie=require('cookie-parser'),helmet=require('helmet'),rl=require('express-rate-limit'),PDF=require('pdfkit');
const MONGO_URI=process.env.MONGO_URI||process.env.MONGODB_URI;
const {PORT=3000,NODE_ENV,AI_API_KEY,AI_MODEL}=process.env;
const JWT_SECRET=process.env.JWT_SECRET||((NODE_ENV==='production')?null:require('crypto').randomBytes(32).toString('hex'));
if(!JWT_SECRET||JWT_SECRET.length<32) throw Error('JWT_SECRET must be 32+ characters');
mongoose.set('sanitizeFilter',true); mongoose.set('strictQuery',true);
const S=(n,d)=>mongoose.model(n,new mongoose.Schema(d,{timestamps:true}));
const str={type:String,trim:true,maxlength:3000}, req={...str,required:true};
const M={
 admins:S('Admin',{email:{...req,unique:true},hash:req}),
 services:S('Service',{title:req,description:str,price:{type:Number,min:0}}),
 founders:S('Founder',{name:req,role:str,bio:str,photo:str,link:str}),
 projects:S('Project',{title:req,category:str,description:str,tech:str,image:str}),
 reviews:S('Review',{name:req,text:req,rating:{type:Number,min:1,max:5},logo:str,approved:{type:Boolean,default:false}}),
 inquiries:S('ContactInquiry',{name:req,email:req,phone:req,service:str,budget:str,description:req,status:{...str,default:'new'},notes:str}),
 settings:S('WebsiteSetting',{key:{...req,unique:true},value:str})};
const Invoice=S('Invoice',{number:{type:String,unique:true},date:str,client:{name:req,email:str,phone:str,address:str},project:str,
 items:[{description:req,qty:{type:Number,min:0},price:{type:Number,min:0}}],discount:Number,tax:Number,subtotal:Number,total:Number,
 status:{type:String,enum:['unpaid','partial','paid','cancelled'],default:'unpaid'},terms:str,notes:str});
const Counter=mongoose.model('Counter',new mongoose.Schema({_id:String,n:Number}));
const Audit=S('AuditLog',{admin:str,action:str,target:str});

const app=express(); app.set('trust proxy',1);
app.use(helmet(),express.json({limit:'50kb'}),cookie(),express.static('public'));
const limit=(max,min=15)=>rl({windowMs:min*6e4,limit:max});
const h=f=>(q,r,n)=>f(q,r,n).catch(n);
const s=v=>typeof v==='string'?v.slice(0,3000):'';
const pick=(b,keys)=>Object.fromEntries(keys.filter(k=>typeof b[k]==='string').map(k=>[k,s(b[k])]));
const asksForContact=m=>/(phone(?:\s*(?:no|number))?|mobile\s*number|(?:my|your|the)\s*number|call(?:\s+(?:me|you|us))?|contact\s*(?:details|info|number|you)|how.{0,20}contact|email(?:\s+address)?|whatsapp|reach\s+you|speak\s+to\s+you|ফোন(?:\s*নম্বর)?|নম্বর|নাম্বার|যোগাযোগ|কল|ইমেইল|হোয়াটসঅ্যাপ|হোয়াটসঅ্যাপ)/i.test(m);
const localChat=m=>{
 const bangla=/[\u0980-\u09FF]/.test(m),v=m.toLowerCase();
 if(asksForContact(m)){
  if(/email|ইমেইল/i.test(m))return 'Email us at titrotech@gmail.com.';
  if(/whatsapp|হোয়াটসঅ্যাপ|হোয়াটসঅ্যাপ/i.test(m))return 'WhatsApp us at +91 76997 26746: https://wa.me/917699726746';
  if(/phone|mobile|number|call|ফোন|নম্বর|নাম্বার|কল/i.test(m))return 'You can call us at +91 76997 26746.';
  return 'You can call or WhatsApp us at +91 76997 26746, or email titrotech@gmail.com.';
 }
 const prices=/(price|pricing|cost|rate|charge|budget|দাম|মূল্য|খরচ|প্রাইস)/i.test(v);
 if(prices)return bangla?'শুরুর মূল্য: website ₹৫,০০০, mobile app ₹৭,০০০, আর custom software ₹১০,০০০। চূড়ান্ত মূল্য project-এর feature ও scope অনুযায়ী নির্ধারিত হয়।':'Starting prices: website ₹5,000, mobile app ₹7,000, and custom software ₹10,000. Final pricing depends on the project scope and features.';
 if(/wild\s*mine|portfolio|project|ওয়াইল্ডমাইন|ওয়াইল্ডমাইন|প্রজেক্ট|পোর্টফোলিও/i.test(v))return bangla?'Wildmine Studio-এর business website TitroTech তৈরি করেছে। Work section-এ project-টি দেখতে পারেন।':'TitroTech built the business website for Wildmine Studio. You can see it in the Work section.';
 if(/website|web\s*site|site|ওয়েবসাইট|ওয়েবসাইট|ওয়েব|ওয়েব/i.test(v))return bangla?'TitroTech business, portfolio, e-commerce ও custom website তৈরি করে। Website-এর শুরুর মূল্য ₹৫,০০০; feature ও scope অনুযায়ী চূড়ান্ত মূল্য বদলায়।':'TitroTech builds business, portfolio, e-commerce, and custom websites. Website projects start at ₹5,000; final pricing depends on scope.';
 if(/app|application|অ্যাপ/i.test(v))return bangla?'TitroTech mobile app তৈরি করে, যার শুরুর মূল্য ₹৭,০০০। চূড়ান্ত মূল্য feature ও scope-এর ওপর নির্ভর করে।':'TitroTech builds mobile apps starting at ₹7,000. Final pricing depends on the required features and scope.';
 if(/software|automation|dashboard|সফটওয়্যার|সফটওয়্যার/i.test(v))return bangla?'TitroTech custom software, dashboard ও automation তৈরি করে। Custom software-এর শুরুর মূল্য ₹১০,০০০; scope অনুযায়ী চূড়ান্ত মূল্য নির্ধারিত হয়।':'TitroTech builds custom software, dashboards, and automation, starting at ₹10,000. Final pricing depends on scope.';
 if(/service|services|titrotech|what do you|who are you|সেবা|কী করেন|কি করেন/i.test(v))return bangla?'TitroTech website, mobile app ও custom software তৈরি করে। প্রতিটি কাজের মূল্য project scope অনুযায়ী নির্ধারিত হয়।':'TitroTech builds websites, mobile apps, and custom software for businesses. Pricing depends on each project’s scope.';
 if(/^(hi|hello|hey|হাই|হ্যালো|নমস্কার)[!. ]*$/i.test(v))return bangla?'হ্যালো! TitroTech-এর service, pricing বা project সম্পর্কে কী জানতে চান?':'Hi! What would you like to know about TitroTech’s services, pricing, or projects?';
 return bangla?'আমি TitroTech-এর website, service, pricing ও project সম্পর্কে সাহায্য করতে পারি। কী জানতে চান?':'I can help with questions about TitroTech’s website, services, pricing, and projects. What would you like to know?';
};
const redactUnrequestedContact=(reply,m)=>{
 const wantsPhone=/(phone(?:\s*(?:no|number))?|mobile\s*number|(?:my|your|the)\s*number|call|ফোন|নম্বর|নাম্বার|কল)/i.test(m);
 const wantsEmail=/email/i.test(m),wantsWhatsApp=/whatsapp|হোয়াটসঅ্যাপ|হোয়াটসঅ্যাপ/i.test(m);
 const general=asksForContact(m)&&!wantsPhone&&!wantsEmail&&!wantsWhatsApp;
 let text=reply;
 if(!wantsPhone&&!wantsWhatsApp&&!general)text=text.replace(/\+?\d(?:[\s().-]*\d){9,}/g,'');
 if(!wantsEmail&&!general)text=text.replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi,'');
 if(!wantsWhatsApp&&!general)text=text.replace(/https?:\/\/(?:wa\.me|www\.whatsapp\.com)[^\s]*/gi,'');
 return text.replace(/\s+([,.!?])/g,'$1').replace(/\s{2,}/g,' ').trim();
};

app.get('/api/public',h(async(q,r)=>{
 if(!MONGO_URI)return r.json({services:[],founders:[],projects:[],reviews:[],settings:[]});
 r.json({services:await M.services.find().sort('-createdAt'),founders:await M.founders.find().sort('-createdAt'),projects:await M.projects.find().sort('-createdAt'),
  reviews:await M.reviews.find({approved:true}).sort('-createdAt'),settings:await M.settings.find()})}));
app.post('/api/inquiries',limit(5),h(async(q,r)=>{
 const data=pick(q.body,['name','email','phone','service','budget','description']);
 if(!data.name||!data.email||!data.phone||!data.description)return r.status(400).json({error:'Name, email, phone and project description are required'});
 const inquiry=await M.inquiries.create(data);
 r.status(201).json({ok:true,id:inquiry.id})}));
app.get('/api/inquiries/:id/pdf',h(async(q,r)=>{
 const d=await M.inquiries.findById(q.params.id);
 if(!d)return r.sendStatus(404);
 r.type('pdf').attachment('TitroTech-Inquiry.pdf');
 inquiryPdf(d,r)}));
function inquiryPdf(d,out){
 const p=new PDF({size:'A4',margins:{top:116,right:50,bottom:76,left:50},bufferPages:true});
 p.pipe(out);
 p.info.Title='TitroTech Project Inquiry';
 p.info.Author='TitroTech';
 const pageWidth=p.page.width,left=50,right=pageWidth-50,contentWidth=right-left;
 const purple='#6658dc',coral='#ee8061',ink='#20243a',muted='#687087',line='#e8e8f0',soft='#f7f6fc';
 const drawContinuation=()=>{
  p.save().rect(0,0,pageWidth,70).fill(purple);
  p.fillColor('#fff').font('Helvetica-Bold').fontSize(16).text('TitroTech',left,25,{lineBreak:false});
  p.fillColor('#e6e2ff').font('Helvetica').fontSize(9).text('PROJECT INQUIRY',right-100,30,{width:100,align:'right',lineBreak:false});
  p.restore();p.y=p.page.margins.top;
 };
 p.on('pageAdded',drawContinuation);
 p.save().rect(0,0,pageWidth,112).fill(purple);
 p.circle(left+15,38,15).fill(coral);
 p.fillColor('#fff').font('Helvetica-Bold').fontSize(14).text('T',left+10,29,{lineBreak:false});
 p.fillColor('#fff').font('Helvetica-Bold').fontSize(23).text('TitroTech',left+40,26,{lineBreak:false});
 p.fillColor('#e9e6ff').font('Helvetica').fontSize(9).text('WEBSITES  ·  APPS  ·  CUSTOM SOFTWARE',left+41,57,{lineBreak:false});
 p.fillColor('#e9e6ff').font('Helvetica-Bold').fontSize(9).text('PROJECT INQUIRY',right-115,34,{width:115,align:'right',lineBreak:false});
 p.restore();
 p.fillColor(ink).font('Helvetica-Bold').fontSize(22).text('Inquiry received',left,132,{lineBreak:false});
 p.fillColor(muted).font('Helvetica').fontSize(10).text('A summary of the project details you shared with TitroTech.',left,161,{lineBreak:false});
 const submitted=d.createdAt?new Date(d.createdAt).toLocaleString('en-IN',{dateStyle:'medium',timeStyle:'short'}):'';
 p.fillColor(muted).font('Helvetica').fontSize(8).text(`REFERENCE  ${String(d._id||'').toUpperCase()}     ·     SUBMITTED  ${submitted}`,left,176,{width:contentWidth,lineBreak:false});
 let y=190;
 const gap=14,colWidth=(contentWidth-gap)/2;
 const fields=[
  ['CLIENT NAME',d.name],['EMAIL ADDRESS',d.email],
  ['PHONE NUMBER',d.phone],['SERVICE',d.service],
  ['ESTIMATED BUDGET',d.budget||'Not provided'],['STATUS',(d.status||'new').toUpperCase()]
 ];
 for(let row=0;row<3;row++){
  const pair=fields.slice(row*2,row*2+2);
  const heights=pair.map(([,value])=>{
   p.font('Helvetica').fontSize(11);
   return Math.max(43,p.heightOfString(String(value||'-'),{width:colWidth-28})+27)
  });
  const rowHeight=Math.max(...heights);
  p.roundedRect(left,y,contentWidth,rowHeight,8).fillAndStroke(soft,line);
  pair.forEach(([label,value],index)=>{
   const x=left+index*(colWidth+gap);
   if(index)p.moveTo(x-gap/2,y+10).lineTo(x-gap/2,y+rowHeight-10).lineWidth(.7).strokeColor(line).stroke();
   p.fillColor(muted).font('Helvetica-Bold').fontSize(8).text(label,x+14,y+10,{width:colWidth-28,lineBreak:false});
   p.fillColor(ink).font('Helvetica').fontSize(11).text(String(value||'-'),x+14,y+24,{width:colWidth-28,lineGap:2});
  });
  y+=rowHeight+9;
 }
 y+=12;
 p.fillColor(ink).font('Helvetica-Bold').fontSize(14).text('Project description',left,y,{lineBreak:false});
 y+=25;
 const description=String(d.description||'-');
 p.font('Helvetica').fontSize(11);
 let descriptionHeight=p.heightOfString(description,{width:contentWidth-32,lineGap:4});
 if(y+descriptionHeight+32>p.page.height-p.page.margins.bottom){
  p.addPage();y=p.y;
  p.fillColor(ink).font('Helvetica-Bold').fontSize(14).text('Project description',left,y,{lineBreak:false});
  y+=25;
  descriptionHeight=p.heightOfString(description,{width:contentWidth-32,lineGap:4});
 }
 const cardHeight=descriptionHeight+20;
 p.roundedRect(left,y,contentWidth,cardHeight,8).fillAndStroke('#fff',line);
 p.rect(left,y+8,3,cardHeight-16).fill(coral);
 p.fillColor('#41465c').font('Helvetica').fontSize(11).text(description,left+16,y+10,{width:contentWidth-32,lineGap:4});
 const range=p.bufferedPageRange();
 for(let i=range.start;i<range.start+range.count;i++){
  p.switchToPage(i);
  const footerY=p.page.height-52;
  const bottomMargin=p.page.margins.bottom;
  p.page.margins.bottom=0;
  p.moveTo(left,footerY).lineTo(right,footerY).lineWidth(.7).strokeColor(line).stroke();
  p.fillColor(muted).font('Helvetica').fontSize(8).text('TitroTech  ·  titrotech@gmail.com  ·  +91 76997 26746',left,footerY+12,{lineBreak:false});
  p.fillColor(muted).fontSize(8).text(`${i-range.start+1} / ${range.count}`,right-40,footerY+12,{width:40,align:'right',lineBreak:false});
  p.page.margins.bottom=bottomMargin;
 }
 p.end()}
app.post('/api/reviews',limit(3),h(async(q,r)=>{
 const data={...pick(q.body,['name','text']),rating:Number(q.body.rating),approved:false};
 if(!data.name||!data.text||!Number.isInteger(data.rating)||data.rating<1||data.rating>5)return r.status(400).json({error:'Name, review and a rating from 1 to 5 are required'});
 await M.reviews.create(data);r.status(201).json({ok:true})}));
app.post('/api/chat',limit(15),h(async(q,r)=>{const m=s(q.body.message).slice(0,500);
 if(!m) return r.status(400).json({error:'Empty message'});
 if(!AI_API_KEY) return r.json({reply:localChat(m)});
 try{
  const a=await fetch('https://api.anthropic.com/v1/messages',{method:'POST',signal:AbortSignal.timeout(20000),
   headers:{'content-type':'application/json','x-api-key':AI_API_KEY,'anthropic-version':'2023-06-01'},
   body:JSON.stringify({model:AI_MODEL,max_tokens:300,messages:[{role:'user',content:m}],system:'You are TitroTech website assistant. Answer only questions about this website, TitroTech services (websites from Rs 5000, mobile apps from Rs 7000, custom software from Rs 10000), pricing, or the Wildmine Studio website project. Final prices depend on scope. If asked something unrelated, politely redirect to TitroTech. Match the user’s language. Do not invent details, promises, or achievements. IMPORTANT: Never volunteer any phone number, email, WhatsApp link, or other contact detail. Share only the specific contact information the user explicitly asks for; otherwise do not mention contact details at all.'})});
  if(!a.ok) return r.json({reply:localChat(m)});
  const reply=(await a.json()).content.map(c=>c.text||'').join('');
  r.json({reply:redactUnrequestedContact(reply,m)||localChat(m)})
 }catch{
  r.json({reply:localChat(m)});
 }}));

app.post('/api/login',limit(5),h(async(q,r)=>{const u=await M.admins.findOne({email:s(q.body.email)});
 if(!u||!await bcrypt.compare(s(q.body.password),u.hash)) return r.status(401).json({error:'Wrong email or password'});
 r.cookie('t',jwt.sign({email:u.email,role:'admin'},JWT_SECRET,{expiresIn:'2h'}),{httpOnly:true,sameSite:'strict',secure:NODE_ENV==='production',maxAge:72e5}).json({ok:true})}));
app.post('/api/logout',(q,r)=>r.clearCookie('t').json({ok:true}));

const adm=express.Router(); app.use('/api/admin',limit(300),adm);
adm.use((q,r,n)=>{try{q.user=jwt.verify(q.cookies.t,JWT_SECRET,{algorithms:['HS256']});if(q.user.role!=='admin')throw 0;n()}catch{r.status(401).json({error:'Login required'})}});
const log=(q,action,target)=>Audit.create({admin:q.user.email,action,target:String(target)});
const calc=b=>{const items=(Array.isArray(b.items)?b.items:[]).slice(0,50).map(i=>({description:s(i.description),qty:Math.max(0,+i.qty||0),price:Math.max(0,+i.price||0)}));
 const subtotal=items.reduce((a,i)=>a+i.qty*i.price,0),discount=Math.min(subtotal,Math.max(0,+b.discount||0)),tax=Math.max(0,+b.tax||0);
 return {items,subtotal,discount,tax,total:Math.round((subtotal-discount)*(1+tax/100)*100)/100,client:pick(b.client||{},['name','email','phone','address']),...pick(b,['project','status','terms','notes','date'])}};
adm.get('/stats',h(async(q,r)=>r.json({inquiries:await M.inquiries.countDocuments(),newInquiries:await M.inquiries.countDocuments({status:'new'}),
 projects:await M.projects.countDocuments(),reviews:await M.reviews.countDocuments(),pendingReviews:await M.reviews.countDocuments({approved:false}),invoices:await Invoice.countDocuments()})));
adm.get('/invoices',h(async(q,r)=>r.json(await Invoice.find().sort('-createdAt'))));
adm.post('/invoices',h(async(q,r)=>{const data=calc(q.body);if(!data.items.length||!data.client.name)return r.status(400).json({error:'Client name and an item are required'});
 const y=new Date().getFullYear(),c=await Counter.findByIdAndUpdate('inv'+y,{$inc:{n:1}},{upsert:true,new:true});
 const d=await Invoice.create({...data,number:`TT-${y}-${String(c.n).padStart(4,'0')}`});await log(q,'create invoice',d.number);r.status(201).json(d)}));
adm.put('/invoices/:id',h(async(q,r)=>{const d=await Invoice.findById(q.params.id);if(!d)return r.sendStatus(404);
 const before=JSON.stringify(d);d.set(calc({...d.toObject(),...q.body}));await d.save();await log(q,'edit invoice, before: '+before,d.number);r.json(d)}));
adm.get('/invoices/:id/pdf',h(async(q,r)=>{const d=await Invoice.findById(q.params.id);if(!d)return r.sendStatus(404);
 r.type('pdf').attachment(d.number+'.pdf');pdf(d,r)}));
function pdf(d,out){const p=new PDF({size:'A4',margin:50});p.pipe(out);const rs=n=>'Rs. '+Number(n||0).toLocaleString('en-IN');
 p.rect(0,0,595,90).fill('#0a5bd3').fillColor('#fff').fontSize(26).text('TitroTech',50,30).fontSize(10).text('7699726746\ntitrotech@gmail.com',400,32);
 p.fillColor('#111').fontSize(18).text('Invoice '+d.number,50,115).fontSize(10).text(`Date: ${d.date||d.createdAt?.toISOString().slice(0,10)||''}\nStatus: ${d.status}`).moveDown();
 p.text(['Bill to:',d.client.name,d.client.email,d.client.phone,d.client.address,d.project&&'Project: '+d.project].filter(Boolean).join('\n')).moveDown();
 for(const i of d.items){const y=p.y;p.text(i.description,50,y,{width:280});const next=p.y;p.text(`${i.qty} x ${rs(i.price)}`,340,y).text(rs(i.qty*i.price),460,y);p.x=50;p.y=Math.max(next,p.y)+6}
 p.moveDown().text(`Subtotal: ${rs(d.subtotal)}\nDiscount: ${rs(d.discount)}\nTax: ${d.tax||0}%`,50).fontSize(14).text('Grand total: '+rs(d.total));
 p.moveDown().fontSize(10).text([d.terms&&'Terms: '+d.terms,d.notes&&'Notes: '+d.notes].filter(Boolean).join('\n'));p.end()}
const model=(q,r,n)=>{if(!Object.hasOwn(M,q.params.type)||q.params.type==='admins')return r.sendStatus(404);q.M=M[q.params.type];n()};
adm.get('/:type',model,h(async(q,r)=>r.json(await q.M.find().sort('-createdAt'))));
adm.post('/:type',model,h(async(q,r)=>{const d=await q.M.create(q.body);await log(q,'create '+q.params.type,d.id);r.status(201).json(d)}));
adm.put('/:type/:id',model,h(async(q,r)=>{const d=await q.M.findById(q.params.id);if(!d)return r.sendStatus(404);d.set(q.body);await d.save();await log(q,'edit '+q.params.type,d.id);r.json(d)}));
adm.delete('/:type/:id',model,h(async(q,r)=>{await q.M.findByIdAndDelete(q.params.id);await log(q,'delete '+q.params.type,q.params.id);r.json({ok:true})}));
app.use((e,q,r,n)=>{console.error(e.message);const bad=['ValidationError','CastError'].includes(e.name)||e.status<500;r.status(bad?400:500).json({error:bad?'Check the details and try again':'Server error'})});
module.exports={app,pdf,inquiryPdf,localChat,redactUnrequestedContact};
if(require.main===module){
 const start=()=>app.listen(PORT,()=>console.log(`TitroTech running at http://localhost:${PORT}`));
 if(!MONGO_URI){
  console.warn('MONGO_URI is not set. Starting local UI preview without database/API data.');
  start();
 }else mongoose.connect(MONGO_URI,{dbName:'titrotech'}).then(start).catch(e=>{console.error('Database connection failed:',e.message);process.exitCode=1});
}
