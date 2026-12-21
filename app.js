'use strict';

const $ = selector => document.querySelector(selector);
const app = $('#app'), popup = $('#popup');
const {examples, details, labels, groups, sqlParts, yamlParts, text} = model;
const icons = {
  map:'M4 7h16m-5-5 5 5-5 5M20 17H4m5-5-5 5 5 5',
  tree:'M9 3h6v5H9zM3 16h6v5H3zm12 0h6v5h-6zM12 8v4m-6 4v-4h12v4',
  query:'M4 20V10m6 10V4m6 16v-7m5 7H2',
  window:'M2 17h3V9H2zm8 0h4V5h-4zm9 0h3v-6h-3zM2 21h20',
  tune:'M3 6h6m4 0h8M3 12h12m4 0h2M3 18h3m4 0h11M9 4h4v4H9zm6 6h4v4h-4zm-9 6h4v4H6z',
  db:'M4 6a8 3.5 0 1 0 16 0 8 3.5 0 1 0-16 0v12a8 3.5 0 0 0 16 0V6M4 12a8 3.5 0 0 0 16 0',
  layers:'m2 7 10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
  code:'m7 7-5 5 5 5m10-10 5 5-5 5M14 4l-4 16',
  copy:'M9 8h10a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2ZM16 5V4a1 1 0 0 0-1-1H5a2 2 0 0 0-2 2v10a1 1 0 0 0 1 1',
  reset:'M3 11a9 9 0 1 1 2 7M3 4v7h7',
  undo:'M3 10h11a6 6 0 0 1 0 12h-2M9 4l-6 6 6 6',
  right:'M4 12h16m-7-7 7 7-7 7', down:'m6 9 6 6 6-6', more:'m9 6 6 6-6 6',
  full:'M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5',
  shrink:'M4 9h5V4m11 5h-5V4M9 20v-5H4m11 5v-5h5',
  help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 0 1 6 0c0 3-3 2-3 5m0 3h.01',
  book:'M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14',
  close:'m6 6 12 12M6 18 18 6',check:'m4 12 5 5L20 6', plus:'M5 12h14M12 5v14',
  compare:'M3 5h18v14H3zM12 5v14', search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5 6 6',
  bulb:'M9 18h6m-5 3h4m-5-6c0-2-4-3-4-7a7 7 0 1 1 14 0c0 4-4 5-4 7',
  file:'M5 3h9l5 5v13H5zM14 3v5h5M9 12h6m-6 4h6',
  table:'M3 4h18v16H3zM3 9h18M3 15h18M10 9v11',
  tick:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0m-13 0 3 3 5-6'
};
const icon = (name,size=18) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8"><path d="${icons[name]}"/></svg>`;
const esc = value => String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const act = (action,content,cls='',attrs='') => `<button class="${cls}" data-action="${action}" ${attrs}>${content}</button>`;
const tool = (action,name,title,disabled=false) => act(action,icon(name),'icon',`aria-label="${title}" title="${title}" ${disabled?'disabled':''}`);
const copyBtn = (key,label) => tool(`copy:${key}`,'copy',label+' 복사');
const mobile = () => matchMedia('(max-width: 760px)').matches;
const tabs = {tree:'요소 탐색',map:'SQL 매핑',query:'조회 실험',window:'윈도우 실험'};
const states = examples.map(ex => ({
  q:structuredClone(ex.query), history:[], active:'', full:false, compare:false,
  expanded:new Set(['measures']), node:'measures', scroll:{}, queryHighlight:'', side:'metric'
}));
let index = 0, tab = location.hash==='#window'?'window':'map', s = states[0], toastTimer;
const original = () => sqlParts(examples[index].query);
const assembled = () => s.history.flat();
const currentYaml = () => yamlParts(s.full ? null : assembled());

function notify(message) {
  clearTimeout(toastTimer);
  $('#toast').textContent = message;
  $('#toast').classList.add('visible');
  toastTimer = setTimeout(()=>$('#toast').classList.remove('visible'),2600);
}

