const $ = (s,root=document)=>root.querySelector(s);
const $$ = (s,root=document)=>[...root.querySelectorAll(s)];
const dict = {
 en:{welcome:"YOUR FREE LEARNING SPACE",heroTitle:"Learn something new every day.",heroSub:"Courses, videos, PDF notes, exams and certificates in one place.",explore:"Explore courses",points:"My points",completed:"Lessons completed",certificates:"Certificates",learn:"LEARN",courses:"Courses",rankings:"COMMUNITY",leaderboard:"Student leaderboard",yourSpace:"YOUR SPACE",myCertificates:"My certificates"},
 te:{welcome:"మీ ఉచిత అభ్యాస వేదిక",heroTitle:"ప్రతిరోజూ కొత్త విషయం నేర్చుకోండి.",heroSub:"కోర్సులు, వీడియోలు, PDF నోట్స్, పరీక్షలు, సర్టిఫికెట్లు ఒకేచోట.",explore:"కోర్సులు చూడండి",points:"నా పాయింట్లు",completed:"పూర్తి చేసిన పాఠాలు",certificates:"సర్టిఫికెట్లు",learn:"నేర్చుకోండి",courses:"కోర్సులు",rankings:"సమాజం",leaderboard:"విద్యార్థుల ర్యాంకింగ్",yourSpace:"మీ విభాగం",myCertificates:"నా సర్టిఫికెట్లు"}
};
let lang=localStorage.getItem("bennyLang")||"en", supa=null, user=null, profile=null, courses=[], activeCourse=null;
const configured=window.BENNY_CONFIG && !window.BENNY_CONFIG.SUPABASE_URL.includes("YOUR-PROJECT") && !window.BENNY_CONFIG.SUPABASE_ANON_KEY.includes("YOUR_");
function toast(msg){const t=$("#toast");t.textContent=msg;t.classList.add("show");setTimeout(()=>t.classList.remove("show"),3200)}
function tr(key){return (dict[lang]||dict.en)[key]||key}
function applyLanguage(){document.documentElement.lang=lang==="te"?"te":"en";$$("[data-i18n]").forEach(el=>el.textContent=tr(el.dataset.i18n));$("#languageSelect").value=lang;$("#courseSearch").placeholder=lang==="te"?"కోర్సులు వెతకండి...":"Search courses..."}
$("#languageSelect").addEventListener("change",e=>{lang=e.target.value;localStorage.setItem("bennyLang",lang);applyLanguage()});
$$("[data-close]").forEach(b=>b.onclick=()=>$("#"+b.dataset.close).close());
$("#loginOpen").onclick=()=>$("#authDialog").showModal();
$("#authForm").addEventListener("submit",async e=>{e.preventDefault();if(!supa)return;const fd=new FormData(e.currentTarget),email=fd.get("email"),password=fd.get("password"),mode=e.submitter?.value||"login";$("#authMessage").textContent="Please wait…";const result=mode==="signup"?await supa.auth.signUp({email,password}):await supa.auth.signInWithPassword({email,password});$("#authMessage").textContent=result.error?result.error.message:(mode==="signup"?"Check your email to confirm your account.":"Signed in.");if(!result.error&&mode==="login")$("#authDialog").close();});
$("#googleLogin").onclick=async()=>{if(!supa)return;const {error}=await supa.auth.signInWithOAuth({provider:"google",options:{redirectTo:location.origin+location.pathname}});if(error)toast(error.message)};
$("#logoutBtn").onclick=async()=>{await supa.auth.signOut();};
function setSession(session){user=session?.user||null;$("#loginOpen").classList.toggle("hidden",!!user);$("#logoutBtn").classList.toggle("hidden",!user);$("#dashboard").classList.toggle("hidden",!user);$("#authNotice").classList.toggle("hidden",configured);if(user)loadProfileAndData();else{profile=null;$("#adminPanel").classList.add("hidden");$("#myPoints").textContent="0";$("#myCompleted").textContent="0";$("#myCertificates").textContent="0";loadCourses();}}
async function init(){
 applyLanguage();
 if(!configured||!window.supabase){$("#authNotice").classList.remove("hidden");courses=sampleCourses;renderCourses();return;}
 supa=window.supabase.createClient(BENNY_CONFIG.SUPABASE_URL,BENNY_CONFIG.SUPABASE_ANON_KEY);
 const {data:{session}}=await supa.auth.getSession();setSession(session);
 supa.auth.onAuthStateChange((_event,session)=>setSession(session));
 await loadCourses();
}
const sampleCourses=[
 {id:"demo-python",title:"Python Basics",description:"Learn programming fundamentals.",level:"Beginner",lessons:[{id:"d1",title:"What is Python?",content:"Python is a beginner-friendly programming language used for automation, web development and data analysis.",video_url:null,pdf_path:null}]},
 {id:"demo-java",title:"Java Fundamentals",description:"Learn Java syntax and core concepts.",level:"Beginner",lessons:[{id:"d2",title:"Introduction to Java",content:"Java is a general-purpose language. A Java program commonly starts from the main method.",video_url:null,pdf_path:null}]},
 {id:"demo-web",title:"HTML & CSS",description:"Build and style web pages.",level:"Beginner",lessons:[]},
 {id:"demo-science",title:"Basic Science",description:"Explore everyday scientific concepts.",level:"Foundation",lessons:[]}
];
async function loadProfileAndData(){if(!supa||!user)return;const {data}=await supa.from("profiles").select("*").eq("id",user.id).maybeSingle();profile=data;$("#adminPanel").classList.toggle("hidden",profile?.role!=="admin");await loadCourses();await loadStats();await loadLeaderboard();await loadCertificates();}
async function loadCourses(){
 if(!supa){courses=sampleCourses;renderCourses();return;}
 const {data,error}=await supa.from("courses").select("*,lessons(*)").eq("published",true).order("created_at",{ascending:false});
 if(error){toast("Could not load courses: "+error.message);courses=[];}else courses=data||[];
 renderCourses();populateAdminSelects();
}
function renderCourses(filter=""){
 const list=courses.filter(c=>(c.title+" "+(c.description||"")).toLowerCase().includes(filter.toLowerCase()));
 $("#courseGrid").innerHTML=list.length?list.map(c=>`<article class="course-card"><div class="course-symbol">🎓</div><span class="pill">${esc(c.level||"Course")}</span><h3>${esc(c.title)}</h3><p>${esc(c.description||"Explore this course and practise your skills.")}</p><small>${(c.lessons||[]).length} lessons</small><button class="btn btn-primary open-course" data-id="${esc(c.id)}">Open course</button></article>`).join(""):'<div class="empty">No courses found. Try another search.</div>';
 $$(".open-course").forEach(b=>b.onclick=()=>openCourse(b.dataset.id));
}
function esc(s=""){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
$("#courseSearch").addEventListener("input",e=>renderCourses(e.target.value));
function videoEmbed(url=""){
 try{const u=new URL(url);let id="";if(u.hostname.includes("youtu.be"))id=u.pathname.slice(1);else if(u.hostname.includes("youtube.com"))id=u.searchParams.get("v")||u.pathname.split("/").pop();if(id&&/^[\w-]{6,}$/.test(id))return `<div class="video-wrap"><iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}" title="Course video" allowfullscreen loading="lazy"></iframe></div>`;}catch{}return "";
}
async function openCourse(id){
 activeCourse=courses.find(c=>String(c.id)===String(id));if(!activeCourse)return;
 $("#courseTitle").textContent=activeCourse.title;$("#courseLevel").textContent=activeCourse.level||"COURSE";
 const lessons=(activeCourse.lessons||[]).sort((a,b)=>(a.position||0)-(b.position||0));
 $("#courseLessons").innerHTML=lessons.length?lessons.map((l,i)=>`<article class="lesson"><h3>${i+1}. ${esc(l.title)}</h3><p>${esc(l.content||"")}</p>${l.video_url?videoEmbed(l.video_url):""}${l.pdf_path?`<p><a target="_blank" rel="noopener" href="${supa.storage.from("study-pdfs").getPublicUrl(l.pdf_path).data.publicUrl}">📄 Open PDF notes</a></p>`:""}<button class="btn btn-outline mark-lesson" data-id="${esc(l.id)}">Mark complete (+10 points)</button></article>`).join(""):'<p class="muted">Lessons will appear here when the academy admin adds them.</p>';
 $$(".mark-lesson").forEach(b=>b.onclick=()=>completeLesson(b.dataset.id));
 $("#startExam").onclick=()=>openExam(activeCourse);
 $("#courseDialog").showModal();
}
async function completeLesson(lessonId){
 if(!user){toast("Please log in to save lesson progress.");return;}
 const {error}=await supa.rpc("complete_lesson",{p_lesson_id:lessonId});
 if(error){toast(error.message);return;}toast("Lesson completed! +10 points");await loadStats();await loadLeaderboard();
}
async function loadStats(){if(!user)return;const [p,c,cert]=await Promise.all([supa.from("profiles").select("points").eq("id",user.id).maybeSingle(),supa.from("lesson_completions").select("id",{count:"exact",head:true}).eq("user_id",user.id),supa.from("certificates").select("id",{count:"exact",head:true}).eq("user_id",user.id)]);$("#myPoints").textContent=p.data?.points||0;$("#myCompleted").textContent=c.count||0;$("#myCertificates").textContent=cert.count||0;}
async function loadLeaderboard(){if(!supa)return;const {data,error}=await supa.from("leaderboard").select("display_name,points").limit(10);if(error){$("#leaderboard").innerHTML='<p class="muted">Leaderboard will appear after database setup.</p>';return;}$("#leaderboard").innerHTML=data?.length?`<ol class="rank-list">${data.map(x=>`<li><span>${esc(x.display_name||"Student")}</span><b>${x.points||0} pts</b></li>`).join("")}</ol>`:'<p class="muted">No scores yet. Be the first learner!</p>';}
async function loadCertificates(){if(!user)return;const {data,error}=await supa.from("certificates").select("*,courses(title)").eq("user_id",user.id).order("issued_at",{ascending:false});if(error)return;$("#certificateList").innerHTML=data?.length?data.map(c=>`<div class="cert-row"><span>🏅 ${esc(c.courses?.title||"Course")}</span><button class="btn btn-outline print-cert" data-id="${c.id}">View / Print</button></div>`).join(""):'<p class="muted">Complete a course exam with a passing score to earn a certificate.</p>';$$(".print-cert").forEach(b=>b.onclick=()=>printCertificate(data.find(c=>c.id===b.dataset.id)));}
function printCertificate(c){const w=window.open("","_blank","width=900,height=650");if(!w){toast("Allow pop-ups to view certificate.");return;}w.document.write(`<html><head><title>BENNY ACADEMY Certificate</title><style>body{font-family:Georgia,serif;text-align:center;padding:55px;color:#172554}.box{border:10px double #3157d5;padding:55px}h1{font-size:42px}h2{font-size:30px;color:#3157d5}.muted{color:#65708a}</style></head><body><div class="box"><h1>BENNY ACADEMY</h1><p class="muted">CERTIFICATE OF COMPLETION</p><p>This certificate is proudly presented to</p><h2>${esc(user?.user_metadata?.full_name||user?.email||"Student")}</h2><p>for successfully completing</p><h2>${esc(c.courses?.title||"the course")}</h2><p>Issued: ${new Date(c.issued_at).toLocaleDateString()}</p><p class="muted">BENNY ACADEMY • Learn • Practise • Grow</p></div><script>window.print()<\/script></body></html>`);w.document.close();}
async function openExam(course){
 if(!user){toast("Please log in before taking an exam.");return;}
 const {data,error}=await supa.from("exam_questions").select("id,question,options").eq("course_id",course.id);
 if(error){toast(error.message);return;}if(!data?.length){toast("No exam questions have been added yet.");return;}
 $("#examTitle").textContent=course.title+" exam";
 $("#examQuestions").innerHTML=data.map((q,i)=>`<div class="question"><p>${i+1}. ${esc(q.question)}</p>${q.options.map((o,j)=>`<label><input type="radio" name="q-${q.id}" value="${j}" required> ${esc(o)}</label>`).join("")}</div>`).join("");
 $("#examResult").textContent="";$("#submitExam").disabled=false;$("#examDialog").showModal();
 $("#submitExam").onclick=async()=>{
  const answers=data.map(q=>({question_id:q.id,answer:Number($(`input[name="q-${q.id}"]:checked`)?.value??-1)}));
  if(answers.some(a=>a.answer<0)){toast("Please answer every question.");return;}
  const {data:result,error:err}=await supa.rpc("submit_course_exam",{p_course_id:course.id,p_answers:answers});
  if(err){toast(err.message);return;}
  $("#examResult").textContent=`Your score: ${result.score}% (${result.correct}/${result.total}). ${result.passed?"Congratulations! Certificate earned.":"Keep practising and try again."}`;
  $("#submitExam").disabled=true;await loadStats();await loadCertificates();await loadLeaderboard();
 };
}
function populateAdminSelects(){["#adminCourseSelect","#examCourseSelect"].forEach(sel=>$(sel).innerHTML=courses.map(c=>`<option value="${esc(c.id)}">${esc(c.title)}</option>`).join(""));$("#adminCourseList").innerHTML=courses.map(c=>`<p>${esc(c.title)} — ${(c.lessons||[]).length} lessons</p>`).join("");}
$("#courseForm").addEventListener("submit",async e=>{e.preventDefault();if(profile?.role!=="admin")return;const f=new FormData(e.currentTarget);const {error}=await supa.from("courses").insert({title:f.get("title"),description:f.get("description"),level:f.get("level"),created_by:user.id});if(error)toast(error.message);else{toast("Course created");e.currentTarget.reset();await loadCourses();}});
$("#lessonForm").addEventListener("submit",async e=>{e.preventDefault();if(profile?.role!=="admin")return;const f=new FormData(e.currentTarget),file=f.get("pdf");let pdf_path=null;if(file&&file.size){if(file.type!=="application/pdf"||file.size>15*1024*1024){toast("Choose a PDF smaller than 15 MB.");return;}pdf_path=`${user.id}/${crypto.randomUUID()}-${file.name.replace(/[^a-zA-Z0-9._-]/g,"_")}`;const up=await supa.storage.from("study-pdfs").upload(pdf_path,file,{contentType:"application/pdf"});if(up.error){toast(up.error.message);return;}}
 const {error}=await supa.from("lessons").insert({course_id:f.get("course_id"),title:f.get("title"),content:f.get("content"),video_url:f.get("video_url")||null,pdf_path,position:Date.now()});if(error)toast(error.message);else{toast("Lesson added");e.currentTarget.reset();await loadCourses();}});
$("#examForm").addEventListener("submit",async e=>{e.preventDefault();if(profile?.role!=="admin")return;const f=new FormData(e.currentTarget);const {data:question,error}=await supa.from("exam_questions").insert({course_id:f.get("course_id"),question:f.get("question"),options:[f.get("a"),f.get("b"),f.get("c"),f.get("d")]}).select("id").single();if(error){toast(error.message);return;}const key=await supa.from("exam_answer_keys").insert({question_id:question.id,correct_index:Number(f.get("correct"))});if(key.error)toast("Question saved, but answer key failed: "+key.error.message);else{toast("Exam question added");e.currentTarget.reset();}});
init();