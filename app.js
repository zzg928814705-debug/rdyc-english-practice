const app=document.querySelector('#app'),nav=document.querySelector('#nav');
const key='rdyc-practice-v1',statusKey='rdyc-practice-status-v1';let saved=JSON.parse(localStorage.getItem(key)||'{}'),statuses=JSON.parse(localStorage.getItem(statusKey)||'{}');
function persist(){localStorage.setItem(key,JSON.stringify(saved));document.querySelector('#saveState').innerHTML='<span class="saveDot"></span>答案已自动保存';refreshQuestionUI();}
function setStatus(id,result){statuses[id]=result;localStorage.setItem(statusKey,JSON.stringify(statuses));refreshQuestionUI();}
function esc(s=''){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function norm(s){return String(s||'').trim().replace(/\s+/g,' ').toLowerCase();}
function buildNav(){nav.innerHTML='<div class="navTitle">英语读写</div>'+QUIZ_DATA.map(u=>`<button data-kind="reading" data-unit="${u.unit}">Unit ${u.unit}</button>`).join('')+'<div class="navTitle">英语听说</div>'+LISTENING_DATA.map(u=>`<button data-kind="listening" data-unit="${u.unit}">Unit ${u.unit}</button>`).join('');}
function toggleMobileNav(force){const aside=document.querySelector('aside'),open=typeof force==='boolean'?force:!aside.classList.contains('open');aside.classList.toggle('open',open);document.querySelector('.mobileNavToggle').setAttribute('aria-expanded',String(open));}
function setMobileNavLabel(text){document.querySelector('#mobileNavLabel').textContent=text;toggleMobileNav(false);}
function home(){app.classList.remove('quizMode');app.innerHTML=`<div class="hero"><div class="heroTag">✦ 研究生英语自主学习空间</div><h1>每天进步一点，<br>把英语练习变得更轻松。</h1><p>选择课程和单元开始练习。每道题独立提交、即时核对答案，学习记录会自动保存在当前设备。</p></div><div class="courseGrid"><div class="courseCard"><div class="courseIcon">R</div><h2>英语读写</h2><p>覆盖词汇、篇章填空、单项选择与翻译练习。</p><div class="courseMeta"><span>8 个单元</span><span>150 道题</span></div><button onclick="course('reading')">开始读写练习</button></div><div class="courseCard"><div class="courseIcon">L</div><h2>英语听说</h2><p>无需音频，专注挖空填词、选择与 T/F 判断。</p><div class="courseMeta"><span>6 个单元</span><span>211 个作答项</span></div><button onclick="course('listening')">开始听说练习</button></div></div>`;}
function course(kind){app.classList.remove('quizMode');const data=kind==='reading'?QUIZ_DATA:LISTENING_DATA;app.innerHTML=`<div class="topline"><div><div class="heroTag" style="color:var(--teal);background:var(--tealSoft);border:0">${kind==='reading'?'READING & WRITING':'LISTENING & SPEAKING'}</div><h1>${kind==='reading'?'英语读写':'英语听说'}</h1></div><div class="progress">请选择练习单元</div></div><div class="unitCards">${data.map(u=>`<div class="unitCard" onclick="${kind==='reading'?'reading':'listening'}(${u.unit})"><h2>Unit ${u.unit}</h2><p>${u.title||u.questions?.length+' 道题'}</p></div>`).join('')}</div>`;}
function setAns(id,val){saved[id]=val;persist();}

function readingFillParts(question) {
  const parts = question.content.slice();
  const isNumbered = /Vocabulary B/i.test(question.type);
  const hasClozeBank = /^There are ten blanks in the following passage/i.test(parts[0]?.value || '');
  const instruction = isNumbered || hasClozeBank ? parts.shift().value : '';
  let bank = question.wordBank || [];
  if (!bank.length && isNumbered) {
    const first = parts.findIndex(part => /^1\.\s/.test(part.value || ''));
    if (first > 0) bank = parts.splice(0, first).map(part => part.value);
  } else if (!bank.length && hasClozeBank) {
    while (parts[0]?.kind === 'text' && /^[a-z][a-z -]{0,29}$/i.test(parts[0].value)) {
      bank.push(parts.shift().value);
    }
  }
  const note = parts.at(-1)?.value || '';
  const hasNote = /^[（(]\s*注意/.test(note);
  if (hasNote) parts.pop();
  const optionStart = parts.findIndex((part, i) =>
    /^1\.$/.test(part.value || '') && /^A\.\s/.test(parts[i + 1]?.value || ''));
  const optionGroups = [];
  if (optionStart >= 0) {
    for (const part of parts.splice(optionStart)) {
      if (/^\d+\.$/.test(part.value || '')) optionGroups.push([]);
      else optionGroups.at(-1).push(part.value);
    }
  }
  const rows = [[]];
  for (const part of parts) {
    if (isNumbered && /^\d+\.(?:\s|$)/.test(part.value || '') && rows.at(-1).length) rows.push([]);
    rows.at(-1).push(part);
  }
  return { instruction, bank: [...new Set(bank)], rows, optionGroups, note: hasNote ? note : '' };
}

function readingFillHTML(question, id) {
  const { instruction, bank, rows, optionGroups, note } = readingFillParts(question);
  let blank = 0;
  const sentences = rows.map(row => {
    const match = row[0]?.value?.match(/^(\d+)\.\s*(.*)$/);
    const numbered = rows.length > 1 && match;
    const content = row.map((part, i) => {
      if (part.kind === 'text') return esc(numbered && i === 0 ? match[2] : part.value);
      const bi = blank++;
      const stored = (saved[id] || [])[bi] || '';
      const options = optionGroups[bi];
      if (options?.length) {
        const menu = options.map(option => {
          const letter = option[0];
          const selected = norm(stored) === norm(letter) ? ' selected' : '';
          return '<option value="' + esc(letter) + '"' + selected + '>' + esc(option) + '</option>';
        }).join('');
        return '<select class="blank readingInlineSelect" data-id="' + id + '" data-bi="' + bi +
          '" aria-label="第 ' + (bi + 1) + ' 空">' +
          '<option value="">第 ' + (bi + 1) + ' 空</option>' + menu + '</select>';
      }
      const value = esc((saved[id] || [])[bi] || '');
      return '<input class="blank" data-id="' + id + '" data-bi="' + bi +
        '" value="' + value + '" aria-label="第 ' + (bi + 1) + ' 空" autocomplete="off">';
    }).join(' ').replace(/ +([,.;!?])/g, '$1');
    return numbered
      ? '<div class="readingSentence"><b>' + match[1] + '</b><div>' + content + '</div></div>'
      : '<div class="passage readingCloze">' + content + '</div>';
  }).join('');
  return '<div class="readingFill">' +
    (instruction || optionGroups.length ? '<p class="readingInstruction">' + esc(instruction || '点开文中的每个空格，选择最合适的词或短语。') + '</p>' : '') +
    (bank.length ? '<div class="readingBank"><strong>备选词库</strong><div>' +
      bank.map(word => '<span>' + esc(word) + '</span>').join('') + '</div></div>' : '') +
    sentences +
    (note && !optionGroups.length ? '<p class="readingNote">' + esc(note) + '</p>' : '') + '</div>';
}

function setupReadingFill() {
  if (!document.getElementById('readingFillStyles')) {
    const style = document.createElement('style');
    style.id = 'readingFillStyles';
    style.textContent = ".readingFill{line-height:1.75;margin:0 0 1.2rem}\n.readingFill .blank{width:clamp(104px,24vw,175px);max-width:100%;margin:.22em .2em;vertical-align:baseline}\n.readingInstruction{margin:0 0 1rem;padding:.35rem 0 .65rem;border-bottom:1px solid #d5e7e4;font-size:.98rem;font-weight:700;line-height:1.55;color:#234652}\n.readingBank{background:#f2f9f8;border:1px solid #d5e7e4;border-radius:12px;padding:.8rem 1rem;margin:0 0 1rem}\n.readingBank>strong>strong{display:block;color:#196860;margin-bottom:.45rem}\n.readingBank>div{display:flex;flex-wrap:wrap;gap:.45rem}\n.readingBank span{background:white;border:1px solid #cbdedb;border-radius:8px;padding:.22rem .6rem;color:#233f47;font:inherit;overflow-wrap:anywhere;max-width:100%}\n.readingSentence{display:grid;grid-template-columns:1.6rem minmax(0,1fr);gap:.55rem;padding:.6rem 0;border-bottom:1px solid #e7efed}\n.readingSentence>b{color:#196860;font-size:.9rem}\n.readingFill .readingCloze{white-space:pre-line;line-height:1.8}\n.readingChoiceGroup+.readingChoiceGroup{margin-top:.65rem}\n.readingNote{color:#485c65;font-size:.85rem;margin:.85rem 0 0}\n@media(max-width:520px){.readingBank{padding:.65rem}.readingSentence{gap:.3rem}}\n.readingFill .readingInlineSelect{box-sizing:border-box;width:auto;min-width:7em;max-width:min(100%,15em);min-height:44px;font:inherit;font-size:max(16px,.9em);cursor:pointer;background:#f4fbfa;color:#164a46;padding:.3em .45em}\n.readingFill .readingInlineSelect.correctInput{color:#135d35;background:#e6f7ec}.readingFill .readingInlineSelect.wrongInput{color:#812737;background:#fff0f2}";
    document.head.append(style);
  }
}

function readingChoicePrompt(q) {
  const text = q.content[0]?.value || '';
  const at = q.emphasis ? text.indexOf(q.emphasis) : -1;
  if (at < 0) return esc(text);
  return esc(text.slice(0, at)) + '<u>' + esc(q.emphasis) + '</u>' + esc(text.slice(at + q.emphasis.length));
}
function readingBlankMatches(q, index, value) {
  return [q.correct[index], ...(q.accepted?.[index] || [])].some(answer => norm(value) === norm(answer));
}
function reading(unit){setMobileNavLabel(`英语读写 · Unit ${unit}`);const u=QUIZ_DATA.find(x=>x.unit===unit);let html=`<div class="topline"><h1>英语读写 Unit ${unit}</h1><div class="progress unitProgress" id="unitProgress"></div></div>`;u.questions.forEach(q=>{const id=`r-${unit}-${q.number}`;html+=`<article class="question" id="${id}"><div class="qmeta"><b>Q${q.number}</b><span>${esc(q.type)}</span></div>`;if(q.wordBank?.length)html+=`<div class="wordBank">${q.wordBank.map(x=>`<span>${esc(x)}</span>`).join('')}</div>`;if(q.kind==='choice'){html+=`<div class="prompt">${readingChoicePrompt(q)}</div>`+q.options.map((o,i)=>`<label class="option"><input type="radio" name="${id}" value="${esc(o)}" ${saved[id]===o?'checked':''} onchange="setAns('${id}',this.value)"><span>${String.fromCharCode(65+i)}. ${esc(o)}</span></label>`).join('');}else if(q.kind==='subjective'){html+=`<div class="prompt">${esc(q.content[0]?.value)}</div><textarea class="textarea" oninput="setAns('${id}',this.value)">${esc(saved[id]||'')}</textarea>`;}else{html+=readingFillHTML(q,id);}html+=`<button class="primary qsubmit" onclick="submitReadingQuestion(${unit},${q.number})">提交本题并对答案</button><div class="feedback" hidden></div></article>`;});html+=`<div class="actions"><button class="secondary" onclick="resetUnit('r-${unit}-')">清空本单元答案</button></div>`;app.innerHTML=html;document.querySelectorAll('.blank').forEach(el=>el.addEventListener(el.tagName==='SELECT'?'change':'input',()=>{let a=saved[el.dataset.id]||[];a[+el.dataset.bi]=el.value;setAns(el.dataset.id,a);}));setupReadingFill();setupPager('reading',unit);}
function submitReadingQuestion(unit,num){const q=QUIZ_DATA.find(x=>x.unit===unit).questions.find(x=>x.number===num),id=`r-${unit}-${num}`,box=document.getElementById(id),fb=box.querySelector('.feedback'),ans=saved[id];let ok=false,msg='';if(q.kind==='subjective'){msg=`<b>参考答案：</b>${esc(q.reference||'请自行核对')}`;box.classList.remove('wrong');box.classList.add('correct');fb.className='feedback';ok=true;}else if(q.kind==='choice'){ok=norm(ans)===norm(q.correct[0]);msg=ok?'回答正确':`你的答案：${esc(ans||'未作答')}<br>正确答案：${esc(q.correct[0]||'未提供')}`;box.classList.toggle('correct',ok);box.classList.toggle('wrong',!ok);fb.className='feedback '+(ok?'good':'bad');markChoiceOptions(box,q.correct[0],ans);}else{const arr=ans||[];ok=q.correct.every((_,i)=>readingBlankMatches(q,i,arr[i]));msg=ok?'全部填写正确':`正确答案：${q.correct.map((x,i)=>`${i+1}. ${esc(x)}`).join('； ')}`;box.classList.toggle('correct',ok);box.classList.toggle('wrong',!ok);fb.className='feedback '+(ok?'good':'bad');markBlankInputs(box,q.correct,arr,(i,value)=>readingBlankMatches(q,i,value));}setStatus(id,ok?'correct':'wrong');fb.innerHTML=msg+answerNextButton();fb.hidden=false;}
function submitReading(unit){const u=QUIZ_DATA.find(x=>x.unit===unit);let total=0,got=0,missing=0;u.questions.forEach(q=>{const id=`r-${unit}-${q.number}`,box=document.getElementById(id),fb=box.querySelector('.feedback'),ans=saved[id];let ok=false;if(q.kind==='subjective'){fb.innerHTML=`<b>参考答案：</b>${esc(q.reference||'请自行核对')}`;fb.className='feedback';fb.hidden=false;return;}total++;if(q.kind==='choice'){if(!ans)missing++;ok=norm(ans)===norm(q.correct[0]);fb.innerHTML=ok?'回答正确':`正确答案：${esc(q.correct[0]||'未提供')}`;}else{const arr=ans||[];if(arr.length<q.correct.length||arr.some(x=>!x))missing++;ok=q.correct.every((_,i)=>readingBlankMatches(q,i,arr[i]));fb.innerHTML=ok?'全部填写正确':`正确答案：${q.correct.map((x,i)=>`${i+1}. ${esc(x)}`).join('； ')}`;}if(ok)got++;box.classList.toggle('correct',ok);box.classList.toggle('wrong',!ok);fb.className='feedback '+(ok?'good':'bad');fb.hidden=false;});if(missing&&!confirm(`还有 ${missing} 道客观题未完成，仍要提交吗？`))return;alert(`客观题得分：${got} / ${total}`);}
function listeningId(unit,sidx,suffix=''){sidx=LISTENING_DATA.find(u=>u.unit===unit)?.sections[sidx]?.storageIndex??sidx;return sidx===0?`l-${unit}-fill`:`l-${unit}-s${sidx}${suffix?'-'+suffix:''}`;}
function passageHTML(sec,unit,sidx){let lines=String(sec.passage||'').replace(/\r/g,'').split('\n');while(lines.length&&(!lines[0].trim()||/^\d+$/.test(lines[0].trim())))lines.shift();const candidate=(lines[0]||'').trim(),fallback=LISTENING_DATA.find(x=>x.unit===unit)?.title||sec.title||'';const hasTitle=sidx===0&&candidate&&!candidate.includes('[[')&&candidate.length<=80;const title=hasTitle?(lines.shift(),candidate):'';const id=listeningId(unit,sidx);let body=esc(lines.join('\n').trim());sec.answers.forEach((answer,i)=>{const v=(saved[id]||[])[i]||'';body=body.replace(`[[${i+1}]]`,`<input class="blank" data-id="${id}" data-bi="${i}" value="${esc(v)}">`)});const paragraphs=body.split(/\n\s*\n/).filter(Boolean).map(p=>`<p>${p.replace(/\n(?=\s*(?:\d+\.|[•]))/g,'<br>').replace(/\n/g,' ')}</p>`).join('');return `${title?`<h2 class="passageTitle">${esc(title)}</h2>`:''}<div class="passageBody">${paragraphs}</div>`;}
function sectionBadge(sec){const parts=String(sec.title||'').split('·').map(x=>x.trim());return `<div class="sectionBadge"><span>${esc(parts[0]||'练习')}</span>${parts[1]&&parts[0]!=='A Cross-cultural View'?`<strong>${esc(parts.slice(1).join(' · '))}</strong>`:''}</div>`;}
function listening(unit){setMobileNavLabel(`英语听说 · Unit ${unit}`);const u=LISTENING_DATA.find(x=>x.unit===unit);let html=`<div class="topline"><h1>英语听说 Unit ${unit}</h1><div class="progress unitProgress" id="unitProgress"></div></div><div class="sectionMap">${u.sections.map((s,i)=>`<button type="button" data-listening-unit="${unit}" data-section-index="${i}" aria-label="跳转到 ${esc((s.navigationTitle||String(s.title).split('·')[0].trim()))} 第一题"><b>${i+1}</b>${esc((s.navigationTitle||String(s.title).split('·')[0].trim()))}</button>`).join('')}</div>`;
u.sections.forEach((sec,sidx)=>{
 if(sec.type==='fill'){const id=listeningId(unit,sidx);if(sec.legacyAnswerOffset!=null&&!saved[id]){const old=saved[listeningId(unit,0)];if(Array.isArray(old)&&old.length>sec.legacyAnswerOffset)saved[id]=old.slice(sec.legacyAnswerOffset);}html+=`<article class="question" id="${id}">${sectionBadge(sec)}<div class="passage">${passageHTML(sec,unit,sidx)}</div><button class="primary qsubmit" onclick="submitListeningFill(${unit},${sidx})">提交本题并对答案</button><div class="feedback" hidden></div></article>`;}
 else if(sec.type==='choice'){sec.questions.forEach((q,qi)=>{const id=listeningId(unit,sidx,`q${qi+1}`);html+=`<article class="question" id="${id}">${sectionBadge(sec)}<div class="qmeta"><b>Q${q.number||qi+1}</b><span>选择题</span></div><div class="prompt">${esc(q.prompt)}</div>${Object.entries(q.options).map(([k,v])=>`<label class="option"><input type="radio" name="${id}" value="${k}" ${saved[id]===k?'checked':''} onchange="setAns('${id}',this.value)"><span>${k}. ${esc(v)}</span></label>`).join('')}<button class="primary qsubmit" onclick="submitListeningItem(${unit},${sidx},${qi})">提交本题并对答案</button><div class="feedback" hidden></div></article>`;});}
 else if(sec.type==='tf'){sec.questions.forEach((q,qi)=>{const id=listeningId(unit,sidx,`q${qi+1}`);html+=`<article class="question" id="${id}">${sectionBadge(sec)}<div class="qmeta"><b>Q${q.number||qi+1}</b><span>T / F 判断题</span></div><div class="prompt">${esc(q.statement)}</div><div class="tfrow"><label class="option"><input type="radio" name="${id}" value="True" ${saved[id]==='True'?'checked':''} onchange="setAns('${id}',this.value)"><span>True（正确）</span></label><label class="option"><input type="radio" name="${id}" value="False" ${saved[id]==='False'?'checked':''} onchange="setAns('${id}',this.value)"><span>False（错误）</span></label></div><button class="primary qsubmit" onclick="submitListeningItem(${unit},${sidx},${qi})">提交本题并对答案</button><div class="feedback" hidden></div></article>`;});}
});
html+=`<div class="actions"><button class="secondary" onclick="resetUnit('l-${unit}-')">清空本单元答案</button></div>`;app.innerHTML=html;document.querySelectorAll('.blank').forEach(el=>el.addEventListener('input',()=>{let arr=saved[el.dataset.id]||[];arr[+el.dataset.bi]=el.value;setAns(el.dataset.id,arr);}));setupPager('listening',unit);}
function submitListeningFill(unit,sidx){const sec=LISTENING_DATA.find(x=>x.unit===unit).sections[sidx],id=listeningId(unit,sidx),answers=saved[id]||[],matches=(i,value)=>[sec.answers[i],...(sec.accepted?.[i]||[])].some(x=>norm(x)===norm(value)),ok=sec.answers.every((_,i)=>matches(i,answers[i]));markBlankInputs(document.getElementById(id),sec.answers,answers,matches);mark(id,ok,ok?'填空全部正确':`正确答案：${sec.answers.map((x,i)=>`${i+1}. ${esc(x)}`).join('； ')}`);}
function submitListeningItem(unit,sidx,qi){const sec=LISTENING_DATA.find(x=>x.unit===unit).sections[sidx],q=sec.questions[qi],id=listeningId(unit,sidx,`q${qi+1}`),ans=saved[id],ok=ans===q.correct;markChoiceOptions(document.getElementById(id),q.correct,ans);mark(id,ok,ok?'回答正确':`你的答案：${esc(ans||'未作答')}<br>正确答案：${esc(q.correct)}`);}
function showListeningSection(unit,sidx){const sec=LISTENING_DATA.find(u=>u.unit===unit)?.sections[sidx];if(!sec)return;const target=document.getElementById(listeningId(unit,sidx,sec.type==='fill'?'':'q1'));if(!target)return;showQuestion(Number(target.dataset.pos||0),true);}
let pager={items:[],pos:0};
function setupPager(kind,unit){const items=[...app.querySelectorAll('.question')];if(!items.length)return;app.classList.add('quizMode');items.forEach((x,i)=>{x.dataset.pos=i;x.classList.toggle('active',i===0)});const nav=document.createElement('div');nav.className='questionNav';nav.setAttribute('aria-label','题目导航');nav.innerHTML=items.map((item,i)=>`<button onclick="showQuestion(${i})" aria-label="第 ${i+1} 题">${i+1}</button>`).join('');items[0].before(nav);const controls=document.createElement('div');controls.className='pagerControls';controls.innerHTML=`<button class="secondary" id="prevQuestion" onclick="showQuestion(pager.pos-1)">上一题</button><div id="pagerText">第 1 / ${items.length} 题</div><button class="primary" id="nextQuestion" onclick="showQuestion(pager.pos+1)">下一题</button>`;document.querySelector('.actions').before(controls);pager={items,pos:0};refreshQuestionUI();updatePager();}
function showQuestion(pos,focusQuestion=false){if(!pager.items.length)return;pager.pos=Math.max(0,Math.min(pos,pager.items.length-1));pager.items.forEach((x,i)=>x.classList.toggle('active',i===pager.pos));document.querySelectorAll('.questionNav button').forEach((x,i)=>x.classList.toggle('active',i===pager.pos));updatePager();const scrollTarget=focusQuestion?pager.items[pager.pos]:document.querySelector('.topline');scrollTarget?.scrollIntoView({behavior:'smooth',block:'start'});}
function updatePager(){const total=pager.items.length;document.querySelector('#pagerText').textContent=`第 ${pager.pos+1} / ${total} 题`;document.querySelector('#prevQuestion').disabled=pager.pos===0;document.querySelector('#nextQuestion').disabled=pager.pos===total-1;}
function refreshQuestionUI(){if(!pager.items.length)return;const buttons=[...document.querySelectorAll('.questionNav button')];let done=0,right=0;pager.items.forEach((item,i)=>{const state=statuses[item.id],hasAnswer=Array.isArray(saved[item.id])?saved[item.id].some(Boolean):!!saved[item.id];if(state)done++;if(state==='correct')right++;buttons[i]?.classList.toggle('answered',hasAnswer&&!state);buttons[i]?.classList.toggle('correctState',state==='correct');buttons[i]?.classList.toggle('wrongState',state==='wrong');buttons[i]?.classList.toggle('active',i===pager.pos);});const progress=document.querySelector('#unitProgress');if(progress){const pct=pager.items.length?Math.round(done/pager.items.length*100):0;progress.innerHTML=`已完成 ${done} / ${pager.items.length} · 正确 ${right} 题<div class="progressTrack"><i style="width:${pct}%"></i></div>`;}}
function answerNextButton(){return pager.pos<pager.items.length-1?`<div class="answerNext"><button class="primary" onclick="showQuestion(pager.pos+1)">继续下一题</button></div>`:`<div class="answerNext done">本单元已到最后一题</div>`;}
function mark(id,ok,msg){const b=document.getElementById(id),f=b.querySelector('.feedback');b.classList.toggle('correct',ok);b.classList.toggle('wrong',!ok);f.className='feedback '+(ok?'good':'bad');f.innerHTML=msg+answerNextButton();f.hidden=false;setStatus(id,ok?'correct':'wrong');}
function markChoiceOptions(box,correct,chosen){box.querySelectorAll('.option').forEach(label=>{const value=label.querySelector('input')?.value;label.classList.toggle('correctOption',norm(value)===norm(correct));label.classList.toggle('wrongOption',!!chosen&&norm(value)===norm(chosen)&&norm(value)!==norm(correct));});}
function markBlankInputs(box,correct,answers,matches){box.querySelectorAll('.blank').forEach((input,i)=>{const ok=matches ? matches(i,input.value) : norm(input.value)===norm(correct[i]);input.classList.toggle('correctInput',ok);input.classList.toggle('wrongInput',!ok);});}
function resetUnit(prefix){if(!confirm('确定清空本单元的作答记录吗？'))return;Object.keys(saved).filter(k=>k.startsWith(prefix)).forEach(k=>delete saved[k]);Object.keys(statuses).filter(k=>k.startsWith(prefix)).forEach(k=>delete statuses[k]);localStorage.setItem(statusKey,JSON.stringify(statuses));persist();prefix.startsWith('r-')?reading(+prefix.split('-')[1]):listening(+prefix.split('-')[1]);}
document.addEventListener('click',e=>{const sectionButton=e.target.closest('button[data-listening-unit][data-section-index]');if(sectionButton){showListeningSection(+sectionButton.dataset.listeningUnit,+sectionButton.dataset.sectionIndex);return;}const b=e.target.closest('button[data-view],button[data-kind]');if(!b)return;if(b.dataset.view==='home')home();else b.dataset.kind==='reading'?reading(+b.dataset.unit):listening(+b.dataset.unit)});buildNav();home();