function syntax(code, yaml=false) {
  const tokens = /('[^']*'|\b(?:SELECT|AS|FROM|LEFT|JOIN|ON|WHERE|AND|GROUP BY|ORDER BY|OVER|PARTITION BY|ROWS|UNBOUNDED|PRECEDING|DESC|ALL|LIMIT|DISTINCT|SUM|COUNT|MEASURE|DATE_TRUNC)\b|\b[\w]+(?=:)|\b\d+(?:\.\d+)?\b)/g;
  return code.split(tokens).map((token,i)=>{
    if (!(i%2)) return esc(token);
    const kind = /^'/.test(token) && token !== "'on'" ? 'string' : /^\d/.test(token) ? 'number'
      : /^(SUM|COUNT|MEASURE|DATE_TRUNC)$/.test(token) ? 'func' : yaml ? 'key' : 'keyword';
    return `<span class="${kind}">${esc(token)}</span>`;
  }).join('');
}
const badge = n => `<b class="badge g${n}">${n}</b>`;
function editor(parts,yaml=false) {
  let num=0;
  const related = yaml ? model.dependencies(s.active,examples[index].query) : [];
  return parts.map(part=>{
    const {id,text:code,refs} = part;
    const def = details[id], g = def?.group || 0;
    const selected = yaml ? (id===s.active || related.includes(id))
      : refs.includes(s.active);
    const hint = !yaml && !s.active && id===examples[index].query.measures.at(-1);
    const cls = `snippet g${g} ${selected?'selected':hint?'suggested':''}`;
    const lines = code.split('\n').map(line=>`<span class="line"><span class="num" aria-hidden="true">${++num}</span><span class="src">${syntax(line,yaml)}</span></span>`).join('');
    if (!def) return `<div class="${cls}">${lines}</div>`;
    const marker = !yaml && g ? badge(g) : '';
    return act(`${yaml?'yaml':'sql'}:${id}`,lines+marker,cls,`aria-pressed="${!!selected}" data-id="${id}" title="${def.title}"`);
  }).join('');
}

