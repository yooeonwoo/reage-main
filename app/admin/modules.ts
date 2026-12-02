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
  {
    title: '쇼핑몰 관리',
    description: '상품, 주문 및 배송 등 쇼핑몰의 핵심 기능을 관리합니다.',
    items: [
      { id: 'orders', title: '주문 관리', description: '주문 조회, 상태 처리 및 송장 등록' },
      { id: 'shipping', title: '발송 관리', description: '출고 날짜별 배송 현황' },
      { id: 'products', title: '상품 관리', description: '전문가몰 상품 등록, 재고 및 노출 관리' },
      { id: 'coupons', title: '쿠폰 관리', description: '할인 코드와 유효 기간 설정' },
    ],
  },
  {
    title: '회원 관리',
    description: '고객 현황, 사용자 목록 및 사업자 인증 신청을 확인합니다.',
    items: [
      { id: 'customers', title: '고객 대시보드', description: '신규 회원, 전체 회원 및 사업자 승인 대기 현황' },
      { id: 'users', title: '사용자 관리', description: '회원 검색 및 사업자등록증 검토와 승인·반려' },
    ],
  },
  {
    title: '콘텐츠 및 전시 관리',
    description: '매거진, 배너, 팝업 등 사이트 콘텐츠를 관리합니다.',
    items: [
      ...(['notices', 'magazine', 'gallery', 'banners', 'popups', 'faqs'] as const).map(id => ({
        id, title: contentModules[id].label, description: '등록, 수정 및 공개 설정',
      })),
      { id: 'instructors', title: '인증강사 관리', description: '공식 강사진의 소개, 프로필 사진과 노출 순서 관리' },
    ],
  },
  {
    title: '매장 관리',
    description: '레아쥬 매장 위치와 정보를 관리합니다.',
    items: [{ id: 'stores', title: '매장 관리', description: '주소, 운영시간 및 링크 설정' }],
  },
] as const;
