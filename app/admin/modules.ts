export const contentModules = {
  notices: { label: '공지사항', summary: '요약', body: '공지 내용' },
  magazine: { label: '매거진', summary: '기사 요약', body: '본문' },
  gallery: { label: '갤러리', summary: '사진 설명', body: '본문' },
  banners: { label: '배너', summary: '이미지 대체 텍스트', body: '설명' },
  popups: { label: '팝업', summary: '요약', body: '팝업 내용' },
  faqs: { label: '자주 묻는 질문', summary: '분류', body: '답변' },
  stores: { label: '매장 관리', summary: '주소', body: '연락처와 운영시간' },
};

export type ContentModule = keyof typeof contentModules;

export function isContentModule(module: string): module is ContentModule {
  return Object.hasOwn(contentModules, module);
}

export const adminGroups = [
  { title: '쇼핑몰 관리', items: [
    { href: '/admin/orders', title: '주문 관리', description: '주문 조회, 상태 처리 및 송장 등록' },
    { href: '/admin/shipping', title: '배송 관리', description: '출고 날짜별 배송 현황' },
    { href: '/admin/products', title: '상품 관리', description: '전문가몰 상품 등록, 재고 및 노출 관리' },
    { href: '/admin/coupons', title: '쿠폰 관리', description: '할인 코드와 유효 기간 설정' },
  ] },
  { title: '회원 관리', items: [
    { href: '/admin/customers', title: '고객 현황', description: '회원 검색 및 가입 정보 조회' },
    { href: '/admin/users', title: '회원·사업자 심사', description: '사업자등록증 검토와 승인·반려' },
  ] },
  { title: '콘텐츠 관리', items: (['notices','magazine','gallery','banners','popups','faqs'] as const).map(kind => ({
    href: `/admin/${kind}`, title: contentModules[kind].label, description: '등록, 수정 및 공개 설정',
  })) },
  { title: '매장 관리', items: [{ href: '/admin/stores', title: '매장 관리', description: '주소, 운영시간 및 링크 설정' }] },
];
