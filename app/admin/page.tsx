export default function AdminPage() {
  return <>
    <h1>관리자 홈</h1>
    <div className="grid">
      <section className="panel"><h2>회원·사업자 인증</h2><p>회원이 제출한 서류를 확인하고 전문가몰 입장을 승인하거나 반려합니다.</p><a href="/admin/users">사업자 심사</a></section>
      <section className="panel"><h2>상품 관리</h2><p>상품을 등록하고 일반몰과 전문가몰의 판매 가격과 노출 여부를 관리합니다.</p><a href="/admin/products">상품 관리</a></section>
    </div>
  </>;
}
