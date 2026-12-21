'use strict';

// Months are calendar positions relative to January 2026, not row numbers.
const windowModel = (() => {
  const revenue = [19, 11, 24, 16, 32, 21];
  const series = {
    sales: { label:'매출', column:'line_amount', start:0, values:revenue },
    annual: { label:'매출', column:'line_amount', start:-12, values:[14,9,18,12,26,15,20,24,17,19,21,28,...revenue] },
    balance: { label:'월말 잔액', column:'balance', start:0, values:[50,75,60] }
  };
  const presets = {
    cumulative: {title:'누적 매출', source:'sales', range:'cumulative', anchor:3},
    trailing: {title:'직전 3개월', source:'sales', range:'trailing', anchor:3},
    prior: {title:'전년 동월', source:'annual', range:'current', anchor:3, offset:-12},
    balance: {title:'월말 잔액', source:'balance', range:'current', anchor:2, collapsed:true}
  };
  const ranges = {
    current:'현재 기간', trailing:'직전 기간', leading:'다음 기간', cumulative:'누적', all:'전체 기간'
  };
  const initial = preset => ({
    preset, unit:1, size:3, offset:0, collapsed:false, pick:'last', ...presets[preset]
  });
  const period = (month,unit) => Math.floor(month/unit)*unit;
  const date = (month,unit=1,year=true) => {
    const m = ((month%12)+12)%12;
    return (year ? `${2026+Math.floor(month/12)}년 `:'')+
      (unit===3 ? `${Math.floor(m/3)+1}분기` : `${m+1}월`);
  };
  function groups(cfg) {
    const {start,values}=series[cfg.source];
    const result=[];
    for (let i=0;i<values.length;i+=cfg.unit) {
      result.push({month:start+i,value:values.slice(i,i+cfg.unit).reduce((a,b)=>a+b,0)});
    }
    return result;
  }
  function includes(month, target, cfg) {
    const delta=month-target, width=cfg.unit*cfg.size;
    switch(cfg.range) {
      case 'current': return delta===0;
      case 'trailing': return -width<=delta && delta<0;
      case 'leading': return delta>0 && delta<=width;
      case 'cumulative': return delta<=0;
      case 'all': return true;
    }
  }
  function calculate(cfg) {
    const periods=groups(cfg);
    const rows=periods.map(item=>{
      const target=item.month+(cfg.range==='all'?0:cfg.offset);
      const frame=periods.filter(other=>includes(other.month,target,cfg));
      return {...item,target,frame,result:frame.length?frame.reduce((sum,r)=>sum+r.value,0):null};
    });
    const selected=cfg.collapsed ? (cfg.pick==='first'?rows[0]:rows.at(-1))
      : rows.find(r=>r.month===period(cfg.anchor,cfg.unit));
    const ordinary=cfg.collapsed ? rows.reduce((sum,r)=>sum+r.value,0) : selected.value;
    return {rows,selected,ordinary};
  }
  function update(cfg,action,value) {
    const next={...cfg};
    switch (action) {
      case 'preset': return initial(value);
      case 'anchor':
        next.anchor=Number(value);
        next.collapsed=false;
        break;
      case 'unit':
        next.unit=Number(value);
        if (next.offset%next.unit!==0) next.offset=0;
        break;
      case 'range':
        next.range=value;
        if (value==='all') next.offset=0;
        break;
      case 'size': next.size=Number(value); break;
      case 'offset': next.offset=Number(value); break;
      case 'collapse': next.collapsed=!next.collapsed; break;
      case 'pick': next.pick=value; next.collapsed=true; break;
    }
    return next;
  }
  function specification(cfg) {
    const balance=cfg.source==='balance';
    const axis=balance?'snapshot_month':cfg.unit===3?'order_quarter':'order_month';
    const span=cfg.size*cfg.unit;
    const range=['trailing','leading'].includes(cfg.range)?`${cfg.range} ${span} month`:cfg.range;
    const offset=cfg.offset===-12?'-1 year':`${cfg.offset} month`;
    const expr=`SUM(${series[cfg.source].column})`;
    const yaml=`measures:
  - name: base_value
    expr: ${expr}
  - name: window_value
    expr: ${expr}
    window:
      - order: ${axis}
        range: ${range}${cfg.offset?`\n        offset: ${offset}`:''}
        semiadditive: ${cfg.pick}`;
    const sql=`SELECT ${cfg.collapsed?'':axis+',\n       '}MEASURE(base_value) AS ordinary,
       MEASURE(window_value) AS with_window
FROM ${balance?'balance_metrics':'sales_metrics'}${cfg.collapsed?'':`\nGROUP BY ALL\nORDER BY ${axis}`};`;
    return {axis,range,offset,yaml,sql};
  }
  return {series,presets,ranges,initial,calculate,update,specification,date};
})();
if (typeof module!=='undefined') module.exports=windowModel;
