require('dotenv').config();const m=require('mongoose'),b=require('bcryptjs');
(async()=>{const {ADMIN_EMAIL:email,ADMIN_PASSWORD:pw}=process.env,uri=process.env.MONGO_URI||process.env.MONGODB_URI;if(!email||!pw||pw.length<12)throw Error('Set ADMIN_EMAIL and ADMIN_PASSWORD (12+ chars)');if(!uri)throw Error('MONGO_URI is required');
await m.connect(uri,{dbName:'titrotech'});await m.connection.collection('admins').updateOne({email},{$set:{email,hash:await b.hash(pw,12)}},{upsert:true});console.log('Admin ready');await m.disconnect()})();
