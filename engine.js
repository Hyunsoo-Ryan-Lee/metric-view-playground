const engine = (() => {
  const customers = { 1: '서울', 2: '부산' };
  const categories = { 1: '가죽잡화', 2: '모자' };
  const products = {
    1: { product_name: '가방', category_id: 1 },
    2: { product_name: '지갑', category_id: 1 },
    3: { product_name: '모자', category_id: 2 },
    4: { product_name: '벨트', category_id: 1 },
  };

  function line(order_id, order_date, customer_id, product_id, line_amount, status = 'NORMAL') {
    const { product_name, category_id } = products[product_id];
    return {
      order_id, order_date, order_month: order_date.slice(0, 7),
      customer_id, region: customers[customer_id],
      product_id, product_name, category_id, category_name: categories[category_id],
      line_amount, status,
    };
  }

  const rows = [
    line('S1', '2026-01-05', 1, 1, 60000),
    line('S1', '2026-01-05', 1, 2, 40000),
    line('B1', '2026-01-08', 2, 3, 20000),
    line('B2', '2026-01-12', 2, 4, 30000),
    line('B3', '2026-01-19', 2, 2, 40000),
    line('T1', '2026-01-23', 1, 1, 900000, 'TEST'),
    line('S2', '2026-02-04', 1, 4, 30000),
    line('S2', '2026-02-04', 1, 3, 20000),
    line('B4', '2026-02-10', 2, 3, 60000),
  ];

  function selection({ dims, measures, top }) {
    if (!top) return { dims, measures };
    return {
      dims: [...new Set([...dims, 'product_id', 'product_name'])],
      measures: [...new Set([...measures, 'total_revenue'])],
    };
  }

  function ascending(dims) {
    return (a, b) => {
      for (const key of dims) {
        if (a[key] !== b[key]) return a[key] < b[key] ? -1 : 1;
      }
      return 0;
    };
  }

  function topThree(result) {
    return result.sort((a, b) =>
      b.total_revenue - a.total_revenue || a.product_id - b.product_id
    ).slice(0, 3);
  }

  // 원본 경로: 주문 행을 직접 집계한 뒤 월별 매출을 파티션별로 누적한다.
  function raw(q) {
    if (!q.measures.length) return [];
    const { dims, measures } = selection(q);
    const groups = new Map();
    for (const row of rows) {
      if (row.status === 'TEST' || (q.region && q.region !== row.region)) continue;
      const key = JSON.stringify(dims.map(dim => row[dim]));
      if (!groups.has(key)) {
        const values = Object.fromEntries(dims.map(dim => [dim, row[dim]]));
        groups.set(key, { values, revenue: 0, orders: new Set() });
      }
      const group = groups.get(key);
      group.revenue += row.line_amount;
      group.orders.add(row.order_id);
    }

    const partition = dims.filter(dim => dim !== 'order_month');
    const running = new Map();
    const compare = ascending(dims);
    // 월의 열 위치와 무관하게 같은 파티션 안에서는 월 오름차순이다.
    const sorted = [...groups.values()].sort((a, b) => compare(a.values, b.values));
    const result = sorted.map(({ values, revenue, orders }) => {
      const key = JSON.stringify(partition.map(dim => values[dim]));
      const cumulative = (running.get(key) || 0) + revenue;
      running.set(key, cumulative);
      const totals = {
        total_revenue: revenue,
        order_count: orders.size,
        avg_order_value: revenue / orders.size,
        cumulative_revenue: cumulative,
      };
      for (const measure of measures) values[measure] = totals[measure];
      return values;
    });
    return q.top ? topThree(result) : result;
  }

  // 메트릭 경로: 현재 그룹과 누적 범위에 각각 같은 측정값 정의를 적용한다.
  const definitions = {
    total_revenue: group => group.reduce((sum, row) => sum + row.line_amount, 0),
    order_count: group => new Set(group.map(row => row.order_id)).size,
    avg_order_value: group => definitions.total_revenue(group) / definitions.order_count(group),
    cumulative_revenue: (group, frame) => definitions.total_revenue(frame),
  };

  function metric(q) {
    if (!q.measures.length) return [];
    const { dims, measures } = selection(q);
    const source = rows.filter(row =>
      row.status !== 'TEST' && (!q.region || row.region === q.region)
    );
    const result = [];
    for (const row of source) {
      if (result.some(item => dims.every(dim => item[dim] === row[dim]))) continue;
      const item = Object.fromEntries(dims.map(dim => [dim, row[dim]]));
      const group = source.filter(other => dims.every(dim => other[dim] === item[dim]));
      // 월이 없으면 마지막 시점까지의 전체 그룹이 누적 범위다.
      const frame = source.filter(other => dims.every(dim =>
        dim === 'order_month' ? other[dim] <= item[dim] : other[dim] === item[dim]
      ));
      for (const measure of measures) item[measure] = definitions[measure](group, frame);
      result.push(item);
    }
    result.sort(ascending(dims));
    return q.top ? topThree(result) : result;
  }

  function diff(a, b) {
    const changes = [];
    for (let index = 0; index < Math.max(a.length, b.length); index++) {
      const left = a[index] || {};
      const right = b[index] || {};
      const keys = new Set([...Object.keys(left), ...Object.keys(right)]);
      for (const key of keys) {
        if (!(key in left) || !(key in right) || left[key] !== right[key]) {
          changes.push({ index, key });
        }
      }
    }
    return changes;
  }

  return { rows, raw, metric, diff };
})();

if (typeof module !== 'undefined') module.exports = engine;
