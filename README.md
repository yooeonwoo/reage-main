# REAGE

공개 홈페이지는 `reflance88/reage-web`의 이전본을 사용합니다. 일반 상품과 구매 진입은 로그인 전에 공개하고, 전문가몰과 상품 데이터는 사업자 심사를 통과한 회원에게만 공개합니다.

## 로컬 실행

```sh
pnpm install --frozen-lockfile
pnpm dev
```

`.env.example`을 `.env.local`로 복사해 새 `reage-main` Supabase 프로젝트 URL과 publishable key를 설정합니다. `NEXT_PUBLIC_SITE_URL`은 실제 접속 주소와 맞춥니다. 아이디 로그인에만 필요한 `SUPABASE_SECRET_KEY`는 서버 환경 변수로 설정합니다. 이메일 로그인과 가입에는 publishable key만 필요합니다.

정적 이전본만 보려면 `node scripts/preview.mjs`를 실행합니다.

## Supabase 연결

- 프로젝트는 `xezifsyeczxmuaewkdkz`입니다. `supabase/migrations/`의 회원·상품 스키마와 공개 상품 3종 마이그레이션이 이 프로젝트에 적용되어 있습니다. 새 환경에서는 마이그레이션을 버전 순서대로 적용합니다.
- Supabase Auth에서 이메일 가입 및 이메일 확인을 활성화합니다. 로컬 테스트 시 `http://localhost:3000/auth/callback`을 허용 목록에 넣고, 배포 환경은 해당 환경의 콜백 주소를 사용합니다. 기본 이메일 확인 템플릿은 가입한 브라우저에서 열어야 합니다.
- 실제 수신자에게 인증 메일을 발송하려면 프로젝트의 발신 설정을 확인합니다. 가입 화면 약관·개인정보 문구는 현재 개발본이며 공개 전에 운영 문구를 확정합니다.
- 관리자도 이 프로젝트에 계정이 필요합니다. 지정된 관리자 이메일을 가입·인증한 뒤 Supabase SQL Editor에서 권한을 부여합니다.

```sql
insert into reage_private.admins (user_id)
select id from auth.users
where lower(email) = lower('관리자 이메일') and email_confirmed_at is not null
on conflict (user_id) do nothing;
```

## 화면

- `/` 및 기존 브랜드·테라피·기기·아카데미 주소는 원본 정적 콘텐츠를 사용합니다. `/products` 및 상품 상세에는 관리자가 설정한 일반몰 상품이 표시됩니다.
- `/signup`에서 약관 동의, 회원 유형 선택, 아이디 중복 확인, 회원 정보 입력과 이메일 인증을 진행합니다. 사업자 회원은 인증 후 신청 화면으로 이동합니다. 일반 회원도 같은 계정으로 `/mypage/business`에서 서류를 제출할 수 있습니다.
- `/professional`과 하위 상품 상세는 승인된 회원 전용입니다. 미승인 회원은 신청·심사 현황으로 이동합니다.
- `/admin/users`는 신청 검토와 승인·반려를, `/admin/products`는 상품 등록·수정을 제공합니다. 상품별로 양쪽 몰의 노출, 정가·할인가와 수량 제한을 설정합니다.
- 이전한 3종은 공개 당시 가격을 유지합니다. 확인된 재고가 없어 초기값을 0으로 두었습니다. 전문가몰 가격과 상품 노출은 운영자가 별도로 설정합니다.
- 비회원 장바구니를 제공하며 주문·결제·주문 내역은 후속 작업입니다. 기존 프로젝트의 가입자나 주문은 이관하지 않았습니다.
