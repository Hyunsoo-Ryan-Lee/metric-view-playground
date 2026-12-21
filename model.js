'use strict';

const model = (() => {
  const examples = [
    ['월별·지역별 객단가', '조인과 측정값 조합', '테스트 주문을 제외하고 월별·지역별 매출, 주문 수와 객단가를 구합니다.',
      ['order_month', 'region'], ['total_revenue', 'order_count', 'avg_order_value']],
    ['월별 매출', '기본 집계와 필터', '테스트 주문을 제외한 매출을 월별로 집계합니다.',
      ['order_month'], ['total_revenue']],
    ['지역별 누적 매출', '윈도우 측정값', '각 지역의 매출이 월별로 얼마나 쌓였는지 확인합니다.',
      ['order_month', 'region'], ['total_revenue', 'cumulative_revenue']],
    ['지역별 매출 상위 상품', '중첩 조인과 조회 조건', '서울에서 매출이 가장 높은 상품 세 개와 카테고리를 찾습니다.',
      ['product_id', 'product_name', 'category_name'], ['total_revenue'], '서울', true],
  ].map(([name, topic, description, dims, measures, region = '', top = false]) =>
    ({ name, topic, description, query: { dims, measures, region, top } }));

  const dimensions = {
    order_month: ['월', "DATE_TRUNC('MONTH', o.order_date)", "DATE_TRUNC('MONTH', order_date)"],
    region: ['지역', 'c.region', 'customers.region', 'customers'],
    product_id: ['상품 ID', 'o.product_id', 'source.product_id'],
    product_name: ['상품', 'p.product_name', 'products.product_name', 'products'],
    category_name: ['카테고리', 'cat.category_name', 'products.categories.category_name', 'categories']
  };
  const measures = {
    total_revenue: ['총매출', 'SUM(o.line_amount)', 'SUM(line_amount)'],
    order_count: ['주문 수', 'COUNT(DISTINCT o.order_id)', 'COUNT(DISTINCT order_id)'],
    avg_order_value: ['객단가', 'SUM(o.line_amount) /\n    COUNT(DISTINCT o.order_id)', 'MEASURE(total_revenue) / MEASURE(order_count)'],
    cumulative_revenue: ['누적 매출', '', 'SUM(line_amount)']
  };
  const labels = Object.fromEntries(Object.entries({ ...dimensions, ...measures }).map(([k,v]) => [k,v[0]]));
  const view = 'main.sales.revenue_metrics';
  const groups = ['query', 'source', 'joins', 'filter', 'dimensions', 'measures', 'window'];
  const details = {};
  function define(id, group, path, title, why, call, deps = []) {
    details[id] = { id, group, path, title, why, call, deps };
  }
  define('version',0,'version','YAML 버전','SQL에 대응하는 구문은 없습니다. 이 예제는 YAML 1.1 문법으로 작성했습니다.','version: 1.1');
  define('comment',0,'comment','뷰 설명','뷰의 목적을 카탈로그와 Genie에 설명합니다. 조회 결과 자체를 바꾸지 않습니다.','comment');
  define('source',1,'source','기준 데이터','주문 상품 한 행을 매출 계산의 출발점으로 삼습니다. 조회할 때는 테이블 대신 메트릭 뷰를 읽습니다.',`FROM ${view}`);
  define('filter',3,'filter','공통 필터','모든 집계에서 테스트 주문을 제외합니다. 이번에만 적용할 지역 조건은 조회 SQL에 남깁니다.',"status <> 'TEST'");
  define('customers',2,'joins.on','고객 조인','주문에 없는 지역을 고객 정보에서 가져옵니다. 고객 키가 유일해야 매출이 중복되지 않습니다.','customers.region');
  define('products',2,'joins.on','상품 조인','상품 ID로 상품명을 가져옵니다. 이 예제의 모든 주문 상품에는 일치하는 상품이 하나씩 있습니다.','products.product_name');
  define('categories',2,'joins.joins','중첩 조인','상품에서 카테고리로 한 번 더 연결합니다. 경로에 상위 조인의 별칭도 포함합니다.','products.categories.category_name',['products']);
  for (const [key,[label,,,join]] of Object.entries(dimensions)) {
    const why = key === 'order_month' ? '날짜를 월의 시작일로 바꿔 월별로 묶을 수 있게 합니다. 실제로 묶을지는 조회할 때 정합니다.'
      : `${join ? '먼저 필요한 조인을 연결합니다. ' : ''}${label} 값을 그룹화하거나 필터링할 수 있는 차원으로 정의합니다.`;
    define(key,4,'dimensions.expr',`${label} 차원`,why,key,join ? [join] : []);
  }
  define('total_revenue',5,'measures.expr','총매출','선택한 그룹에 속하는 상품 행의 금액을 더합니다. 월이나 지역이 바뀌어도 같은 식을 씁니다.','MEASURE(total_revenue)');
  define('order_count',5,'measures.expr','주문 수','한 주문에 상품이 여러 개여도 주문 번호는 한 번만 셉니다. 객단가의 분모에도 사용합니다.','MEASURE(order_count)');
  define('avg_order_value',5,'measures.expr','객단가','한 주문에 상품이 여러 개일 수 있습니다. 먼저 총매출과 고유 주문 수를 정의한 뒤, 현재 그룹의 매출을 주문 수로 나눕니다.','MEASURE(avg_order_value)',['total_revenue','order_count']);
  define('cumulative_revenue',6,'measures.window','누적 매출','월 차원을 시간축으로 정하고 첫 달부터 현재 달까지 더합니다. 지역을 함께 조회할 때만 지역별로 나눠 누적합니다.','MEASURE(cumulative_revenue)',['order_month']);
  define('group',4,'dimensions','그룹화 기준','차원은 묶을 수 있는 기준입니다. 조회에서 선택한 차원으로만 그룹을 만듭니다.','GROUP BY ALL');
  define('where',0,'','조회할 때 지정','서울은 이번 질문의 조건입니다. 공통 필터에 넣으면 부산을 조회할 수 없습니다.',"WHERE region = '서울'",['region']);
  define('sort',0,'','조회할 때 지정','결과를 표시할 순서는 질문마다 달라집니다. 정렬은 조회 SQL에 남깁니다.','ORDER BY');
  define('limit',0,'','조회할 때 지정','상위 세 개는 매출의 정의가 아닌 이번 질문의 결과 개수입니다.','LIMIT 3');

  // Both the mapper and the comparison view use the same tagged SQL clauses.
  function sqlParts(q, metric = false) {
    const { dims, measures: selected, region, top } = q;
    const parts = [];
    const add = (id, text, refs = []) => parts.push({id, text, refs:[id,...refs]});
    const product = dims.includes('product_name') || dims.includes('category_name');
    const other = dims.filter(d => d !== 'order_month').map(d => dimensions[d][1]);
    const partition = other.length ? `PARTITION BY ${other.join(', ')}\n    ` : '';
    const window = dims.includes('order_month')
      ? `SUM(SUM(o.line_amount)) OVER (\n    ${partition}ORDER BY ${dimensions.order_month[1]}\n    ROWS UNBOUNDED PRECEDING\n  )` : 'SUM(o.line_amount)';
    add('select','SELECT');
    const fields = [...dims,...selected];
    fields.forEach((key,i) => {
      const dim = dimensions[key];
      let expression;
      if (metric) expression = dim ? key : `MEASURE(${key}) AS ${key}`;
      else {
        const raw = dim ? dim[1] : key === 'cumulative_revenue' ? window : measures[key][1];
        expression = `${raw}${raw.length + key.length > 42 ? '\n    ' : ' '}AS ${key}`;
      }
      const refs = key === 'avg_order_value' ? ['total_revenue','order_count'] : dim?.[3] ? [dim[3]] : [];
      add(key, `  ${expression}${i === fields.length-1 ? '' : ','}`, refs);
    });
    add('source', metric ? `FROM ${view}` : 'FROM main.sales.order_lines o');
    if (!metric) {
      if (dims.includes('region') || region) add('customers','LEFT JOIN main.sales.customers c\n  ON o.customer_id = c.customer_id');
      if (product) add('products','LEFT JOIN main.sales.products p\n  ON o.product_id = p.product_id');
      if (dims.includes('category_name')) add('categories','LEFT JOIN main.sales.categories cat\n  ON p.category_id = cat.category_id');
      add('filter',"WHERE o.status <> 'TEST'");
    }
    if (region) add('where',`${metric ? 'WHERE region' : '  AND c.region'} = '${region}'`);
    if (dims.length) add('group',metric ? 'GROUP BY ALL' : `GROUP BY ${dims.map(d=>dimensions[d][1]).join(',\n         ')}`,dims);
    if (top) {
      add('sort','ORDER BY total_revenue DESC, product_id');
      add('limit','LIMIT 3');
    } else if (dims.length) add('sort',`ORDER BY ${dims.join(', ')}`);
    parts.at(-1).text += ';';
    return parts;
  }

  function dependencies(id, query) {
    const ids = new Set();
    function include(key) {
      if (ids.has(key)) return;
      const d = details[key];
      if (!d) return;
      const deps = key === 'group' ? query.dims : d.deps;
      deps.forEach(include);
      if (d.group && key !== 'group') ids.add(key);
    }
    include(id);
    return [...ids];
  }

  // Map a whole expression, not its component measures or its rendered line number.
  function metricTargets(id, query) {
    if (id === 'filter') return ['source'];
    if (details[id]?.group !== 2) return [id];
    const fields = query.region ? [...query.dims,'where'] : query.dims;
    return ['source', ...fields.filter(key => dependencies(key,query).includes(id))];
  }

  function yamlParts(ids = null) {
    const parts = [];
    const has = key => ids === null || ids.includes(key);
    const add = (id,text) => { if (has(id)) parts.push({id,text}); };
    parts.push({id:'version',text:'version: 1.1'});
    add('source','source: main.sales.order_lines');
    add('comment','comment: 주문 상품 기반 매출 분석');
    add('filter',"filter: status <> 'TEST'");
    function section(name, keys) {
      const first = keys.find(has);
      if (first) parts.push({id:first,text:`${name}:`,section:name});
    }
    section('joins',['customers','products']);
    add('customers',"  - name: customers\n    source: main.sales.customers\n    'on': source.customer_id = customers.customer_id");
    add('products',"  - name: products\n    source: main.sales.products\n    'on': source.product_id = products.product_id");
    add('categories',"    joins:\n      - name: categories\n        source: main.sales.categories\n        'on': products.category_id = categories.category_id");
    section('dimensions',Object.keys(dimensions));
    for (const [id,[,,expr]] of Object.entries(dimensions)) add(id,`  - name: ${id}\n    expr: ${expr}`);
    section('measures',Object.keys(measures));
    for (const [id,[,,expr]] of Object.entries(measures)) {
      const spec = id === 'cumulative_revenue' ? '\n    window:\n      - order: order_month\n        range: cumulative\n        semiadditive: last' : '';
      add(id,`  - name: ${id}\n    expr: ${expr}${spec}`);
    }
    return parts;
  }
  const text = parts => parts.map(p => p.text).join('\n');
  const ddl = `CREATE OR REPLACE VIEW ${view}\nWITH METRICS\nLANGUAGE YAML\nAS $$\n${text(yamlParts())}\n$$;`;
  return {examples,dimensions,measures,labels,groups,details,sqlParts,dependencies,metricTargets,yamlParts,text,ddl};
})();
if (typeof module !== 'undefined') module.exports = model;
