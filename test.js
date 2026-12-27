process.env.JWT_SECRET='x'.repeat(40);const fs=require('fs'),path=require('path'),os=require('os'),assert=require('assert'),{app,pdf,inquiryPdf,localChat,redactUnrequestedContact}=require('./server');
assert.match(localChat('What services do you offer?'),/websites/i);
assert.match(localChat('What are your prices?'),/₹5,000/);
assert.doesNotMatch(localChat('What are your prices?'),/76997|titrotech@gmail\.com/i);
assert.doesNotMatch(localChat('Tell me a joke'),/76997|titrotech@gmail\.com/i);
assert.match(localChat('What is your phone number?'),/76997 26746/);
assert.match(localChat('What is your email?'),/titrotech@gmail\.com/);
assert.doesNotMatch(localChat('What is your email?'),/76997/);
assert.doesNotMatch(redactUnrequestedContact('Call +91 76997 26746 or email titrotech@gmail.com.','What services do you offer?'),/76997|titrotech@gmail\.com/i);
assert.match(redactUnrequestedContact('Phone +91 76997 26746; email titrotech@gmail.com.','What is your phone number?'),/76997 26746/);
assert.doesNotMatch(redactUnrequestedContact('Phone +91 76997 26746; email titrotech@gmail.com.','What is your phone number?'),/titrotech@gmail\.com/i);
assert.doesNotMatch(redactUnrequestedContact('Phone +91 76997 26746; email titrotech@gmail.com.','What is your email?'),/76997/);
const sv=app.listen(0,async()=>{const u='http://localhost:'+sv.address().port;
for(const [p,code] of [['/',200],['/admin.html',200],['/app.js',200],['/api/admin/invoices',401]])assert.equal((await fetch(u+p)).status,code,p);
if(!process.env.AI_API_KEY){
 const c=await fetch(u+'/api/chat',{method:'POST',headers:{'content-type':'application/json'},body:'{"message":"hi"}'});
 assert.equal(c.status,200);assert.doesNotMatch((await c.json()).reply,/76997|titrotech@gmail\.com/i);
}
const capturePdf=generate=>new Promise(resolve=>{const chunks=[],out=new (require('stream').Writable)({write(chunk,encoding,done){chunks.push(chunk);done()}});out.on('finish',()=>resolve(Buffer.concat(chunks)));generate(out)});
const inquiryBuffer=await capturePdf(out=>inquiryPdf({name:'Test Client',email:'test@example.com',phone:'+91 00000 00000',service:'Custom software',budget:'Test',description:'Client needs a custom application to manage inventory and reporting. '.repeat(45),createdAt:new Date()},out));
assert(inquiryBuffer.subarray(0,5).toString()==='%PDF-');
assert((inquiryBuffer.toString('latin1').match(/\/Type\s*\/Page\b/g)||[]).length<=2,'Long inquiry should stay readable in at most two pages');
const pdfPath=path.join(os.tmpdir(),'titrotech-test.pdf');
const f=fs.createWriteStream(pdfPath);pdf({number:'TT-TEST',client:{name:'Test'},items:[{description:'Site',qty:1,price:5000}],subtotal:5000,total:5000,status:'unpaid'},f);
f.on('finish',()=>{assert(fs.statSync(pdfPath).size>800);fs.unlinkSync(pdfPath);console.log('All smoke tests passed');sv.close()})});