function toolBar() {
  $('#tabs').innerHTML = Object.entries(tabs).map(([id,title])=>act(`tab:${id}`,icon(id,19)+title,'',tab===id?'aria-current="page"':'')).join('');
  $('#tools').innerHTML = act('help',icon('help',19)+'<span>사용 가이드</span>','guide','aria-label="사용 가이드"') +
    '<i class="divider"></i>'+tool('full',document.fullscreenElement?'shrink':'full',document.fullscreenElement?'전체 화면 종료':'전체 화면');
}
function heading() {
  const ex = examples[index];
  return `<div class="heading"><div class="context">
    <div class="picker">
      <h1>${act('pick',ex.name+icon('down',24),'pick','aria-expanded="false" aria-controls="examples"')}</h1>
      <div id="examples" hidden>${examples.map((e,i)=>act(`choose:${i}`,`<span>${e.name}<small>${e.topic}</small></span>${index===i?icon('check'):''}`,i===index?'chosen':'')).join('')}</div>
    </div>
    <p>${ex.description}</p></div><div class="actions">
      ${act('data',icon('db')+'원본 데이터','button')}
      ${tab==='query'?act('compare',icon('compare')+(s.compare?'비교 닫기':'원본과 비교'),'button primary'):act('results',icon('compare')+'결과 비교'+icon('right',16),'button primary')}
    </div></div>`;
}
function info() {
  const d = details[s.active];
  if (!d) return '';
  const inExample = original().some(p=>p.refs.includes(d.id));
  const call = d.id === 'sort' ? original().find(x=>x.id==='sort').text : d.call;
  const refs = original().filter(p=>p.refs.includes(d.id));
  return `<div class="info g${d.group}">
    <div class="explain"><div class="infoTitle">${d.group ? badge(d.group) : icon('bulb')}<strong>${d.title}</strong>
    ${d.path ? act(`inspect:${d.path}`,d.path+icon('more',14),'path') : ''}</div>
    <p>${d.why}${inExample || !d.group?'':' 이 예제의 SQL에는 사용되지 않습니다.'}</p>
    ${refs.length > 1 ? `<div class="jump">관련 위치 ${refs.map((r,i)=>act(`jump:${r.id}`,`${i+1}. ${details[r.id].title}`)).join('')}</div>` : ''}</div>
    <div class="call"><code>${esc(call)}</code>${d.group===6?act('tab:window','윈도우 실험 열기'+icon('right',16),'link'):''}${act('viewQuery','조회에서 보기'+icon('right',16),'link')}</div></div>`;
}
function yamlBody() {
  return `<div class="codearea" id="yamlCode" data-scroll>${editor(currentYaml(),true)}
    ${!s.full && !assembled().length?`<div class="empty">
      <img src="layers.svg" alt="" width="288" height="153">
      <strong>SQL 구문을 선택해 보세요</strong>
      <p>선택한 구문에 맞춰 YAML이 이곳에 추가됩니다.</p></div>`:''}</div>`;
}
function mapper() {
  return `<div class="editors">
    <section class="panel pane"><div class="panelHead">
      <h2>${icon('code',21)}원본 SQL</h2><div class="actions">${copyBtn('original','원본 SQL')}</div></div>
      <div id="sqlCode" class="codearea" data-scroll>${editor(original())}</div>
    </section>
    <div class="connector">${icon('right',21)}</div>
    <section class="panel pane yamlPane"><div class="panelHead">
      <h2>${icon('layers',21)}메트릭 뷰 <span class="tag">YAML</span></h2>
      <div class="actions">
        <div class="seg">${act('partial','조립',!s.full?'on':'')}${act('complete','완성본',s.full?'on':'')}</div>
        <i class="divider"></i>
        ${s.full?act('copy:ddl','DDL 복사','link'):tool('undo','undo','조립 취소',!s.history.length)+tool('clear','reset','조립 지우기',!s.history.length&&!s.active)}
        ${copyBtn('yaml',s.full?'완성 YAML':'조립 중인 YAML')}
      </div></div>${yamlBody()}</section>
  </div>
  <section class="panel legendBox"><div class="legend">
    <strong>매핑 요소</strong>
    <div class="keys">${groups.slice(1).map((name,i)=>act(`legend:${i+1}`,badge(i+1)+name,`g${i+1} ${details[s.active]?.group===i+1?'current':''}`)).join('')}</div>
    ${act('drawer',icon('tree',17)+'요소 트리'+icon('more',15),'link')}</div>
    ${info()}</section>`;
}

function mappedId(path) {
  const root = path.split('.')[0];
  const exact = {version:'version',comment:'comment',filter:'filter',source:'source','joins.joins':'categories'};
  if (exact[path]) return exact[path];
  if (path.startsWith('measures.window')) return path.endsWith('offset') ? '' : 'cumulative_revenue';
  if (/^(joins|dimensions|measures)(\.(name|expr|on|source))?$/.test(path)) {
    return original().find(p=>groups[details[p.id]?.group]===root)?.id;
  }
}
function selectNode(path) {
  s.node=path;
  const split=path.split('.');
  while (split.length>1) { split.pop(); s.expanded.add(split.join('.')); }
}
function treeItems() {
  const paths = Object.keys(dictionary);
  return paths.map(path=>{
    const parts=path.split('.');
    const key=parts.pop();
    if (parts.some((_,i)=>!s.expanded.has(parts.slice(0,i+1).join('.')))) return '';
    const parent=paths.some(other=>other.startsWith(path+'.'));
    const open=s.expanded.has(path);
    const n=groups.indexOf(key);
    const arrow=parent?icon(open?'down':'more',16):'<i class="leaf"></i>';
    return `<div class="branch ${s.node===path?'chosen':''}" style="--level:${parts.length}">
      ${parent?act(`fold:${path}`,arrow,'fold',`aria-label="${key} ${open?'접기':'펼치기'}" aria-expanded="${open}"`):arrow}
      ${act(`node:${path}`,`${n>0 && (!parts.length||key==='window')?badge(n):''}<code>${key}</code>`,'node',`aria-pressed="${path===s.node}"`)}</div>`;
  }).join('');
}
function article() {
  const d=dictionary[s.node], id=mappedId(s.node);
  const used=id && original().some(p=>p.refs.includes(id));
  return `<article id="article" class="panel">
    <div class="crumb">${s.node.split('.').map((part,i,all)=>act('node:'+all.slice(0,i+1).join('.'),part)).join(icon('more',15))}</div>
    <h2>${esc(d.title)}</h2><p>${esc(d.description)}</p>
    <h3>언제 쓰나요?</h3><p>${esc(d.usage)}</p>
    <h3>YAML 예시</h3><pre>${syntax(d.yaml,true)}</pre>
    <h3>SQL과의 관계</h3><pre>${syntax(d.sql)}</pre>
    <div class="note">${icon('bulb',19)}<span>${esc(d.tip)}</span></div>
    ${s.node.startsWith('measures.window')?act('tab:window','윈도우 실험 열기'+icon('right'),'button winJump'):''}
    ${used?act('locate:'+id,'SQL에서 보기'+icon('right'),'button primary'):'<small>현재 예제의 원본 SQL에서 직접 사용하지 않는 항목입니다.</small>'}</article>`;
}
function explorer() {
  return `<div class="explorer"><section class="panel tree">
    <div class="panelHead"><h2>${icon('tree')}요소 트리</h2>${act('expand',s.expanded.size>5?'모두 접기':'모두 펼치기','link')}</div>
    <div id="treeItems" data-scroll>${treeItems()}</div></section>${article()}</div>`;
}

