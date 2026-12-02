# REAGE

공개 홈페이지는 `reflance88/reage-web`의 이전본을 사용합니다. 제품 소개는 공개하며, 판매 상품과 구매 기능은 사업자 심사를 통과한 전문가몰 회원에게 제공할 예정입니다.

## 로컬 실행

```sh
pnpm install --frozen-lockfile
pnpm dev
```

`.env.example`을 `.env.local`로 복사해 새 `reage-main` Supabase 프로젝트 URL과 publishable key를 설정합니다. `NEXT_PUBLIC_SITE_URL`은 실제 접속 주소와 맞춥니다. 일반 회원의 아이디 로그인에 사용하는 `SUPABASE_SECRET_KEY`는 서버 환경 변수로 설정합니다. 지정 관리자만 아이디로 로그인하도록 구성하려면 DB에 등록된 아이디와 이메일을 서버의 `REAGE_ADMIN_LOGIN_ID`, `REAGE_ADMIN_LOGIN_EMAIL`에 설정합니다. 이메일 로그인과 가입에는 publishable key만 필요합니다.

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

- `/`과 기존 브랜드·테라피·기기·아카데미 주소는 원본 정적 콘텐츠를 사용합니다. 상단 제품소개 메뉴에서 제품 미리보기와 기존 제품 소개 페이지를 열 수 있습니다.
- `/signup`에서 약관 동의, 회원 유형 선택, 아이디 중복 확인, 회원 정보 입력과 이메일 인증을 진행합니다. 사업자 회원은 인증 후 신청 화면으로 이동합니다. 일반 회원도 같은 계정으로 `/mypage/business`에서 서류를 제출할 수 있습니다.
- `/professional`과 하위 상품 상세는 승인된 회원 전용입니다. 미승인 회원은 신청·심사 현황으로 이동합니다.
- `/admin`은 메뉴 검색이 있는 관리 대시보드입니다. 회원·사업자 심사, 전문가몰 상품, 고객 검색, 주문 상태 및 송장 처리, 일별 배송 조회, 쿠폰 코드, 콘텐츠와 매장 정보를 관리합니다. 콘텐츠 메뉴의 공개 항목은 `/updates/<유형>`에서 볼 수 있습니다.
- 이전한 3종은 확인된 재고가 없어 초기값을 0으로 두었습니다. 전문가몰 가격과 상품 노출은 운영자가 별도로 설정합니다.
- 전문가몰에서 주문과 카드 결제를 진행하고, `/orders`에서 본인의 주문과 환불 결과를 조회합니다. 관리자 주문 상세에서 토스페이먼츠 카드 결제의 부분·전액 환불을 처리합니다. 기존 가입자와 주문은 이관 보류 상태입니다.

## 카드 결제

**후속 작업으로 보류** — 토스페이먼츠 API 키 설정과 실제 테스트 결제·부분/전액 환불 검증이 남아 있습니다. 프로젝트에서 남은 작업을 확인할 때 이 항목을 포함합니다.

- 토스페이먼츠 개발자센터에서 같은 상점의 **API 개별 연동 키**를 사용합니다. `NEXT_PUBLIC_TOSS_CLIENT_KEY`, 서버 전용 `TOSS_SECRET_KEY`, `REAGE_PAYMENT_MODE=test`부터 설정합니다. 카드 운영 결제에는 일반결제 계약, 운영 키, HTTPS 사이트 주소, `REAGE_PAYMENT_MODE=live`가 필요합니다.
- 서버 전용 `SUPABASE_SECRET_KEY`를 같은 `reage-main` 프로젝트의 키로 설정합니다. 결제 승인·환불 RPC는 서버만 실행할 수 있습니다.
- `NEXT_PUBLIC_SITE_URL`을 구매자가 사용하는 주소와 맞춥니다. 토스 결제창은 `/payment/success`와 `/payment/fail`로 돌아옵니다. 결과가 불명확한 결제는 주문 상세에서 재확인합니다.
- 실제 테스트에는 사업자 승인을 받은 회원과 노출·가격·재고가 설정된 전문가몰 상품이 필요합니다. 결제 화면에는 체크아웃 금액과 쿠폰 할인, 배송비가 표시됩니다. 배송비 기준은 `reage_private.checkout_settings.shipping_fee`이며 기본값은 0원입니다.
- 토스페이먼츠 콘솔에서 별도로 환불한 거래는 관리자 화면에서 잔액 확인 대상으로 보입니다. 주문별 신규 환불을 보류하고 토스페이먼츠와 주문 DB의 거래 상태를 대조합니다.
