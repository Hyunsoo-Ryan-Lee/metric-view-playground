'use strict';

const dictionary = {
  'version': {
    title: '문법 버전',
    description: '메트릭 뷰 정의를 어떤 버전의 YAML 문법으로 읽을지 지정합니다.',
    usage: '이 예제는 표시 이름과 동의어 등을 함께 정의하기 위해 1.1을 사용합니다.',
    yaml: 'version: 1.1',
    sql: '조회 SQL에는 대응하는 절이 없습니다. 뷰를 정의할 때 해석할 문법을 지정합니다.',
    tip: '1.1은 이 예제의 선택입니다. 모든 환경에서 이 버전만 써야 하는 것은 아닙니다.'
  },
  'source': {
    title: '기준 데이터',
    description: '측정값을 계산할 원본 테이블, 뷰 또는 SQL 쿼리를 지정합니다.',
    usage: '주문에 담긴 상품별 금액을 더하려면 주문 상품 한 줄이 한 행인 order_lines에서 시작합니다.',
    yaml: 'source: main.sales.order_lines',
    sql: 'FROM main.sales.order_lines o',
    tip: '한 주문이 여러 행에 나타납니다. 주문 S1은 상품이 두 개라서 두 행이지만 주문은 한 건입니다.'
  },
  'comment': {
    title: '뷰 설명',
    description: '이 뷰가 다루는 데이터의 범위와 용도를 사용자에게 설명합니다.',
    usage: '카탈로그에서 뷰를 고를 때 테스트 주문 포함 여부와 금액 단위를 알 수 있도록 적습니다.',
    yaml: 'comment: 테스트 주문을 제외한 주문 상품 기준 매출 분석용 뷰입니다. 금액 단위는 원입니다.',
    sql: '조회 SQL에 대응하는 연산은 없습니다. 뷰와 함께 저장되는 설명입니다.',
    tip: '설명에 테스트 주문을 제외한다고 적어도 행은 남습니다. 실제 제외 조건은 filter에 넣습니다.'
  },
  'filter': {
    title: '공통 필터',
    description: '모든 측정값을 계산하기 전에 원본 행에 적용하는 공통 조건입니다.',
    usage: '테스트 주문 T1의 900,000원이 매출에 섞이지 않도록 전체 9행 중 정상 8행만 남깁니다.',
    yaml: "filter: status <> 'TEST'",
    sql: "WHERE o.status <> 'TEST'",
    tip: "서울만 보는 조건은 조회 SQL의 WHERE region = '서울'에 둡니다. 공통 필터에 넣으면 부산을 조회할 수 없습니다."
  },
  'joins': {
    title: '테이블 연결',
    description: '기준 데이터에 없는 속성을 다른 테이블이나 뷰에서 가져오는 연결 목록입니다.',
    usage: '주문 상품에는 고객 번호만 있으므로 지역별 매출을 구하려면 고객 테이블을 연결합니다.',
    yaml: `joins:
  - name: customers
    source: main.sales.customers
    on: source.customer_id = customers.customer_id`,
    sql: `JOIN main.sales.customers c
  ON o.customer_id = c.customer_id`,
    tip: '예제에서는 고객·상품·카테고리 키가 각각 유일하고 모든 참조가 일치합니다. 중복이나 누락이 있으면 원본 JOIN과 뷰의 집계 결과가 달라질 수 있습니다.'
  },
  'joins.name': {
    title: '조인 별칭',
    description: '연결한 데이터를 조건식이나 차원에서 참조할 때 쓰는 이름입니다.',
    usage: '원본 SQL의 c.region을 YAML에서는 customers.region으로 참조합니다.',
    yaml: `- name: customers
  source: main.sales.customers
  on: source.customer_id = customers.customer_id`,
    sql: 'JOIN main.sales.customers c ON o.customer_id = c.customer_id',
    tip: 'SQL의 별칭 c는 YAML로 넘어오지 않습니다. YAML에서 정한 별칭을 일관되게 사용하세요.'
  },
  'joins.source': {
    title: '연결 대상',
    description: '해당 조인에서 속성을 가져올 테이블 또는 뷰를 지정합니다.',
    usage: '상품 번호에 대응하는 상품명과 카테고리 번호가 필요할 때 products 테이블을 지정합니다.',
    yaml: `- name: products
  source: main.sales.products
  on: source.product_id = products.product_id`,
    sql: 'JOIN main.sales.products p ON o.product_id = p.product_id',
    tip: '최상위 source는 주문 상품입니다. 여기서 source에 상품 테이블을 적어도 집계의 출발점은 바뀌지 않습니다.'
  },
  'joins.on': {
    title: '연결 조건',
    description: '두 데이터의 어떤 행을 연결할지 SQL 조건식으로 지정합니다.',
    usage: '양쪽 키 이름이 다르거나 비교할 열을 명시하고 싶을 때 on을 씁니다.',
    yaml: 'on: source.customer_id = customers.customer_id',
    sql: 'ON o.customer_id = c.customer_id',
    tip: '이 조건에서 source는 주문 상품, customers는 고객입니다. 같은 조인에는 on과 using 중 하나만 씁니다.'
  },
  'joins.using': {
    title: '공통 키',
    description: '양쪽에 이름이 같은 열이 있을 때 그 열의 목록으로 일치 조건을 지정합니다.',
    usage: '주문 상품과 고객에 모두 customer_id가 있으면 등식 대신 키 이름만 적을 수 있습니다.',
    yaml: `- name: customers
  source: main.sales.customers
  using: [customer_id]`,
    sql: 'JOIN main.sales.customers c USING (customer_id)',
    tip: '양쪽 열 이름이 다르면 on을 사용합니다. using은 on에 덧붙이는 보조 조건이 아닙니다.'
  },
  'joins.joins': {
    title: '중첩 조인',
    description: '이미 연결한 테이블을 거쳐 다음 테이블의 속성을 가져옵니다.',
    usage: '주문 상품에서 상품을 찾고, 상품의 카테고리 번호로 카테고리명을 찾습니다.',
    yaml: `joins:
  - name: products
    source: main.sales.products
    on: source.product_id = products.product_id
    joins:
      - name: categories
        source: main.sales.categories
        on: products.category_id = categories.category_id
dimensions:
  - name: category_name
    expr: products.categories.category_name`,
    sql: `JOIN main.sales.products p ON o.product_id = p.product_id
JOIN main.sales.categories cat ON p.category_id = cat.category_id`,
    tip: '카테고리 번호는 주문 상품이 아니라 상품에 있습니다. 차원에서 참조할 때는 products.categories까지 전체 경로를 씁니다.'
  },

  'dimensions': {
    title: '차원',
    description: '매출을 무엇별로 나누거나 어떤 값으로 걸러 볼지 정하는 분석 기준입니다.',
    usage: '월과 지역을 함께 선택하면 월별·지역별로, 월만 선택하면 여러 지역을 합쳐 월별로 계산합니다.',
    yaml: `dimensions:
  - name: order_month
    expr: DATE_TRUNC('MONTH', order_date)
  - name: region
    expr: customers.region`,
    sql: `SELECT order_month, region, MEASURE(total_revenue)
FROM main.sales.revenue_metrics
GROUP BY order_month, region`,
    tip: '정의한 차원을 매번 전부 묶을 필요는 없습니다. 지역을 그룹에서 빼도 서울만 남기는 필터는 쓸 수 있습니다.'
  },
  'dimensions.name': {
    title: '차원 이름',
    description: '메트릭 뷰를 조회할 때 열 이름으로 사용하는 식별자입니다.',
    usage: '상품 번호를 product_id로 정의하면 상품별 집계나 매출 동률일 때의 정렬에 쓸 수 있습니다.',
    yaml: `- name: product_id
  expr: source.product_id`,
    sql: `SELECT product_id, MEASURE(total_revenue)
FROM main.sales.revenue_metrics
GROUP BY product_id`,
    tip: '조회에서는 원본 별칭 o를 붙이지 않습니다. 원본과 조인 대상에 같은 열이 있으면 정의의 expr에서 출처를 구분합니다.'
  },
  'dimensions.expr': {
    title: '차원 식',
    description: '원본의 각 행에서 그룹을 구분할 값을 만드는 SQL 식입니다.',
    usage: '주문일을 해당 월의 시작 시점으로 맞추면 1월의 서로 다른 주문일이 한 그룹에 들어갑니다.',
    yaml: `- name: order_month
  expr: DATE_TRUNC('MONTH', order_date)`,
    sql: "DATE_TRUNC('MONTH', o.order_date) AS order_month",
    tip: '월 번호만 뽑으면 서로 다른 해의 1월이 섞일 수 있습니다. 월의 시작 시점에는 연도도 남습니다.'
  },
  'dimensions.display_name': {
    title: '차원 표시명',
    description: '차원 이름 대신 사람이 읽기 좋은 이름을 화면에 표시합니다.',
    usage: '대시보드에서 product_name을 상품명으로 보여주고 싶을 때 지정합니다.',
    yaml: `- name: product_name
  expr: products.product_name
  display_name: 상품명`,
    sql: '조회 SQL의 계산에는 대응하지 않습니다. 화면에 보이는 이름과 달리 조회 열 이름은 product_name입니다.',
    tip: '표시명을 바꿔도 원본 상품명이나 차원의 name은 바뀌지 않습니다.'
  },
  'dimensions.comment': {
    title: '차원 설명',
    description: '차원 값의 출처와 의미를 설명합니다.',
    usage: '지역이 배송지인지 고객 정보에 등록된 지역인지 구분해 둡니다.',
    yaml: `- name: region
  expr: customers.region
  comment: 고객 테이블에 등록된 지역입니다.`,
    sql: '조회 SQL에 대응하는 절이 없습니다. 지역의 출처를 설명하는 문구입니다.',
    tip: '지역 값을 실제로 가져오는 곳은 comment가 아니라 expr에서 정합니다.'
  },
  'dimensions.synonyms': {
    title: '차원 동의어',
    description: '자연어 질문에서 같은 차원을 가리키는 다른 표현을 등록합니다.',
    usage: 'Genie에서 상품 분류별 매출을 물어볼 때 상품 분류를 category_name과 연결하도록 돕습니다.',
    yaml: `- name: category_name
  expr: products.categories.category_name
  synonyms: [상품 분류, 상품 카테고리]`,
    sql: '자연어 해석용 정보이므로 조회 SQL에 대응하는 절은 없습니다. SQL에서는 category_name을 씁니다.',
    tip: '동의어는 최대 10개입니다. 상품명처럼 다른 차원을 뜻하는 말은 넣지 않습니다.'
  },
  'dimensions.format': {
    title: '차원 표시 형식',
    description: '차원의 원래 값을 유지하면서 화면에 보일 모양을 지정합니다.',
    usage: '월 시작 시점에 붙은 시각을 숨기고 날짜만 보여주고 싶을 때 사용합니다.',
    yaml: `format:
  type: date
  date_format: year_month_day
  leading_zeros: true`,
    sql: '표시 설정이므로 SQL 식에 직접 대응하지 않습니다. 월별 그룹을 만드는 식은 DATE_TRUNC입니다.',
    tip: '날짜 표시만 바꿔서는 일별 데이터가 월별로 묶이지 않습니다.'
  },
  'dimensions.format.type': {
    title: '표시 유형',
    description: '차원 값을 날짜나 숫자 등 어떤 종류로 표시할지 정합니다.',
    usage: '주문 월을 날짜로 보여주려면 date를 선택하고 날짜 관련 옵션을 지정합니다.',
    yaml: `format:
  type: date
  date_format: year_month_day`,
    sql: '화면 표시 유형이므로 조회 SQL의 CAST처럼 데이터 타입을 변환하는 연산은 없습니다.',
    tip: '원본이 날짜 문자열이라면 표시 유형만 지정하지 말고 expr에서 날짜로 변환해야 하는지 확인하세요.'
  },
  'dimensions.format.date_format': {
    title: '날짜 형식',
    description: '날짜를 표시할 때 연도, 월, 일 중 어떤 부분을 보여줄지 지정합니다.',
    usage: '월별 집계의 기준일이 매월 1일인지 확인하려면 연·월·일을 함께 표시합니다.',
    yaml: `format:
  type: date
  date_format: year_month_day`,
    sql: 'SQL의 DATE_FORMAT 함수와 달리 문자열을 반환하지 않습니다. 날짜를 그리는 화면에서 적용합니다.',
    tip: '주문 월에 1월 1일이 표시되어도 1일 주문만 집계한 것은 아닙니다. 1월 전체를 대표하는 날짜입니다.'
  },
  'dimensions.format.leading_zeros': {
    title: '앞자리 채우기',
    description: '날짜에서 한 자리 월이나 일 앞에 0을 붙일지 정합니다.',
    usage: '1월과 2월을 01월과 02월처럼 자릿수를 맞춰 보여줄 때 사용합니다.',
    yaml: `format:
  type: date
  date_format: year_month_day
  leading_zeros: true`,
    sql: '조회 SQL에 대응하는 연산이 없습니다. 날짜 값을 문자열로 바꾸지 않고 표기만 조정합니다.',
    tip: 'false로 바꿔도 같은 달이 두 그룹으로 나뉘거나 날짜 정렬 순서가 바뀌지 않습니다.'
  },

  'measures': {
    title: '측정값',
    description: '선택한 차원과 필터에 따라 계산할 집계 지표를 정의합니다.',
    usage: '총매출과 고유 주문 수를 한 번 정의해 두면 객단가를 계산할 때도 두 값을 그대로 참조할 수 있습니다.',
    yaml: `measures:
  - name: total_revenue
    expr: SUM(line_amount)
  - name: order_count
    expr: COUNT(DISTINCT order_id)
  - name: avg_order_value
    expr: MEASURE(total_revenue) / MEASURE(order_count)`,
    sql: `SELECT MEASURE(total_revenue), MEASURE(order_count),
       MEASURE(avg_order_value)
FROM main.sales.revenue_metrics`,
    tip: '차원 없이 조회하면 전체로 다시 계산합니다. 두 달 객단가는 총매출 300,000원을 주문 6건으로 나눈 50,000원입니다.'
  },
  'measures.name': {
    title: '측정값 이름',
    description: '조회 SQL이나 다른 측정값의 식에서 MEASURE로 참조하는 이름입니다.',
    usage: '주문 수를 order_count로 정의해 두면 고유 주문을 세는 식을 조회마다 반복하지 않아도 됩니다.',
    yaml: `- name: order_count
  expr: COUNT(DISTINCT order_id)`,
    sql: 'SELECT MEASURE(order_count) FROM main.sales.revenue_metrics',
    tip: 'order_count는 원본의 일반 숫자 열이 아닙니다. SUM(order_count)로 다시 더하지 않습니다.'
  },
  'measures.expr': {
    title: '측정값 계산식',
    description: '그룹에 속한 여러 행을 집계하거나 이미 정의한 측정값을 조합하는 SQL 식입니다.',
    usage: '객단가는 현재 그룹의 총매출을 고유 주문 수로 나눕니다. 1월에는 190,000원 ÷ 4건 = 47,500원입니다.',
    yaml: `- name: avg_order_value
  expr: MEASURE(total_revenue) / MEASURE(order_count)`,
    sql: 'SUM(o.line_amount) / COUNT(DISTINCT o.order_id) AS avg_order_value',
    tip: '1월 상품 5행의 평균은 38,000원이고 지역별 객단가의 단순 평균은 65,000원입니다. 둘 다 전체 주문 기준 객단가와 다릅니다.'
  },
  'measures.display_name': {
    title: '측정값 표시명',
    description: '대시보드 등에서 측정값을 읽기 쉽게 보여주는 이름입니다.',
    usage: 'avg_order_value의 뜻을 바로 알 수 있도록 객단가라고 표시합니다.',
    yaml: `- name: avg_order_value
  expr: MEASURE(total_revenue) / MEASURE(order_count)
  display_name: 객단가`,
    sql: '표시명은 조회 SQL의 계산에 참여하지 않습니다. 조회 표현은 MEASURE(avg_order_value)로 유지됩니다.',
    tip: '표시명을 바꿔도 기존 계산식에서 참조하는 측정값 이름은 바꾸지 않습니다.'
  },
  'measures.comment': {
    title: '측정값 설명',
    description: '측정값을 어떤 기준으로 계산하며 단위가 무엇인지 설명합니다.',
    usage: '주문 수를 상품 행 수로 오해하지 않도록 중복을 제거하는 기준을 적습니다.',
    yaml: `- name: order_count
  expr: COUNT(DISTINCT order_id)
  comment: 상품이 여러 개여도 같은 주문 번호는 한 건으로 셉니다.`,
    sql: '설명 자체에 대응하는 SQL은 없습니다. 실제 중복 제거는 COUNT(DISTINCT o.order_id)가 수행합니다.',
    tip: '계산 기준이 바뀌면 식과 설명을 함께 갱신하세요. 설명만으로 집계 방식이 바뀌지는 않습니다.'
  },
  'measures.synonyms': {
    title: '측정값 동의어',
    description: '사용자가 자연어로 같은 측정값을 부르는 여러 표현을 등록합니다.',
    usage: 'Genie에서 주문당 평균 금액을 물었을 때 객단가와 같은 지표로 해석하도록 돕습니다.',
    yaml: `- name: avg_order_value
  expr: MEASURE(total_revenue) / MEASURE(order_count)
  synonyms: [객단가, 주문당 평균 금액]`,
    sql: '자연어 질문을 해석하는 정보이므로 조회 SQL에 대응하는 절은 없습니다.',
    tip: '동의어는 최대 10개입니다. 상품 한 줄당 평균 금액은 분모가 다르므로 객단가의 동의어가 아닙니다.'
  },
  'measures.format': {
    title: '측정값 표시 형식',
    description: '측정값을 화면에 표시할 때 사용할 단위와 소수 자릿수 등을 지정합니다.',
    usage: '총매출을 원화로 표시하고 소수점 아래 자리는 숨길 때 사용합니다.',
    yaml: `format:
  type: currency
  currency_code: KRW
  decimal_places:
    type: exact
    places: 0`,
    sql: '조회 SQL의 집계식에는 대응하지 않습니다. SUM(o.line_amount)의 결과를 어떻게 보여줄지만 정합니다.',
    tip: '표시된 수치가 반올림되어도 다른 측정값에서 참조하는 원래 값은 유지됩니다.'
  },
  'measures.format.type': {
    title: '표시 유형',
    description: '측정값을 일반 숫자, 통화 또는 백분율 등으로 표시할지 정합니다.',
    usage: '주문 수에는 number, 매출에는 currency, 비율을 백분율로 보여줄 때는 percentage를 씁니다.',
    yaml: `format:
  type: number
  decimal_places: { type: exact, places: 0 }`,
    sql: '표시 유형은 집계 SQL에 대응하지 않습니다. 주문 수를 세는 식은 COUNT(DISTINCT o.order_id)입니다.',
    tip: '객단가는 나눗셈으로 구하지만 결과 단위는 원입니다. 나눗셈이라고 모두 백분율로 표시하지 않습니다.'
  },
  'measures.format.currency_code': {
    title: '통화 코드',
    description: '통화 형식으로 금액을 표시할 때 사용할 통화 단위를 지정합니다.',
    usage: '예제의 line_amount는 원화 금액이므로 총매출과 객단가에 KRW를 사용합니다.',
    yaml: `format:
  type: currency
  currency_code: KRW`,
    sql: '통화 표기 설정이라 조회 SQL에 대응하는 환산식이 없습니다.',
    tip: 'KRW를 USD로 바꿔도 환율이 적용되지 않습니다. 통화를 환산하려면 별도의 계산이 필요합니다.'
  },
  'measures.format.decimal_places': {
    title: '소수 자릿수',
    description: '소수점 아래 몇 자리를 어떤 방식으로 보여줄지 묶어서 설정합니다.',
    usage: '원 단위로 보여줄 총매출과 소수 부분까지 비교할 객단가의 표시 정밀도를 따로 지정합니다.',
    yaml: `format:
  type: currency
  currency_code: KRW
  decimal_places:
    type: exact
    places: 2`,
    sql: '표시 설정이므로 SQL에서 값을 바꾸는 ROUND 함수와 직접 대응하지 않습니다.',
    tip: '이 설정은 표시할 자리만 정합니다. 원 단위 반올림 후 합산하는 업무 규칙이라면 계산식에 반영해야 합니다.'
  },
  'measures.format.decimal_places.type': {
    title: '자릿수 방식',
    description: '소수 자릿수를 적용하는 방식을 정하며 exact는 지정한 자릿수를 고정합니다.',
    usage: '금액이 정수여도 소수점 아래 두 자리를 항상 표시하고 싶을 때 exact를 씁니다.',
    yaml: `decimal_places:
  type: exact
  places: 2`,
    sql: '조회 SQL에는 대응하는 연산이 없습니다. 소수 부분을 표시하는 규칙입니다.',
    tip: '상위 format.type은 통화나 숫자 같은 값의 표시 유형이고, 여기의 type은 자릿수를 적용하는 방식입니다.'
  },
  'measures.format.decimal_places.places': {
    title: '소수 자리 수',
    description: '표시할 소수점 아래 자리의 개수를 숫자로 지정합니다.',
    usage: '객단가 47,500원을 소수 부분 없이 보여주려면 0, 47,500.00처럼 보여주려면 2를 씁니다.',
    yaml: `decimal_places:
  type: exact
  places: 0`,
    sql: '숫자의 표기만 바꾸므로 조회 SQL에 대응하는 절은 없습니다.',
    tip: '0은 소수점 아래를 표시하지 않는다는 뜻입니다. 금액을 0으로 만들거나 정수형으로 변환하지 않습니다.'
  },
  'measures.window': {
    title: '윈도우 집계',
    description: '한 시점의 측정값을 계산할 때 어느 시점의 데이터까지 함께 볼지 정합니다.',
    usage: '월별 매출을 시간순으로 더해 지역별 누적 매출을 계산합니다. 지역을 빼면 2월 전국 누적 매출은 300,000원입니다.',
    yaml: `- name: cumulative_revenue
  expr: SUM(line_amount)
  window:
    - order: order_month
      range: cumulative
      semiadditive: last`,
    sql: `SUM(SUM(o.line_amount)) OVER (
  PARTITION BY c.region
  ORDER BY DATE_TRUNC('MONTH', o.order_date)
  ROWS UNBOUNDED PRECEDING
) AS cumulative_revenue`,
    tip: 'PARTITION BY c.region을 YAML에 고정하지 않습니다. 조회에서 지역을 선택해야 서울과 부산의 누적액을 따로 계산합니다.'
  },
  'measures.window.order': {
    title: '시간 순서',
    description: '윈도우가 어떤 차원의 순서를 따라 계산할지 지정합니다.',
    usage: '1월 매출에 2월 매출을 더하는 순서를 정하려면 앞서 정의한 order_month를 사용합니다.',
    yaml: `window:
  - order: order_month
    range: cumulative
    semiadditive: last`,
    sql: "ORDER BY DATE_TRUNC('MONTH', o.order_date)",
    tip: '여기서 ORDER BY는 OVER 안의 계산 순서입니다. 조회 결과를 매출순으로 정렬하는 마지막 ORDER BY와 다릅니다.'
  },
  'measures.window.range': {
    title: '집계 범위',
    description: '기준 시점에서 어느 기간의 값을 포함할지 지정합니다.',
    usage: '이번 달은 current, 처음부터 이번 달까지는 cumulative, 앞선 3개월은 trailing 3 month, 이후 1개월은 leading 1 month, 전체 기간은 all을 씁니다.',
    yaml: `window:
  - order: order_month
    range: cumulative
    semiadditive: last`,
    sql: 'ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW',
    tip: '이 SQL은 월별로 먼저 집계한 뒤 누적하는 예입니다. 기간 단위의 범위는 데이터가 빠진 달이 있으면 단순히 앞선 몇 행을 세는 것과 다릅니다.'
  },
  'measures.window.semiadditive': {
    title: '대표 시점',
    description: '시간 차원을 조회에서 뺐을 때 첫 시점 값과 마지막 시점 값 중 무엇을 쓸지 정합니다.',
    usage: '누적 매출은 last로 마지막 달 값을 봅니다. 시작 시점의 값을 보고 싶다면 first를 사용합니다.',
    yaml: `window:
  - order: order_month
    range: cumulative
    semiadditive: last`,
    sql: `SELECT region, MAX_BY(cumulative_revenue, order_month)
FROM monthly_running_totals
GROUP BY region`,
    tip: 'SQL의 monthly_running_totals는 지역별 월 누적액을 먼저 구한 중간 결과입니다. 전국 기준으로는 1월 190,000원과 2월 300,000원을 더하지 않고 2월 값만 택합니다.'
  },
  'measures.window.offset': {
    title: '기준 기간 이동',
    description: '비교 대상을 찾기 위해 집계의 기준 시점을 다른 기간으로 옮기는 개념입니다.',
    usage: '올해 2월 매출 옆에 지난해 2월 매출을 놓고 비교할 때처럼 같은 길이의 기간을 옮겨 봅니다.',
    yaml: `window:
  - order: order_month
    range: current
    offset: -1 year
    semiadditive: last`,
    sql: '전년 동월에 해당하는 날짜를 찾는 조건: prior.order_month = ADD_MONTHS(curr.order_month, -12)',
    tip: '직전 12개월 합계와 전년 동월 매출은 다릅니다. 날짜 offset은 날짜 또는 타임스탬프 차원, DBR 18.1 이상, YAML 1.1 이상이 필요합니다. 대상 기간에 데이터가 없으면 NULL입니다.'
  },

  'materialization': {
    title: '구체화',
    description: '자주 실행하는 조회에 쓸 데이터를 미리 계산해 저장하는 설정입니다.',
    usage: '월별·지역별 매출을 반복해서 조회하는 대시보드라면 해당 조합의 집계 결과를 미리 준비합니다.',
    yaml: `materialization:
  schedule: every 6 hours
  mode: relaxed
  materialized_views:
    - name: revenue_by_month_region
      type: aggregated
      dimensions: [order_month, region]
      measures: [total_revenue]`,
    sql: '조회 SQL에 추가할 절은 없습니다. 사용자는 계속 main.sales.revenue_metrics를 조회합니다.',
    tip: '구체화는 계산을 언제 해 둘지 정하는 설정입니다. 매출 계산식 자체는 measures에 남습니다.'
  },
  'materialization.schedule': {
    title: '갱신 주기',
    description: '미리 계산해 둔 데이터를 얼마나 자주 갱신할지 정합니다.',
    usage: '대시보드에 몇 시간 간격의 갱신이 충분하다면 예를 들어 6시간마다 갱신하도록 설정합니다.',
    yaml: 'schedule: every 6 hours',
    sql: '조회 시점의 WHERE 조건이 아니라 저장된 결과의 갱신 일정이므로 대응하는 조회 SQL은 없습니다.',
    tip: '6시간마다 갱신한다는 뜻이지 최근 6시간의 매출만 집계한다는 뜻은 아닙니다.'
  },
  'materialization.mode': {
    title: '재작성 모드',
    description: '엔진이 원본 대신 구체화한 결과를 사용하도록 조회를 바꿀 때 적용할 검사 방식을 정합니다.',
    usage: '이 예제에서는 relaxed를 사용합니다. 갱신 사이에 원본 변경분이 바로 반영돼야 하는지 먼저 확인하세요.',
    yaml: 'mode: relaxed',
    sql: '엔진이 조회를 처리하는 방법에 관한 설정이므로 사용자가 SELECT에 작성할 절은 없습니다.',
    tip: 'relaxed를 지정해도 모든 조회가 미리 계산한 결과를 사용한다는 보장은 없습니다.'
  },
  'materialization.materialized_views': {
    title: '구체화 목록',
    description: '어떤 단위로 데이터를 미리 준비할지 하나 이상의 항목으로 나열합니다.',
    usage: '월별·지역별 매출은 미리 집계하고, 다른 기준으로 분석할 때 쓸 행 수준 데이터는 별도로 준비할 수 있습니다.',
    yaml: `materialized_views:
  - name: revenue_by_month_region
    type: aggregated
    dimensions: [order_month, region]
    measures: [total_revenue]
  - name: sales_lines
    type: unaggregated`,
    sql: '조회 SQL의 결과 목록이 아닙니다. 엔진이 조회에 활용할 수 있는 저장 결과를 선언합니다.',
    tip: '월·지역별 합계만으로는 상품별 순위를 복원할 수 없습니다. 실제 질문에 필요한 열과 집계 단위를 먼저 확인하세요.'
  },
  'materialization.materialized_views.name': {
    title: '구체화 이름',
    description: '미리 준비하는 결과를 목록에서 서로 구별하는 이름입니다.',
    usage: '월·지역별 매출처럼 무엇을 어떤 단위로 저장하는지 드러나는 이름을 붙입니다.',
    yaml: `- name: revenue_by_month_region
  type: aggregated
  dimensions: [order_month, region]
  measures: [total_revenue]`,
    sql: '조회 SQL에는 이 이름을 넣지 않습니다. FROM의 대상은 기존 메트릭 뷰입니다.',
    tip: '구체화 이름과 MEASURE로 호출하는 측정값 이름은 다릅니다. 총매출의 측정값 이름은 total_revenue입니다.'
  },
  'materialization.materialized_views.type': {
    title: '저장 방식',
    description: 'aggregated는 지정한 차원별 집계 결과를, unaggregated는 집계 전 행 수준 데이터를 준비합니다.',
    usage: '반복되는 월별 합계에는 aggregated를, 다양한 기준으로 다시 묶어 볼 주문 상품에는 unaggregated를 검토합니다.',
    yaml: `- name: sales_lines
  type: unaggregated`,
    sql: '어떤 단위로 저장할지에 관한 설정입니다. 소비자가 조회 SQL에서 저장 방식을 직접 선택하지 않습니다.',
    tip: '행 수준으로 준비해도 모든 조인 열이 저장된다고 가정하지 마세요. 필요한 열이 없으면 엔진이 원본을 읽을 수 있습니다.'
  },
  'materialization.materialized_views.dimensions': {
    title: '집계 차원',
    description: '미리 집계할 때 한 행을 구분하는 차원 조합입니다.',
    usage: '월별·지역별로 한 행씩 저장하려면 order_month와 region을 함께 지정합니다.',
    yaml: `type: aggregated
dimensions: [order_month, region]
measures: [total_revenue]`,
    sql: 'GROUP BY order_month, region',
    tip: '이 GROUP BY는 미리 계산하는 단위를 설명합니다. 이후 모든 조회에서 월과 지역을 반드시 선택해야 한다는 뜻은 아닙니다.'
  },
  'materialization.materialized_views.measures': {
    title: '집계 측정값',
    description: '지정한 차원 조합별로 미리 계산할 측정값 이름의 목록입니다.',
    usage: '월별·지역별 총매출을 자주 비교한다면 기존 측정값 total_revenue를 목록에 넣습니다.',
    yaml: `type: aggregated
dimensions: [order_month, region]
measures: [total_revenue]`,
    sql: `SELECT order_month, region, MEASURE(total_revenue)
FROM main.sales.revenue_metrics
GROUP BY order_month, region`,
    tip: '목록에 없는 측정값도 뷰에서 조회할 수 있습니다. 다만 총매출만 미리 계산해 두면 고유 주문 수가 필요한 객단가를 그 결과만으로 구할 수 없습니다.'
  }
};