const format = (key,v) => typeof v !== 'number' ? esc(v) :
  v.toLocaleString('ko-KR',{maximumFractionDigits:2})+(['order_count','product_id'].includes(key)?'':'원');
function table(rows,cols,diffs=[],raw=false) {
  const headers = {...labels,order_id:'주문',order_date:'주문일',status:'상태',line_amount:'판매액'};
  return `<div class="tableScroll"><table><thead><tr>${cols.map(k=>`<th>${headers[k]}</th>`).join('')}</tr></thead>
    <tbody>${rows.map((row,i)=>`<tr class="${raw&&row.status==='TEST'?'excluded':''}">${cols.map(k=>{
      const mismatch = diffs.some(d=>d.index===i&&d.key===k);
      const duplicate = k==='order_id' && rows.filter(r=>r.order_id===row.order_id).length>1;
      return `<td class="${mismatch?'mismatch':duplicate?'duplicate':''}">${format(k,row[k])}</td>`;
    }).join('')}</tr>`).join('')}</tbody></table></div>`;
}
function toggles(keys,type) {
  return keys.map(key=>{
    const on=s.q[type].includes(key);
    const fixed=s.q.top && ['product_id','product_name','total_revenue'].includes(key);
    return act(`${type}:${key}`,(on?icon('check',15):icon('plus',15))+labels[key],`chip ${on?'on':''}`,`aria-pressed="${on}" ${fixed?'disabled':''}`);
  }).join('');
}
function queryPanel(metric,rows,diffs) {
  const parts=sqlParts(s.q,metric), name=metric?'metric':'raw';
  const code=parts.map(({id,text})=>{
    const highlight=id===s.queryHighlight?'highlight':'';
    if (!s.compare) return `<span class="${highlight}">${syntax(text)}</span>`;
    const targets=metric?[id]:model.metricTargets(id,s.q);
    return `<span class="queryPart ${highlight}" data-clause="${id}" data-targets="${targets.join(' ')}" tabindex="0">${syntax(text)}</span>`;
  }).join('\n');
  return `<section class="panel output ${name}"><div class="panelHead">
    <h2>${icon(metric?'layers':'code')}${metric?'메트릭 뷰 조회 SQL':'일반 SQL'}</h2>
    ${s.compare&&metric?'<small class="queryNote"></small>':''}${copyBtn(name,'조회 SQL')}</div>
    <pre>${code}</pre><div class="resultTitle">조회 결과 <small>${rows.length}행</small></div>
    ${table(rows,[...s.q.dims,...s.q.measures],diffs)}</section>`;
}

