const $=s=>document.querySelector(s);const DEMO=!!window.DEMO;
document.documentElement.classList.add('js');
const navItems=document.querySelectorAll('#links a[href^="#"]');
const io=new IntersectionObserver(es=>es.forEach(e=>{
 if(!e.isIntersecting)return;
 e.target.classList.add('in');
}),{threshold:.12});
document.querySelectorAll('.section').forEach(s=>io.observe(s));
let scrollFrame=false;
window.addEventListener('scroll',()=>{
 if(scrollFrame)return;
 scrollFrame=true;
 requestAnimationFrame(()=>{
  const maxScroll=document.documentElement.scrollHeight-window.innerHeight;
  document.documentElement.style.setProperty('--scroll-progress',maxScroll>0?String(window.scrollY/maxScroll):'0');
  document.querySelector('.nav').classList.toggle('is-scrolled',window.scrollY>8);
  const marker=window.innerHeight*.32;
  let currentSection=null;
  document.querySelectorAll('.section').forEach(section=>{
   const bounds=section.getBoundingClientRect();
   if(bounds.top<=marker&&bounds.bottom>marker)currentSection=section
  });
  navItems.forEach(a=>{a.classList.remove('active');a.removeAttribute('aria-current')});
  const active=currentSection&&document.querySelector(`#links a[href="#${currentSection.id}"]`);
  if(active&&!active.classList.contains('nav-cta')){
   active.classList.add('active');active.setAttribute('aria-current','location')
  }
  scrollFrame=false
 })
},{passive:true});
$('#menu').onclick=()=>{const open=$('#links').classList.toggle('open');$('#menu').setAttribute('aria-expanded',open);document.body.classList.toggle('menu-open',open)};
$('#links').onclick=()=>{$('#links').classList.remove('open');$('#menu').setAttribute('aria-expanded','false');document.body.classList.remove('menu-open')};
const post=async(u,b)=>{const r=await fetch(u,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(b)}),d=await r.json();if(!r.ok)throw Error(d.error||'Could not send');return d};
const addReviewCard=(name,text,rating,pending=false)=>{
 const a=document.createElement('blockquote');
 a.className=pending?'pending-review':'';
 const header=document.createElement('div');
 header.className='review-client';
 const avatar=document.createElement('span');
 avatar.className='review-avatar';
 avatar.setAttribute('aria-hidden','true');
 avatar.textContent=(name||'Client').trim().charAt(0).toUpperCase();
 const identity=document.createElement('div');
 const title=document.createElement('strong');
 title.textContent=`${name||'Verified client'} · ${rating||'5'}/5`;
 const status=document.createElement('span');
 status.textContent=pending?'Pending admin approval':'Verified client';
 identity.append(title,status);
 header.append(avatar,identity);
 const reviewText=document.createElement('p');
 reviewText.textContent=`“${text||''}”`;
 a.append(header,reviewText);
 $('#reviews').prepend(a);
};

for(const f of [$('#cf'),$('#rf')])f.onsubmit=async e=>{e.preventDefault();const o=f.querySelector('output');if(DEMO){o.textContent='Demo only: nothing was saved.';return}
 try{
  const formData=new FormData(f);
  const data=Object.fromEntries(formData);
  const result=await post(f.dataset.url,data);
  f.reset();
  if(f.id==='cf'&&result.id){
   o.innerHTML=`Sent. Thank you! <a class="download-inquiry" href="/api/inquiries/${encodeURIComponent(result.id)}/pdf" download>Download inquiry PDF <span>↓</span></a>`;
  }else{
   addReviewCard(data.name,data.text,Number(data.rating),true);
   o.textContent='Review submitted. It will appear publicly after approval.';
  }
 }catch(x){o.textContent=x.message}};
