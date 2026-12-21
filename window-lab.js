'use strict';

const windowLab = (() => {
  const {initial,calculate,update,date,series,ranges,presets,specification}=windowModel;
  let cfg=initial('cumulative'), explain=true, codeTab='yaml';
  const money=value=>value===null?'NULL':`${value.toLocaleString('ko-KR')}만원`;
  const label=month=>date(month,cfg.unit,cfg.source==='annual');
  const unitName=()=>cfg.unit===1?'월':'분기';
  const button=(action,value,caption,selected,cls='')=>act(`win:${action}:${value}`,caption,
    `${cls} ${selected?'on':''}`,`aria-pressed="${selected}"`);
  const toggle=(action,options,value)=>`<div class="seg">${Object.entries(options).map(([key,caption])=>
    button(action,key,caption,String(value)===key)).join('')}</div>`;
  const hint=message=>explain?`<p class="winHint">${message}</p>`:'';

  function settings({ordinary,selected}) {
    const quarterly=cfg.unit===3;
    const span=['trailing','leading'].includes(cfg.range);
    const {axis,range,offset}=specification(cfg);
    const excluded=cfg.range==='trailing'?'이전':'이후';
    const rangeHint=span?`기준 시점은 빼고 그 ${excluded} ${cfg.size}${quarterly?'분기를':'개월을'} 더합니다.`:
      {current:'기준 시점 하나만 봅니다. 오늘 날짜를 뜻하지 않습니다.',cumulative:'처음부터 기준 시점까지 포함해 더합니다.',all:'어느 행에서나 모든 기간을 더합니다. 이동해도 범위는 같습니다.'}[cfg.range];
    const offsets=[...(cfg.source==='annual'?[-12]:[]),-cfg.unit,0,cfg.unit];
    const offsetLabel=n=>n===-12?(quarterly?'전년 동기':'전년 동월'):n===0?'이동 없음':`${n<0?'−':'+'}1${quarterly?'분기':'개월'}`;
    return `<section class="panel winSettings">
      <div class="panelHead"><h2>${icon('tune',20)}윈도우 설정</h2>${tool('win:reset','reset','현재 예제 초기화')}</div>
      <div class="winMobileResult"><span>${cfg.collapsed?'전체':label(selected.month)} · ${money(ordinary)}</span>${icon('right',16)}<b>적용 후 ${money(selected.result)}</b></div>
      <div class="winField"><div><strong>시간축</strong><code>order: ${axis}</code></div>
        ${cfg.source==='balance'?'<span>월말 기준 · snapshot_month</span>':toggle('unit',{1:'월별',3:'분기별'},cfg.unit)}
        ${hint('표시 순서가 아니라 계산의 기준이 되는 날짜 차원입니다.')}</div>
      <div class="winField"><div><strong>계산 범위</strong><code>range: ${range}</code></div>
        <div class="winRange">${Object.entries(ranges).map(([key,title])=>button('range',key,title,key===cfg.range)).join('')}</div>
        ${span?`<div class="winSizes">${[1,2,3].map(n=>button('size',n,n+(quarterly?'분기':'개월'),cfg.size===n)).join('')}</div>`:''}
        ${hint(rangeHint)}</div>
      <div class="winField"><div><strong>범위 이동</strong><code>offset${cfg.offset?': '+offset:' 미지정'}</code></div>
        <div class="seg">${offsets.map(n=>act(`win:offset:${n}`,offsetLabel(n),cfg.offset===n?'on':'',`aria-pressed="${cfg.offset===n}" ${cfg.range==='all'?'disabled':''}`)).join('')}</div>
        ${hint(cfg.range==='all'?'전체 기간에서는 offset이 적용되지 않습니다.':'결과 행은 그대로 두고, 계산할 구간만 앞뒤로 옮깁니다.')}</div>
      <div class="winField"><div><strong>대표 시점</strong><code>semiadditive: ${cfg.pick}</code></div>
        <div class="seg">${button('pick','first','첫 값 · first',cfg.pick==='first')}${button('pick','last','마지막 값 · last',cfg.pick==='last')}</div>
        ${hint(cfg.collapsed?`전체 기간 중 ${label(selected.month)}의 윈도우 값을 사용합니다.`:`지금은 ${unitName()}별로 조회합니다. 첫 값 또는 마지막 값을 누르면 시간축을 빼고 비교합니다.`)}</div>
    </section>`;
  }

  function plot({rows,selected}) {
    const max=Math.max(...rows.map(r=>r.value));
    const multiple=cfg.source==='annual';
    const chunks=[];
    for (let i=0;i<rows.length;i+=6) {
      const group=rows.slice(i,i+6);
      chunks.push(`<div class="winBars" style="--cols:${group.length}">
        ${group.map(row=>{
          const included=selected.frame.some(f=>f.month===row.month);
          const anchor=selected.month===row.month;
          const target=selected.target===row.month && !anchor;
          const caption=anchor?(cfg.collapsed?'대표':'기준'):target?'이동':included?'포함':'';
          const description=`${date(row.month,cfg.unit)} ${money(row.value)}${included?', 계산에 포함':''}${cfg.collapsed?', 이 시점의 행 보기':''}`;
          return act(`win:anchor:${row.month}`,
            `<span class="winFlag">${caption}</span>
            <span class="winColumn"><b>${row.value}</b><i style="height:${100*row.value/max}%"></i></span>
            <span class="winDate">${multiple?date(row.month,cfg.unit).slice(2,4)+'.':''}${date(row.month,cfg.unit,false)}</span>`,
            `winBar ${included?'inside':''} ${anchor?'anchor':''} ${target?'target':''}`,
            `aria-label="${description}" title="${description}" aria-pressed="${anchor}"`);
        }).join('')}</div>`);
    }
    return `<div class="winPlot ${multiple?'many':''}">
      <div class="winLegend"><span>단위: 만원</span><span><i></i>계산에 포함</span><span><i></i>${cfg.collapsed?'대표 시점':'결과 행'}</span></div>
      ${chunks.join('')}</div>`;
  }
  function explainResult({selected,ordinary}) {
    const {frame,result,target,month}=selected;
    const balance=cfg.source==='balance';
    const time=label(month);
    const shifted=cfg.offset?`${time} 행에서 ${date(target,cfg.unit)} 기준으로 계산 범위를 옮겼습니다. `:'';
    const collapse=cfg.collapsed?`시간축을 그룹에서 빼면 ${cfg.pick==='first'?'첫':'마지막'} 시점인 ${time}의 계산값을 사용합니다. `:'';
    const bracket=frame.length>1?`${label(frame[0].month)}~${label(frame.at(-1).month)}`:frame.length?label(frame[0].month):'해당 기간 없음';
    let why;
    if (result===null) why='이 범위에는 관측값이 없어 0원이 아닌 NULL입니다.';
    else if (balance && cfg.range!=='current') why='잔액은 그때 보유한 금액입니다. 여러 시점을 합산하면 같은 돈이 중복됩니다. 현재 기간(current)으로 바꿔 보세요.';
    else if (balance && cfg.collapsed) why=`잔액을 모두 더한 ${money(ordinary)}은 실제 잔액이 아닙니다. ${bracket}에 보유한 잔액은 ${money(result)}입니다.`;
    else if (cfg.range==='current'&&!cfg.offset&&!cfg.collapsed) why='기준 행 하나만 보므로 일반 집계와 같습니다. 범위를 누적으로 바꿔 차이를 확인해 보세요.';
    else if (cfg.range==='all') why='기준 행과 관계없이 모든 기간의 합계가 반복됩니다.';
    else if (cfg.range==='trailing'||cfg.range==='leading') why=`${label(target)} 자체는 제외합니다. ${frame.length<cfg.size?'일부 기간에 데이터가 없어 ':''}${bracket} 데이터만 계산에 들어갑니다.`;
    else if (cfg.range==='current') why=`${bracket}의 값 하나만 가져옵니다.`;
    else why=`${label(frame[0].month)}부터 ${label(frame.at(-1).month)}까지 실제 매출을 한 번씩 더합니다.`;
    const formula=frame.length>1?`${frame.map(f=>f.value).join(' + ')} = ${money(result)}`:frame.length?`${bracket} · ${money(result)}`:'데이터 없음 → NULL';
    return `<div class="winReadout" aria-live="polite" aria-atomic="true">
      <div class="winNumbers"><div><span>일반 집계 · ${cfg.collapsed?'전체 합계':time}</span><strong>${money(ordinary)}</strong></div>
        ${icon('right',22)}
        <div><span>윈도우 적용 · ${bracket}</span><strong>${money(result)}</strong></div></div>
      <div class="winMath"><b>${formula}</b>${hint(collapse+shifted+why)}</div></div>`;
  }
  function comparison({rows,selected,ordinary}) {
    const same=cfg.collapsed && rows[0].result===rows.at(-1).result;
    const reason=cfg.range==='all'
      ? '전체 기간(all)은 모든 시점에서 같은 합계를 계산합니다. 현재 기간(current)으로 바꾸면 각 시점의 값만 비교할 수 있습니다.'
      : selected.result===null ? '첫 시점과 마지막 시점 모두 계산 범위에 데이터가 없어 NULL입니다.'
      : '첫 시점과 마지막 시점의 윈도우 계산 결과가 같습니다.';
    const heading=cfg.collapsed?`${cfg.pick==='first'?'첫 값':'마지막 값'} · ${cfg.pick}`:'기간';
    const resultRows=cfg.collapsed?[selected]:rows;
    return `<section class="panel winCompare"><div class="panelHead"><h2>${icon('table')}적용 전후 비교</h2>
      <small>${cfg.collapsed?heading:unitName()+'별 조회'} · ${resultRows.length}행</small></div>
      <table><thead><tr><th>${cfg.collapsed?'대표 시점':'기간'}</th><th>${cfg.collapsed?'전체 합계':'일반 집계'}</th><th>윈도우 적용</th></tr></thead>
      <tbody>${resultRows.map(r=>`<tr class="${r.month===selected.month?'chosen':''}"><td>${cfg.collapsed?label(r.month):act(`win:anchor:${r.month}`,label(r.month))}</td>
        <td>${money(cfg.collapsed?ordinary:r.value)}</td><td><b>${money(r.result)}</b></td></tr>`).join('')}</tbody></table>
      ${same?`<div class="winMath">${icon('bulb')} ${reason}</div>`:''}</section>`;
  }
  function code() {
    const spec=specification(cfg);
    return `<section class="panel winCode"><div class="panelHead">
      <h2>${icon('code')}예제 코드</h2><div class="actions">${toggle('code',{yaml:'YAML',sql:'조회 SQL'},codeTab)}${copyBtn('win',codeTab.toUpperCase())}</div></div>
      <pre>${syntax(spec[codeTab],codeTab==='yaml')}</pre>
      <small>${codeTab==='yaml'?`측정값 정의 일부 · ${spec.axis} 날짜 차원 필요`:'예제 뷰에서 미리 정의한 측정값을 호출합니다.'}
      ${cfg.offset?' 날짜 offset은 DBR 18.1+ 및 YAML 1.1+가 필요합니다.':''}</small></section>`;
  }
  function renderLab() {
    const data=calculate(cfg), name=series[cfg.source].label;
    return `<div class="winLab">
      <div class="heading"><div class="context"><h1>윈도우 측정값</h1>
        <p>막대를 선택하면 그 시점의 결과를 계산할 때 어떤 데이터가 쓰이는지 볼 수 있습니다.</p></div>
        <div class="actions">${act('win:explain',icon('bulb')+(explain?'설명 숨기기':'설명 보기'),'button',`aria-pressed="${explain}"`)}</div></div>
      <div class="winPresets">${Object.entries(presets).map(([key,p])=>button('preset',key,p.title,cfg.preset===key)).join('')}</div>
      <div class="winGrid"><section class="panel winStory">
        <div class="panelHead"><h2>${icon('window')} ${cfg.source==='annual'?'2025–26년':'2026년'} ${name}</h2>
          ${act('win:collapse',cfg.collapsed?`${unitName()}별로 다시 보기`:`${unitName()} 빼고 한 줄로 보기`,'link',`aria-pressed="${cfg.collapsed}"`)}</div>
        ${plot(data)}${explainResult(data)}</section>
        ${settings(data)}${comparison(data)}${code()}
      </div>
      <small class="winSource">실험용 가상 데이터 · Databricks 미연결 · 실행 미검증</small>
    </div>`;
  }
  function change(action,value) {
    if (action==='explain') explain=!explain;
    else if (action==='code') codeTab=value;
    else if (action==='reset') cfg=initial(cfg.preset);
    else cfg=update(cfg,action,value);
  }
  return {render:renderLab,change,code:()=>specification(cfg)[codeTab]};
})();