function shadeQuery(part) {
  const panels=app.querySelector('.outputs.both');
  if (!panels) return;
  panels.querySelectorAll('.paired').forEach(el=>el.classList.remove('paired'));
  const note=panels.querySelector('.queryNote');
  note.textContent='';
  if (!part) return;
  const raw=part.closest('.raw');
  const targets=part.dataset.targets.split(' ');
  part.classList.add('paired');
  panels.querySelectorAll(raw?'.metric .queryPart':'.raw .queryPart').forEach(other=>{
    if (targets.some(id=>other.dataset.targets.split(' ').includes(id))) other.classList.add('paired');
  });
  const id=part.dataset.clause;
  if (id==='filter') note.textContent='뷰에 정의된 공통 필터';
  else if (details[id]?.group===2) note.textContent='뷰에 정의된 조인';
}

// Moving between syntax-coloured tokens inside one expression keeps the pair lit.
for (const eventName of ['pointerover','pointerout','focusin','focusout']) {
  app.addEventListener(eventName,event=>{
    const part=event.target.closest('.queryPart');
    if (!part || part.contains(event.relatedTarget)) return;
    const entering=eventName==='pointerover'||eventName==='focusin';
    shadeQuery(entering?part:null);
  });
}

function query() {
  const q=s.q;
  const dims=['order_month','region',...new Set(examples[index].query.dims.filter(d=>!['order_month','region'].includes(d)))];
  const options=q.top ? dims.filter(d=>!['order_month','region'].includes(d)) : dims;
  const showTop=examples[index].query.top;
  const controls=`<section class="panel controls"><div class="panelHead">
    <h2>${icon('query')}조회 설정</h2><div class="actions">${act('definition','완성된 예제 뷰 보기','link')}${tool('defaults','reset','조회 기본값 복원')}</div></div>
    <div class="options">
    <div><strong>차원</strong>${toggles(options,'dims')}</div>
    <div><strong>측정값</strong>${toggles(Object.keys(model.measures),'measures')}</div>
    <div><strong>지역 필터</strong><div class="seg">${['','서울','부산'].map(r=>act(`region:${r}`,r||'전체',q.region===r?'on':'',`aria-pressed="${q.region===r}"`)).join('')}</div>
      ${showTop?act('ranking',(q.top?icon('check',15):icon('plus',15))+'매출 상위 3개',`chip ${q.top?'on':''}`):''}
      <small>공통 필터 · 테스트 주문 제외</small></div>
    ${q.top?'<small>매출 순위를 비교하기 위해 상품과 총매출을 고정합니다. 상위 3개를 해제하면 월과 지역도 선택할 수 있습니다.</small>':''}
    </div></section>`;
  const absent=model.measures[s.queryHighlight]&&!q.measures.includes(s.queryHighlight);
  const suggestion=absent?act(`measures:${s.queryHighlight}`,labels[s.queryHighlight]+' 조회에 추가','link'):'';
  if (!q.measures.length) return controls+`<div class="panel placeholder">조회할 측정값을 하나 이상 선택하세요. ${suggestion}</div>`;
  const metric=engine.metric(q), raw=s.compare?engine.raw(q):[], diffs=s.compare?engine.diff(raw,metric):[];
  const basis=q.measures.includes('avg_order_value')?engine.metric({...q,measures:['total_revenue','order_count','avg_order_value']}):[];
  return controls+`<div class="status"><small>내장 데이터로 계산한 예시 · Databricks 미연결</small>
    ${s.compare?`<span class="${diffs.length?'bad':'ok'}">${icon(diffs.length?'help':'tick',16)}${diffs.length?`${diffs.length}개 셀 불일치`:'두 결과가 일치합니다'}</span>`:''}
    ${suggestion}</div>
    ${s.compare?`<div class="seg switch">${act('side:raw','일반 SQL',s.side==='raw'?'on':'')}${act('side:metric','메트릭 뷰',s.side==='metric'?'on':'')}</div>`:''}
    <div class="outputs ${s.compare?'both':''} show-${s.side}">${s.compare?queryPanel(false,raw,diffs):''}${queryPanel(true,metric,diffs)}</div>
    ${basis.length?`<details class="panel basis"><summary>객단가 계산 근거 · 총매출 ÷ 고유 주문 수</summary>
      ${basis.map(row=>`<p>${q.dims.map(k=>row[k]).join(' · ')||'전체'} : ${format('',row.total_revenue)} ÷ ${row.order_count}건 = <b>${format('',row.avg_order_value)}</b></p>`).join('')}
      <p>1월 예시에서 상품 5행의 평균은 38,000원, 지역별 객단가의 단순 평균은 65,000원입니다. 전체 객단가는 190,000원 ÷ 4건 = 47,500원입니다.</p></details>`:''}`;
}

