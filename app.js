(() => {
  'use strict';
  const weeks = window.BARTO_CURRICULUM || [];
  const lessons = weeks.flatMap(w => w.days);
  const STORE_KEY = 'bartos-english-quest-summer-v1';
  const SKILLS = ['Vocabulary','Listening','Reading','Speaking','Writing'];
  const STAGE_NAMES = ['Warm-up','Word blocks','Read & discover','Speak it','Challenge'];
  const STAGE_ICONS = ['🧠','🧱','🔬','🗣️','🏆'];
  const AWARDS = [
    ['first-block','🧱','First Block','Complete your first mission.'],
    ['three-day','🔥','3-Day Streak','Practise on three different days in a row.'],
    ['seven-day','🌟','7-Day Streak','Practise for seven different days in a row.'],
    ['week-one','🌱','Meadow Explorer','Complete the first seven missions.'],
    ['word-collector','📚','Word Collector','Complete 20 missions and collect new words.'],
    ['scientist','🔬','Junior Scientist','Complete all missions in the Living Lab week.'],
    ['biome-guardian','🌎','Biome Guardian','Complete the Biomes & Ecosystems week.'],
    ['engineer','⚙️','Master Builder','Complete the Engineering week.'],
    ['storyteller','📜','Story Keeper','Complete the Past Adventures week.'],
    ['researcher','🧬','Researcher','Complete the Research Project week.'],
    ['speaker','🎙️','Brave Speaker','Practise speaking in 20 missions.'],
    ['halfway','💎','Halfway Hero','Complete 42 missions.'],
    ['full-map','🗺️','World Explorer','Complete all 84 missions.'],
    ['final-boss','🏆','Bilingual Explorer','Defeat the final boss on Day 84.']
  ];
  const freshState = () => ({
    version:1, xp:0, emeralds:0, streak:0, bestStreak:0, lastCompletedDate:null,
    completed:{}, stages:{}, quizCorrect:{}, speakingCount:0, artifacts:[],
    skillPoints:{Vocabulary:0,Listening:0,Reading:0,Speaking:0,Writing:0},
    answers:{}, startedAt:new Date().toISOString(), preferredVoice:'en-US'
  });
  let state = loadState();
  let view = 'home';
  const shortcutView = new URLSearchParams(window.location.search || '').get('view');
  if (['home','world','achievements','progress'].includes(shortcutView)) view = shortcutView;
  let selectedWeek = null;
  let currentDay = 1;
  let activeStage = 0;
  let quizSelection = null;
  let quizFeedback = '';
  let deferredInstallPrompt = null;
  let timerSeconds = 600;
  let timerHandle = null;
  let timerRunning = false;
  let toastHandle = null;

  function loadState(){
    try { const raw=localStorage.getItem(STORE_KEY); if(!raw) return freshState(); const parsed=JSON.parse(raw); return {...freshState(),...parsed,skillPoints:{...freshState().skillPoints,...(parsed.skillPoints||{})}}; }
    catch(e){ return freshState(); }
  }
  function save(){ try{ localStorage.setItem(STORE_KEY,JSON.stringify(state)); }catch(e){ showToast('Progress could not be saved on this device.'); } }
  function esc(s){ return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
  function todayKey(){ const d=new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; }
  function yesterdayKey(){ const d=new Date(); d.setDate(d.getDate()-1); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; }
  function doneCount(){return Object.keys(state.completed).filter(k=>state.completed[k]).length;}
  function nextUnlocked(){return Math.min(84,doneCount()+1);}
  function isWeekDone(i){return weeks[i].days.every(d=>state.completed[d.id]);}
  function weekProgress(i){return weeks[i].days.filter(d=>state.completed[d.id]).length;}
  function level(){return Math.min(25,1+Math.floor(state.xp/180));}
  function xpToNext(){return state.xp%180;}
  function unlocks(){
    const n=doneCount();
    return {
      'first-block':n>=1,'three-day':(state.bestStreak||state.streak)>=3,'seven-day':(state.bestStreak||state.streak)>=7,
      'week-one':isWeekDone(0),'word-collector':n>=20,'scientist':isWeekDone(3),
      'biome-guardian':isWeekDone(5),'engineer':isWeekDone(8),'storyteller':isWeekDone(9),
      'researcher':isWeekDone(10),'speaker':state.speakingCount>=20,'halfway':n>=42,
      'full-map':n>=84,'final-boss':!!state.completed['day-84']
    };
  }
  function currentLesson(){return lessons[currentDay-1]||lessons[0];}
  function getStages(day){return state.stages[day]||[false,false,false,false,false];}
  function nav(){return `<nav class="bottom-nav" aria-label="Main navigation"><div class="nav-inner">
    ${[['home','🏠','Home'],['world','🗺️','World'],['achievements','🏆','Achievements'],['progress','📊','Progress']].map(([id,ic,label])=>`<button class="nav-btn ${view===id?'active':''}" data-action="nav" data-view="${id}" aria-current="${view===id?'page':'false'}"><span>${ic}</span><span>${label}</span></button>`).join('')}
  </div></nav>`;}
  function header(){return `<header class="topbar"><div class="brand"><div class="brand-icon">B!</div><div><div class="brand-name">BARTO'S ENGLISH QUEST</div><div class="brand-sub">SUMMER EXPLORER · 10 MIN / DAY</div></div></div><div class="top-actions"><span class="pill">⭐ LEVEL ${level()}</span><button id="installBtn" class="install-btn" data-action="install" hidden>⬇ Install app</button></div></header>`;}
  function progressBar(p){return `<div class="progress-track"><div class="progress-fill" style="width:${Math.max(0,Math.min(100,p))}%"></div></div>`;}
  function home(){
    const n=doneCount(), unlocked=nextUnlocked(), lesson=lessons[Math.min(unlocked-1,83)], week=weeks[Math.floor((lesson.day-1)/7)];
    const completedToday=Object.values(state.completed).some(Boolean)&&state.lastCompletedDate===todayKey();
    const latest=Object.keys(state.completed).filter(k=>state.completed[k]).sort((a,b)=>Number(a.split('-')[1])-Number(b.split('-')[1])).slice(-4).reverse();
    const wstrip=weeks.map((w,i)=>`<div class="week-chip ${isWeekDone(i)?'done':''} ${Math.floor((unlocked-1)/7)===i?'current':''}"><div class="w-icon">${w.icon}</div><strong>WEEK ${i+1}</strong><span>${weekProgress(i)}/7 missions</span></div>`).join('');
    return `${header()}<section class="hero"><div class="hero-content"><div class="eyebrow">🌿 SUMMER 2026–27 · 12-WEEK ADVENTURE</div><h1>Hey, Barto!<br>Ready to explore?</h1><p>Build worlds, investigate nature and level up your English. Ten minutes a day. One big summer quest.</p><div class="btn-row" style="margin-top:18px"><button class="btn btn-primary" data-action="open-lesson" data-day="${unlocked}">▶ ${n?'Continue quest':'Start your quest'}</button><button class="btn btn-secondary" data-action="nav" data-view="world">Explore the map</button></div></div><div class="hero-sticker" aria-hidden="true">🧪</div></section>
    <section class="stat-grid">
      <div class="stat-card"><div class="stat-label">⭐ Experience</div><div class="stat-value">${state.xp} XP</div><div class="stat-note">Level ${level()} · ${180-xpToNext()} XP to next</div></div>
      <div class="stat-card"><div class="stat-label">🔥 Streak</div><div class="stat-value">${state.streak} days</div><div class="stat-note">Keep your explorer habit</div></div>
      <div class="stat-card"><div class="stat-label">🧱 Missions</div><div class="stat-value">${n}/84</div><div class="stat-note">${Math.round(n/84*100)}% of the world</div></div>
      <div class="stat-card"><div class="stat-label">💚 Emeralds</div><div class="stat-value">${state.emeralds}</div><div class="stat-note">Quest rewards collected</div></div>
    </section>
    <div class="dashboard-grid"><div><div class="section-head"><div><h2>Today's mission</h2><p>${completedToday?'You already completed a mission today. Keep exploring!':'Your next block of progress starts here.'}</p></div><span class="pill">⏱ 10 MIN</span></div>
      <article class="card daily-card"><div class="daily-meta">DAY ${String(lesson.day).padStart(2,'0')} · WEEK ${week.number} · ${esc(week.title)}</div><h2>${esc(lesson.title)}</h2><p>${esc(lesson.goal)}</p><div class="daily-progress-row"><span>Summer journey</span><strong>${n} / 84</strong></div>${progressBar(n/84*100)}<div class="btn-row" style="margin-top:17px"><button class="btn btn-primary" data-action="open-lesson" data-day="${lesson.day}">${state.completed[lesson.id]?'Replay mission':'Start mission'} →</button><span class="pill">+30 XP</span></div></article>
      <div class="section-head"><div><h2>Your world map</h2><p>12 biomes · 84 daily missions</p></div><button class="btn btn-ghost" data-action="nav" data-view="world">View all</button></div><div class="week-strip">${wstrip}</div>
    </div><aside><div class="section-head"><div><h2>Explorer kit</h2><p>Your tools for today's quest</p></div></div><div class="quest-mini">
      <div class="quest-mini-item"><div class="quest-icon">🎧</div><div><strong>Listen & repeat</strong><span>Hear English words and sentences.</span></div></div>
      <div class="quest-mini-item"><div class="quest-icon">🔬</div><div><strong>Science discovery</strong><span>Learn real facts about our world.</span></div></div>
      <div class="quest-mini-item"><div class="quest-icon">🗣️</div><div><strong>Speak out loud</strong><span>Practise without recording your voice.</span></div></div>
      <div class="quest-mini-item"><div class="quest-icon">🏆</div><div><strong>Earn achievements</strong><span>Unlock badges as you progress.</span></div></div>
    </div><div class="section-head"><div><h2>Recent discoveries</h2><p>Completed missions</p></div></div><div class="card">${latest.length?latest.map(k=>{const l=lessons[Number(k.split('-')[1])-1];return `<div class="artifact-row"><div class="artifact-mark">✅</div><div><strong>${esc(l.title)}</strong><div class="tiny">Day ${l.day} · +30 XP earned</div></div></div>`}).join(''):'<div class="empty-state"><div class="big">🧭</div><strong>Your discoveries will appear here.</strong><div class="tiny">Complete your first mission to begin.</div></div>'}</div></aside></div>
    <div class="footer-note">Made for Barto · Your progress stays on this device.</div>`;
  }
  function world(){
    const unlocked=nextUnlocked();
    if(selectedWeek!==null){
      const w=weeks[selectedWeek];
      return `${header()}<div class="section-head"><div><div class="eyebrow">EXPEDITION ${selectedWeek+1} · DAYS ${w.range}</div><h2>${w.icon} ${esc(w.title)}</h2><p>${esc(w.focus)}</p></div><button class="btn btn-ghost" data-action="back-world">← All worlds</button></div><div class="world-grid">${w.days.map(d=>{const available=!!state.completed[d.id]||d.day<=unlocked;const done=!!state.completed[d.id];const isCurrent=d.day===unlocked;return `<article class="world-card ${available?'':'locked'} ${isCurrent?'current':''}"><div class="world-top"><span class="pill">DAY ${String(d.day).padStart(2,'0')}</span><span class="world-icon">${done?'✅':available?'🧭':'🔒'}</span></div><h3>${esc(d.title)}</h3><p>${esc(d.goal)}</p><div class="world-progress"><span>${done?'Completed':isCurrent?'Next mission':available?'Replay available':'Locked'}</span><span>${done?'+30 XP':''}</span></div><button class="btn ${available?'btn-secondary':'btn-ghost'}" data-action="open-lesson" data-day="${d.day}" ${available?'':'disabled'}>${done?'Replay mission':isCurrent?'Start mission':'Locked'} →</button></article>`}).join('')}</div><div class="notice" style="margin-top:16px">${selectedWeek===11?'Final week: prepare your bilingual explorer presentation!':'Complete missions in order to unlock the next day. You can replay any completed mission.'}</div>`;
    }
    return `${header()}<div class="section-head"><div><div class="eyebrow">THE SUMMER WORLD</div><h2>Choose your next biome</h2><p>Complete each world to unlock the next expedition.</p></div><span class="pill">${doneCount()}/84 complete</span></div><div class="world-grid">${weeks.map((w,i)=>{const p=weekProgress(i),lock=(i>0&&!isWeekDone(i-1)),current=unlocked>=i*7+1&&unlocked<=i*7+7;return `<article class="world-card ${lock?'locked':''} ${current?'current':''}"><div class="world-top"><span class="world-icon">${w.icon}</span><span class="pill">${p}/7</span></div><h3>${i+1}. ${esc(w.title)}</h3><p>${esc(w.focus)}</p>${progressBar(p/7*100)}<div class="world-progress"><span>Days ${w.range}</span><span>${isWeekDone(i)?'✅ Complete':lock?'🔒 Locked':current?'🟢 Current':'Ready'}</span></div><button class="btn ${lock?'btn-ghost':'btn-secondary'}" data-action="open-week" data-week="${i}" ${lock?'disabled':''}>${lock?'Complete previous week':'Open expedition'} →</button></article>`}).join('')}</div><div class="notice" style="margin-top:16px">🔎 Tip: missions unlock in order, but completed lessons can be replayed whenever you like.</div>`;
  }
  function achievements(){
    const u=unlocks();
    return `${header()}<div class="section-head"><div><div class="eyebrow">COLLECTION ROOM</div><h2>Achievements & badges</h2><p>Every small step is an achievement. Keep exploring!</p></div><span class="pill">${Object.values(u).filter(Boolean).length}/${AWARDS.length} unlocked</span></div><div class="card" style="margin-bottom:14px"><div class="daily-meta">YOUR TROPHY CABINET</div><h2 style="margin:8px 0 12px">${Object.values(u).filter(Boolean).length} badges unlocked</h2>${progressBar(Object.values(u).filter(Boolean).length/AWARDS.length*100)}</div><div class="badge-grid">${AWARDS.map(([id,ic,name,desc])=>`<article class="achievement ${u[id]?'unlocked':'locked'}"><div class="achievement-icon">${u[id]?ic:'🔒'}</div><div><strong>${esc(name)}</strong><small>${esc(desc)}</small><small style="display:block;margin-top:5px;color:${u[id]?'var(--lime)':'var(--muted)'}">${u[id]?'UNLOCKED':'NOT YET'}</small></div></article>`).join('')}</div>`;
  }
  function progress(){
    const n=doneCount();
    const skillMap=state.skillPoints||{};
    const rows=SKILLS.map(s=>`<div class="skill-row"><strong>${s}</strong>${progressBar((skillMap[s]||0)/84*100)}<span class="skill-value">${Math.round((skillMap[s]||0)/84*100)}%</span></div>`).join('');
    const weekBars=weeks.map((w,i)=>`<div style="margin:11px 0"><div class="world-progress"><strong>${i+1}. ${esc(w.title)}</strong><span>${weekProgress(i)}/7</span></div>${progressBar(weekProgress(i)/7*100)}</div>`).join('');
    const unlocked=unlocks();
    return `${header()}<div class="section-head"><div><div class="eyebrow">EXPLORER REPORT</div><h2>Your progress</h2><p>See what you have practised during the summer.</p></div><span class="pill">LEVEL ${level()}</span></div><div class="stat-grid"><div class="stat-card"><div class="stat-label">Missions</div><div class="stat-value">${n}/84</div><div class="stat-note">${Math.round(n/84*100)}% complete</div></div><div class="stat-card"><div class="stat-label">Experience</div><div class="stat-value">${state.xp} XP</div><div class="stat-note">Level ${level()}</div></div><div class="stat-card"><div class="stat-label">Speaking practice</div><div class="stat-value">${state.speakingCount}</div><div class="stat-note">Self-checked speaking tasks</div></div><div class="stat-card"><div class="stat-label">Achievements</div><div class="stat-value">${Object.values(unlocked).filter(Boolean).length}/${AWARDS.length}</div><div class="stat-note">Badges earned</div></div></div><div class="progress-grid"><section class="card"><h3 style="margin:0 0 5px">Skill tracker</h3><p class="tiny">Practice completed in each skill area. This measures app activity, not a formal language exam.</p>${rows}</section><section class="card"><h3 style="margin:0 0 5px">Biome progress</h3><p class="tiny">Your expedition through the summer map.</p>${weekBars}</section></div><section class="family-card"><h3>👨‍👩‍👦 Family & teacher report</h3><p class="small muted">Review the learning plan, export Barto's local progress or reset the app on this device.</p><div class="btn-row"><button class="btn btn-secondary" data-action="family">Open family report</button><button class="btn btn-ghost" data-action="export">Export progress</button></div></section><div class="notice">🔐 Progress is stored in this browser on this device. There are no accounts, ads, analytics or voice recordings.</div>`;
  }
  function family(){
    const n=doneCount(),u=unlocks();
    return `${header()}<div class="section-head"><div><div class="eyebrow">ADULT AREA</div><h2>Family & teacher report</h2><p>A private overview to support Barto's transition to bilingual learning.</p></div><button class="btn btn-ghost" data-action="nav" data-view="progress">← Back</button></div><div class="card"><h3 style="margin-top:0">Summer learning snapshot</h3><div class="stat-grid"><div class="stat-card"><div class="stat-label">Missions completed</div><div class="stat-value">${n}/84</div></div><div class="stat-card"><div class="stat-label">Practice streak</div><div class="stat-value">${state.streak}</div></div><div class="stat-card"><div class="stat-label">Speaking check-ins</div><div class="stat-value">${state.speakingCount}</div></div><div class="stat-card"><div class="stat-label">Quiz successes</div><div class="stat-value">${Object.values(state.quizCorrect).filter(Boolean).length}</div></div></div><h3>Skills practised</h3>${SKILLS.map(s=>`<div class="skill-row"><strong>${s}</strong>${progressBar((state.skillPoints[s]||0)/84*100)}<span class="skill-value">${Math.round((state.skillPoints[s]||0)/84*100)}%</span></div>`).join('')}</div><div class="family-card"><h3>Learning guidance</h3><p class="small">The programme practises beginner communication (Pre-A1/A1), then introduces selected A2-style tasks such as simple explanations, connected sentences, short stories and presentations. Use the final project as a conversation prompt, not as a certificate or formal CEFR assessment.</p><p class="small">For best results, ask Barto once a week to explain one science idea aloud in English without reading the model sentence.</p></div><div class="family-card"><h3>Local data controls</h3><p class="small muted">Export creates a JSON backup on this device. Reset permanently clears saved progress in this browser.</p><div class="btn-row"><button class="btn btn-secondary" data-action="export">⬇ Export JSON</button><button class="btn btn-ghost" data-action="reset">Reset progress</button></div></div><div class="notice">This report shows completed practice tasks and self-checks. It does not measure pronunciation automatically or certify an English level.</div>`;
  }
  function lessonView(){
    const l=lessons[currentDay-1], week=weeks[l.week-1], stages=getStages(l.id), completed=!!state.completed[l.id], firstOpen=stages.findIndex(x=>!x);
    if(activeStage<0) activeStage=0; if(activeStage>4) activeStage=4;
    const idx=firstOpen===-1?4:Math.min(activeStage,Math.max(0,firstOpen));
    activeStage=idx;
    let content='';
    if(idx===0){content=`<div class="step-kicker">01 · Warm-up · 1 minute</div><h2>Wake up your explorer brain</h2><p>Before learning something new, activate what you already know.</p><div class="science-box"><strong>🧠 Your warm-up</strong>${esc(l.warmup)}</div><div class="phrase-box"><strong>Say it out loud</strong><span class="small muted">Try to remember one word from your last mission. On Day 1, name an object near you.</span></div><button class="btn btn-primary" data-action="stage-complete" data-stage="0">I am warmed up ✓</button>`;}
    if(idx===1){content=`<div class="step-kicker">02 · Word blocks · 2 minutes</div><h2>Collect today's words</h2><p>Tap the speaker to hear each English word. Read the meaning, then repeat it aloud.</p><div class="word-grid">${l.vocab.map((v,i)=>`<div class="word-card"><div><strong>${esc(v.en)}</strong><small>${esc(v.es)}</small></div><button class="audio-btn" aria-label="Listen to ${esc(v.en)}" data-action="speak" data-text="${esc(v.en)}">🔊</button></div>`).join('')}</div><div class="phrase-box"><span class="tiny">SENTENCE BUILDER</span><strong>${esc(l.frame)}</strong><p style="margin:7px 0 0">${esc(l.example)}</p><button class="btn btn-secondary" style="margin-top:10px" data-action="speak" data-text="${esc(l.example)}">🔊 Listen to the example</button></div><button class="btn btn-primary" data-action="stage-complete" data-stage="1">I learned these words ✓</button>`;}
    if(idx===2){content=`<div class="step-kicker">03 · Read & discover · 2 minutes</div><h2>Science discovery</h2><p>Read the short text. Then listen to it in English and think about the main idea.</p><div class="science-box"><strong>🔬 READ & DISCOVER</strong>${esc(l.reading)}</div><div class="phrase-box"><span class="tiny">YOUR READING MISSION</span><strong>What is the most important idea?</strong><p class="small">Try to explain it in one simple sentence. You do not need to understand every single word.</p><button class="btn btn-secondary" data-action="speak" data-text="${esc(l.reading)}">🔊 Listen to the text</button></div><button class="btn btn-primary" data-action="stage-complete" data-stage="2">I understood the main idea ✓</button>`;}
    if(idx===3){content=`<div class="step-kicker">04 · Speak it · 3 minutes</div><h2>English voice challenge</h2><p>This is your speaking time. Say the sentence aloud. Speak slowly and clearly. No microphone or recording is used.</p><div class="phrase-box"><span class="tiny">SPEAKING FRAME</span><strong>${esc(l.frame)}</strong><p>${esc(l.example)}</p><button class="btn btn-secondary" data-action="speak" data-text="${esc(l.example)}">🔊 Hear the model</button></div><div class="science-box"><strong>🗣️ YOUR MISSION</strong>${esc(l.speak)}</div><p class="small muted">Try it once. Then try again without looking at the model.</p><button class="btn btn-primary" data-action="stage-complete" data-stage="3">I spoke out loud ✓</button>`;}
    if(idx===4){content=`<div class="step-kicker">05 · Challenge · 2 minutes</div><h2>Unlock the knowledge block</h2><p>Choose the best answer. You can try again if you need to.</p><div class="phrase-box"><strong>${esc(l.quiz.question)}</strong></div><div class="choice-list">${l.quiz.choices.map((c,i)=>`<button class="choice-btn ${quizSelection===i?(quizFeedback.startsWith('✅')?'correct':'selected'):''}" data-action="quiz-choice" data-choice="${i}">${String.fromCharCode(65+i)}. ${esc(c)}</button>`).join('')}</div>${quizFeedback?`<div class="feedback" role="status">${esc(quizFeedback)}</div>`:''}<div class="phrase-box"><label for="ownSentence" class="tiny">BONUS: WRITE YOUR OWN SENTENCE (OPTIONAL)</label><textarea id="ownSentence" class="write-box" placeholder="Write one sentence using today's English...">${esc(state.answers[l.id]||'')}</textarea><div class="tiny">Your sentence stays on this device only.</div></div><div class="btn-row"><button class="btn btn-primary" data-action="check-quiz" ${quizSelection===null?'disabled':''}>Check answer</button><button class="btn btn-gold" data-action="finish-lesson" ${!quizFeedback.startsWith('✅')?'disabled':''}>Complete mission +30 XP</button></div>`;}
    const completeStages=stages.filter(Boolean).length;
    return `${header()}<section class="lesson-header"><div class="daily-meta">DAY ${String(l.day).padStart(2,'0')} · WEEK ${l.week} · ${esc(week.title)}</div><h1>${esc(l.title)}</h1><p>${esc(l.goal)}</p><div class="lesson-tools"><div class="timer" id="timerDisplay">⏱ 10:00</div><div class="btn-row"><button class="btn btn-secondary" data-action="timer-toggle">${timerRunning?'Pause timer':'Start 10-min timer'}</button><button class="btn btn-ghost" data-action="timer-reset">↻ Reset</button></div></div></section>
    <div class="lesson-layout"><aside class="step-list">${STAGE_NAMES.map((n,i)=>`<button class="step-tab ${idx===i?'active':''} ${stages[i]?'complete':''}" data-action="go-stage" data-stage="${i}" ${i>Math.max(firstOpen,0)&&!stages[i]?'disabled':''}><span class="step-num">${stages[i]?'✓':i+1}</span><span>${n}</span></button>`).join('')}</aside>
    <section class="card lesson-panel"><div class="daily-progress-row"><span>Mission steps</span><strong>${completeStages}/5 completed</strong></div>${progressBar(completeStages/5*100)}${content}<div class="step-actions"><button class="btn btn-ghost" data-action="nav" data-view="home">Save & exit</button>${idx>0?`<button class="btn btn-secondary" data-action="prev-stage">← Back</button>`:''}</div>${completed?`<div class="notice" style="margin-top:16px">✅ This mission is complete. You can replay it to practise again; XP is awarded only once.</div>`:''}</section></div>`;
  }
  function render(){
    const root=document.getElementById('app');
    let body=view==='home'?home():view==='world'?world():view==='achievements'?achievements():view==='progress'?progress():view==='lesson'?lessonView():view==='family'?family():home();
    root.innerHTML=body+nav();
    updateTimerDisplay();
    const ib=document.getElementById('installBtn'); if(ib) ib.hidden=!(deferredInstallPrompt || !isStandalone());
  }
  function showToast(msg){const el=document.getElementById('toast');if(!el)return;el.textContent=msg;el.classList.add('show');clearTimeout(toastHandle);toastHandle=setTimeout(()=>el.classList.remove('show'),2400);}
  function speak(text){
    if(!('speechSynthesis' in window)){showToast('Audio is not available in this browser.');return;}
    try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text);u.lang='en-US';u.rate=.88;u.pitch=1.02;const voices=speechSynthesis.getVoices();const voice=voices.find(v=>/^en(-|_)?(US|GB)/i.test(v.lang))||voices.find(v=>v.lang.toLowerCase().startsWith('en'));if(voice)u.voice=voice;speechSynthesis.speak(u);}catch(e){showToast('Could not play audio on this device.');}
  }
  function completeStage(stage){
    const l=currentLesson();const arr=getStages(l.id);if(arr[stage]){activeStage=Math.min(4,stage+1);render();return;}
    arr[stage]=true;state.stages[l.id]=arr;
    const skillByStage=['Listening','Vocabulary','Reading','Speaking','Writing'];
    const skill=skillByStage[stage];state.skillPoints[skill]=(state.skillPoints[skill]||0)+1;
    if(stage===3)state.speakingCount+=1;
    save();
    if(stage<4){activeStage=stage+1;render();}
  }
  function finishLesson(){
    const l=currentLesson(); if(state.completed[l.id]){showToast('Mission already completed — great work!');view='home';render();return;}
    const stageFlags=getStages(l.id);if(!stageFlags[4]){stageFlags[4]=true;state.stages[l.id]=stageFlags;state.skillPoints.Writing=(state.skillPoints.Writing||0)+1;}
    state.completed[l.id]=true;state.xp+=30;state.emeralds+=1;state.artifacts.push({day:l.day,name:l.artifact});
    const today=todayKey();if(state.lastCompletedDate!==today){state.streak=state.lastCompletedDate===yesterdayKey()?state.streak+1:1;state.lastCompletedDate=today;state.bestStreak=Math.max(state.bestStreak||0,state.streak);}
    save();timerRunning=false;clearInterval(timerHandle);timerHandle=null;
    const old=unlocks();
    showToast('🎉 Mission complete! +30 XP · +1 emerald');
    view='home';currentDay=Math.min(84,nextUnlocked());activeStage=0;quizSelection=null;quizFeedback='';render();
  }
  function openLesson(day){
    const d=Math.max(1,Math.min(84,Number(day)||1));
    const unlocked=nextUnlocked(); if(d>unlocked&&!state.completed[lessons[d-1].id]){showToast('Complete the previous mission to unlock this one.');return;}
    currentDay=d;view='lesson';const l=lessons[d-1];const stages=getStages(l.id);const first=stages.findIndex(x=>!x);activeStage=first===-1?4:first;quizSelection=null;quizFeedback='';timerSeconds=600;timerRunning=false;clearInterval(timerHandle);render();
  }
  function startTimer(){if(timerRunning){timerRunning=false;clearInterval(timerHandle);timerHandle=null;}else{if(timerSeconds<=0)timerSeconds=600;timerRunning=true;timerHandle=setInterval(()=>{timerSeconds=Math.max(0,timerSeconds-1);updateTimerDisplay();if(timerSeconds===0){timerRunning=false;clearInterval(timerHandle);timerHandle=null;showToast('⏰ Ten minutes done! You can finish your mission.');}},1000);}render();}
  function updateTimerDisplay(){const el=document.getElementById('timerDisplay');if(el){const m=String(Math.floor(timerSeconds/60)).padStart(2,'0'),s=String(timerSeconds%60).padStart(2,'0');el.textContent=`⏱ ${m}:${s}`;}}
  function isStandalone(){return window.matchMedia('(display-mode: standalone)').matches||window.navigator.standalone===true;}
  async function installApp(){
    if(deferredInstallPrompt){deferredInstallPrompt.prompt();const choice=await deferredInstallPrompt.userChoice;deferredInstallPrompt=null;showToast(choice.outcome==='accepted'?'App installation started.':'You can install it later from the browser menu.');render();}
    else{showModal('Install Barto’s Quest','On Android, open this page in Chrome, tap the three-dot menu (⋮), then choose “Install app” or “Add to Home screen”. On iPhone, use Share → Add to Home Screen.');}
  }
  function showModal(title,body){const old=document.querySelector('.modal-backdrop');if(old)old.remove();const el=document.createElement('div');el.className='modal-backdrop';el.innerHTML=`<section class="modal" role="dialog" aria-modal="true"><h2>${esc(title)}</h2><p>${esc(body)}</p><div class="close-row"><button class="btn btn-primary" data-action="close-modal">Got it</button></div></section>`;document.body.appendChild(el);}
  function openFamily(){const ans=window.prompt('Family area. Adult check: what is 8 + 5?');if(ans===null)return;if(ans.trim()==='13'){view='family';render();}else showToast('Not quite. Ask a grown-up to open this area.');}
  function exportData(){const payload={app:"Barto's English Quest",exportedAt:new Date().toISOString(),progress:state};const blob=new Blob([JSON.stringify(payload,null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='bartos-english-quest-progress.json';a.click();URL.revokeObjectURL(url);showToast('Progress backup downloaded.');}
  function resetData(){if(!window.confirm('Reset all Barto progress on this device? This cannot be undone.'))return;state=freshState();save();view='home';render();showToast('Progress reset. A new adventure begins!');}
  document.addEventListener('input',e=>{if(e.target&&e.target.id==='ownSentence'){state.answers[currentLesson().id]=e.target.value;save();}});
  document.addEventListener('click',e=>{
    const btn=e.target.closest('[data-action]');if(!btn)return;
    const a=btn.dataset.action;
    if(a==='nav'){view=btn.dataset.view;if(view==='world')selectedWeek=null;timerRunning=false;clearInterval(timerHandle);timerHandle=null;render();}
    else if(a==='open-lesson')openLesson(btn.dataset.day);
    else if(a==='open-week'){selectedWeek=Number(btn.dataset.week);view='world';render();}
    else if(a==='back-world'){selectedWeek=null;view='world';render();}
    else if(a==='go-stage'){const n=Number(btn.dataset.stage);const arr=getStages(currentLesson().id);if(arr[n]||n<=arr.findIndex(x=>!x)){activeStage=n;quizSelection=null;quizFeedback='';render();}}
    else if(a==='stage-complete')completeStage(Number(btn.dataset.stage));
    else if(a==='prev-stage'){activeStage=Math.max(0,activeStage-1);render();}
    else if(a==='speak')speak(btn.dataset.text||'');
    else if(a==='quiz-choice'){quizSelection=Number(btn.dataset.choice);quizFeedback='';render();}
    else if(a==='check-quiz'){const l=currentLesson();if(quizSelection===l.quiz.answer){quizFeedback='✅ '+l.quiz.feedback;state.quizCorrect[l.id]=true;save();render();}else{quizFeedback='Not quite. Read the question again and try another block.';render();}}
    else if(a==='finish-lesson'){const ta=document.getElementById('ownSentence');if(ta&&ta.value.trim()){state.answers[currentLesson().id]=ta.value.trim();save();}finishLesson();}
    else if(a==='timer-toggle')startTimer();
    else if(a==='timer-reset'){timerSeconds=600;timerRunning=false;clearInterval(timerHandle);timerHandle=null;updateTimerDisplay();render();}
    else if(a==='install')installApp();
    else if(a==='family')openFamily();
    else if(a==='export')exportData();
    else if(a==='reset')resetData();
    else if(a==='close-modal'){const m=document.querySelector('.modal-backdrop');if(m)m.remove();}
  });
  window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferredInstallPrompt=e;const b=document.getElementById('installBtn');if(b)b.hidden=false;});
  window.addEventListener('appinstalled',()=>{deferredInstallPrompt=null;showToast('Barto’s Quest is installed!');render();});
  if('serviceWorker' in navigator && location.protocol.startsWith('http')){
    window.addEventListener('load',()=>navigator.serviceWorker.register('./service-worker.js',{scope:'./'}).then(()=>{}).catch(()=>showToast('Offline setup could not start. Check the site connection.')));
  }
  render();
})();