$('#fab').onclick=()=>{$('#chat').hidden=!$('#chat').hidden;$('#chat').querySelector('input').focus()};
$('#chat-close').onclick=()=>{$('#chat').hidden=true};
const say=(t,user=false)=>{const p=document.createElement('p');p.textContent=t;p.className=user?'user-message':'bot-message';$('#log').append(p);p.scrollIntoView({block:'nearest'})};
const demoReply=m=>{
 if(/email|ইমেইল/i.test(m))return 'Email us at titrotech@gmail.com.';
 if(/whatsapp|হোয়াটসঅ্যাপ|হোয়াটসঅ্যাপ/i.test(m))return 'WhatsApp us at +91 76997 26746: https://wa.me/917699726746';
 if(/phone|number|call|ফোন|নম্বর|যোগাযোগ|কল/i.test(m))return 'You can call us at +91 76997 26746.';
 if(/contact/i.test(m))return 'You can call or WhatsApp us at +91 76997 26746, or email titrotech@gmail.com.';
 if(/price|pricing|cost|দাম|মূল্য/i.test(m))return 'Starting prices: website ₹5,000, mobile app ₹7,000, and custom software ₹10,000. Final price depends on project scope.';
 if(/website|site|ওয়েবসাইট|ওয়েবসাইট/i.test(m))return 'TitroTech builds business, portfolio, e-commerce, and custom websites starting at ₹5,000.';
 if(/wildmine|wild mine|project|portfolio/i.test(m))return 'TitroTech built the business website for Wildmine Studio. See it in the Work section.';
 return 'I can answer questions about TitroTech services, pricing, and projects. What would you like to know?';
};
$('#ask').onsubmit=async e=>{e.preventDefault();const i=e.currentTarget.querySelector('input'),button=e.currentTarget.querySelector('button'),m=i.value.trim();if(!m)return;i.value='';say(m,true);
 if(DEMO)return say(demoReply(m));
 button.disabled=true;i.disabled=true;say('Thinking…');
 try{const reply=(await post('/api/chat',{message:m})).reply;const waiting=$('#log').lastElementChild;if(waiting?.textContent==='Thinking…')waiting.remove();say(reply)}
 catch(x){const waiting=$('#log').lastElementChild;if(waiting?.textContent==='Thinking…')waiting.remove();say(x.message)}
 finally{button.disabled=false;i.disabled=false;i.focus()}};
const card=(t,...l)=>{const a=document.createElement('article');for(const [tag,v] of [['h3',t],...l.map(x=>['p',x])])if(v){const e=document.createElement(tag);e.textContent=v;a.append(e)}return a};
const serviceCard=(x,n)=>{
 const a=document.createElement('article');a.className='service-card';
 const icon=document.createElement('div');icon.className='service-icon';icon.textContent=String(n+1).padStart(2,'0');
 const title=document.createElement('h3');title.textContent=x.title;
 const description=document.createElement('p');description.textContent=x.description||'A solution tailored to your business.';
 const points=document.createElement('div');points.className='service-points';
 ['Tailored solution','Built for growth'].forEach(text=>{const tag=document.createElement('span');tag.textContent=text;points.append(tag)});
 const price=document.createElement('strong');price.textContent=x.price==null?'Let’s discuss':'Starting from ₹'+Number(x.price).toLocaleString('en-IN');
 const link=document.createElement('a');link.href='#contact';link.textContent='Discuss your project →';
 a.append(icon,title,description,points,price,link);return a
};
if(!DEMO)fetch('/api/public').then(r=>r.ok?r.json():Promise.reject()).then(d=>{const fill=(id,list,f)=>list.length&&$(id).replaceChildren(...list.map(f));
 fill('#svc',d.services,serviceCard);fill('#founders',d.founders,x=>card(x.name,x.role,x.bio));
 fill('#projects',d.projects,x=>{
   if(/wildmine/i.test(x.title||'')){const a=document.createElement('article');a.className='project-card';a.innerHTML='<div class="project-preview"><div class="project-browser"><div class="browser-dots"><i></i><i></i><i></i></div><div class="project-logo-stage"><img src="wildmine-studio.jpeg" alt="Wildmine Studio logo"></div></div></div><div class="project-details"><div><span class="project-label">Featured project · Website</span><h3>Wildmine Studio</h3></div><p>A modern business website designed and developed by TitroTech for Wildmine Studio.</p><div class="project-facts"><div><span>Project</span><strong>Business website</strong></div><div><span>Delivered by</span><strong>TitroTech</strong></div><div><span>Experience</span><strong>Responsive design</strong></div></div></div>';return a}
   const a=document.createElement('article');a.className='project-card project-card-simple';
   const info=document.createElement('div');info.className='project-details';
   const label=document.createElement('span');label.className='project-label';label.textContent=x.category||'Project';
   const title=document.createElement('h3');title.textContent=x.title||'Project';
   const description=document.createElement('p');description.textContent=x.description||'';
   const tags=document.createElement('div');tags.className='project-tags';if(x.tech){const tag=document.createElement('span');tag.textContent=x.tech;tags.append(tag)}
   info.append(label,title,description,tags);a.append(info);return a
 });
 if(d.reviews.length){
  $('#reviews').replaceChildren(...d.reviews.map(x=>{
   const a=document.createElement('blockquote');
   const header=document.createElement('div');header.className='review-client';
   const avatar=document.createElement('span');avatar.className='review-avatar';avatar.setAttribute('aria-hidden','true');avatar.textContent=(x.name||'Client').trim().charAt(0).toUpperCase();
   const identity=document.createElement('div');
   const title=document.createElement('strong');title.textContent=`${x.name||'Verified client'} · ${x.rating||5}/5`;
   const status=document.createElement('span');status.textContent='Verified client';
   identity.append(title,status);header.append(avatar,identity);
   const text=document.createElement('p');text.textContent=`“${x.text||''}”`;a.append(header,text);return a
  }));
 }
}).catch(()=>{});