function saveScroll() {
  app.querySelectorAll('[data-scroll]').forEach(el=>s.scroll[el.id]=el.scrollTop);
  s.scroll[tab]=window.scrollY;
}
function render(switched=false) {
  const focused=document.activeElement?.dataset.action;
  if (!switched) saveScroll();
  toolBar();
  app.innerHTML=tab==='window'?windowLab.render():heading()+({map:mapper,tree:explorer,query})[tab]();
  app.querySelectorAll('[data-scroll]').forEach(el=>el.scrollTop=s.scroll[el.id]||0);
  if (switched) window.scrollTo(0,s.scroll[tab]||0);
  if (focused) document.querySelector(`[data-action="${focused}"]`)?.focus({preventScroll:true});
}
function changeTab(next,example=index) {
  saveScroll();
  if (popup.open) popup.close();
  index=example; s=states[index]; tab=next;
  if (location.hash==='#window'||next==='window') {
    history.replaceState(null,'',next==='window'?'#window':location.href.split('#')[0]);
  }
  render(true);
}
function reveal(el) {
  if (!el) return;
  const area=el.closest('[data-scroll]');
  if (!area) return;
  const a=area.getBoundingClientRect(),b=el.getBoundingClientRect();
  if (b.top<a.top||b.bottom>a.bottom) area.scrollTop+=b.top-a.top-20;
}
function revealMapping() {
  reveal($('#sqlCode .selected'));
  reveal($(`#yamlCode [data-id="${s.active}"]`)||$('#yamlCode .selected'));
}
function showDialog(type,title,body) {
  popup.className=type;
  popup.innerHTML=`<div class="panelHead"><h2 id="dialogTitle">${title}</h2>${tool('close','close','닫기')}</div><div class="dialogBody">${body}</div>`;
  if (!popup.open) popup.showModal();
}
function drawer() {
  showDialog('drawer','요소 탐색',explorer());
  reveal($('#popup .branch.chosen'));
}
function mobileSheet() {
  const id=s.active;
  const code=original().find(p=>p.id===id)?.text || details[id].title;
  const deps=model.dependencies(id,examples[index].query);
  const yaml=yamlParts(deps).filter(p=>p.id!=='version');
  showDialog('sheet','SQL 매핑',`<pre>${syntax(code)}</pre>${yaml.length?`<pre>${syntax(text(yaml),true)}</pre>`:''}${info()}`);
}
function mapping(id,build) {
  s.active=id;
  if (details[id].path) selectNode(details[id].path);
  if (build && !s.full) {
    const added=model.dependencies(id,examples[index].query).filter(item=>!assembled().includes(item));
    if (added.length) s.history.push(added);
  }
  render();
  revealMapping();
  if (mobile() && build) mobileSheet();
}
function showData() {
  showDialog('data','원본 데이터 · 주문 상품',`<p>주문 상품에 고객, 상품, 카테고리를 연결한 9개 행입니다. 같은 주문 번호는 한 건으로 세고, 테스트 주문은 모든 집계에서 제외합니다.</p>
    ${table(engine.rows,['order_id','order_date','region','product_name','category_name','line_amount','status'],[],true)}
    <div class="note">${icon('bulb')}1월 정상 주문은 상품 5행, 주문 4건입니다. 객단가 계산에는 행 수가 아닌 주문 수를 사용합니다.</div>`);
}
function definition() {
  showDialog('definition','완성된 예제 뷰',`<div class="actions">${act('copy:yamlFull','YAML 복사','button')}${act('copy:ddl','DDL 복사','button')}</div>
    <pre>${syntax(text(yamlParts()),true)}</pre><small>예제 테이블을 먼저 준비하세요. Databricks 환경에서 실행 검증하지 않은 예시입니다.</small>`);
}
function help() {
  showDialog('help','사용 가이드',`<h3>SQL 매핑</h3><p>SQL에서 궁금한 식을 누르면 오른쪽에 YAML이 쌓입니다. 반대로 YAML을 누르면 관련 SQL을 모두 찾을 수 있어요. 완성본을 열어도 조립 내용은 남습니다.</p>
    <h3>요소 탐색</h3><p>트리에서 항목을 선택하면 의미, 작성 예시, 주의할 점을 확인할 수 있습니다. 예제 제목을 누르면 다른 분석으로 전환합니다.</p>
    <h3>조회 실험</h3><p>조립 상태와 무관하게 완성된 예제 뷰로 실험합니다. 지역 차원을 꺼 보세요. 월별 객단가는 지역별 값의 평균이 아니라 매출과 주문 수로 다시 계산됩니다.</p>
    <h3>윈도우 실험</h3><p>막대를 눌러 기준 행을 바꾸고 파란색으로 표시된 기간을 확인하세요. 월말 잔액 예제에서는 첫 값과 마지막 값을 비교할 수 있습니다. 기존 주문과 별도의 기간별 예시 데이터를 씁니다.</p>
    <div class="note">모든 결과는 브라우저에서 내장 데이터로 계산합니다. 복사용 SQL과 YAML은 예제 테이블이 필요하며 Databricks에서 실행 검증하지 않았습니다.</div>`);
}
async function copy(key) {
  const values={original:()=>text(original()),yaml:()=>text(currentYaml()),yamlFull:()=>text(yamlParts()),ddl:()=>model.ddl,
    raw:()=>text(sqlParts(s.q)),metric:()=>text(sqlParts(s.q,true)),win:windowLab.code};
  const value=values[key]();
  try { await navigator.clipboard.writeText(value); }
  catch {
    const field=document.createElement('textarea');
    (popup.open?popup:document.body).append(field);
    field.value=value; field.select();
    let copied=false;
    try { copied=document.execCommand('copy'); }
    finally { field.remove(); }
    if (!copied) {
      showDialog('manual','직접 복사',`<pre>${esc(value)}</pre>`);
      return;
    }
  }
  const msg=key==='yaml'&&!s.full?'조립 중인 YAML을 복사했습니다.':'복사했습니다 · 예제 테이블 필요 · 실행 미검증';
  if (popup.open) {
    const title=$('#dialogTitle'),old=title.textContent;
    title.textContent='복사했습니다';
    setTimeout(()=>title.textContent=old,1500);
  } else notify(msg);
}

function treeChange(action,path) {
  if (action==='node') {
    selectNode(path);
    s.expanded.add(path);
  } else if (action==='fold') {
    if (s.expanded.has(path)) s.expanded.delete(path); else s.expanded.add(path);
  } else {
    s.expanded=s.expanded.size>5?new Set():new Set(Object.keys(dictionary));
  }
  if (popup.open) {
    const pos=$('#popup #treeItems').scrollTop;
    drawer();
    $('#popup #treeItems').scrollTop=pos;
    $(`#popup [data-action="${action}${path?':'+path:''}"]`)?.focus({preventScroll:true});
  } else render();
  if (mobile() && action==='node') $('#article').scrollIntoView({block:'start'});
}
function queryChange(action,key) {
  const q=s.q;
  if (['dims','measures'].includes(action)) {
    q[action]=q[action].includes(key)?q[action].filter(k=>k!==key):[...q[action],key];
    s.queryHighlight=q[action].includes(key)?key:'';
  }
  if (action==='region') {q.region=key;s.queryHighlight='where';}
  if (action==='compare') s.compare=!s.compare;
  if (action==='side') s.side=key;
  if (action==='defaults') {s.q=structuredClone(examples[index].query);s.queryHighlight='';}
  if (action==='ranking') {
    q.top=!q.top;
    if (q.top) {
      q.dims=['product_id','product_name',...q.dims.filter(d=>d==='category_name')];
      if (!q.measures.includes('total_revenue')) q.measures.unshift('total_revenue');
    }
    s.queryHighlight='limit';
  }
  const basisOpen=$('.basis')?.open;
  const before=[...app.querySelectorAll('.output')].map(el=>Array.from(el.querySelectorAll('td'),td=>td.textContent));
  render();
  if ($('.basis')) $('.basis').open=!!basisOpen;
  if (['dims','measures','region','ranking'].includes(action)) {
    app.querySelectorAll('.output').forEach((el,n)=>el.querySelectorAll('td').forEach((td,i)=>{
      if (before[n]?.[i]!==td.textContent) td.classList.add('changed');
    }));
  }
}
document.addEventListener('click',async event=>{
  const btn=event.target.closest('[data-action]');
  if (!event.target.closest('.picker')) closePicker();
  if (event.target===popup) popup.close();
  if (!btn) return;
  const [action,key,value]=btn.dataset.action.split(':');
  switch (action) {
    case 'win': {
      const fromRow=btn.closest('.winCompare');
      windowLab.change(key,value);
      render();
      if (fromRow) $('.winReadout').scrollIntoView({block:'nearest'});
      return;
    }
    case 'pick':
      $('#examples').hidden=!$('#examples').hidden;
      btn.setAttribute('aria-expanded',String(!$('#examples').hidden));
      return;
    case 'choose': changeTab(tab,Number(key)); $('.pick').focus(); return;
    case 'tab': changeTab(key); return;
    case 'sql': case 'yaml': mapping(key,action==='sql'); return;
    case 'jump': {
      popup.close();
      const el=$(`#sqlCode [data-id="${key}"]`);
      reveal(el); el?.focus({preventScroll:true}); return;
    }
    case 'legend': {
      const part=original().find(p=>details[p.id]?.group===Number(key));
      if (part) mapping(part.id,true);
      else {selectNode(key==='6'?'measures.window':groups[key]); drawer();}
      return;
    }
    case 'complete': case 'partial': s.full=action==='complete'; render(); revealMapping(); return;
    case 'undo': s.history.pop(); s.active=''; render(); return;
    case 'clear': s.history=[];s.active='';render();return;
    case 'results': s.compare=true;changeTab('query');return;
    case 'viewQuery': s.queryHighlight=s.active;changeTab('query');return;
    case 'data': showData(); return;
    case 'help': help(); return;
    case 'close': popup.close(); return;
    case 'drawer': drawer(); return;
    case 'inspect': selectNode(key);drawer();return;
    case 'locate': changeTab('map');mapping(key,false);return;
    case 'definition': definition();return;
    case 'node':case 'fold':case 'expand':treeChange(action,key);return;
    case 'copy':await copy(key);return;
    case 'full':
      try {
        if (document.fullscreenElement) await document.exitFullscreen();
        else await document.documentElement.requestFullscreen();
      } catch {notify('브라우저에서 전체 화면을 지원하지 않습니다.');}
      return;
    default:queryChange(action,key);
  }
});
function closePicker() {
  if ($('#examples')) {$('#examples').hidden=true;$('.pick').setAttribute('aria-expanded','false');}
}
document.addEventListener('fullscreenchange',toolBar);
window.addEventListener('hashchange',()=>{
  if (location.hash==='#window') changeTab('window');
  else if (tab==='window') changeTab('map');
});
document.addEventListener('keydown',event=>{
  if (event.key==='Escape'&&$('#examples')&&!$('#examples').hidden) {closePicker();$('.pick').focus();}
  if (!event.target.closest('.branch')) return;
  const node=event.target.closest('.branch').querySelector('.node');
  const list=Array.from(node.closest('.tree').querySelectorAll('.node'));
  const fold=node.closest('.branch').querySelector('.fold');
  if (event.key==='ArrowUp'||event.key==='ArrowDown') {
    event.preventDefault();list[list.indexOf(node)+(event.key==='ArrowUp'?-1:1)]?.focus();
  } else if ((event.key==='ArrowRight'||event.key==='ArrowLeft') && fold) {
    event.preventDefault();
    if ((event.key==='ArrowRight')!==(fold.getAttribute('aria-expanded')==='true')) fold.click();
  }
});
render();
