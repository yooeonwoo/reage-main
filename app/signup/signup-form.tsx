'use client';

import Script from 'next/script';
import { useActionState, useRef, useState } from 'react';
import { checkLoginId, register } from '@/app/auth-actions';
import { Feedback } from '@/app/ui';
import type { FormState } from '@/lib/forms';

type PostcodeWindow = Window & { daum?: { Postcode?: new (options: {
  oncomplete: (address: { zonecode: string; roadAddress: string; jibunAddress: string }) => void;
  width: string;
  height: string;
}) => { embed: (container: HTMLElement) => void } } };

export function SignupForm({ returnTo }: { returnTo: string }) {
  const [step, setStep] = useState(1);
  const [terms, setTerms] = useState(false);
  const [privacy, setPrivacy] = useState(false);
  const [sms, setSms] = useState(false);
  const [email, setEmail] = useState(false);
  const [loginId, setLoginId] = useState('');
  const [details, setDetails] = useState({ email: '', name: '', phone: '', postalCode: '', address: '', addressDetail: '' });
  const [lookupOpen, setLookupOpen] = useState(false);
  const [lookupError, setLookupError] = useState(false);
  const lookupContainer = useRef<HTMLDivElement>(null);
  const [type, setType] = useState<'general' | 'business'>('general');
  const [check, setCheck] = useState<FormState>({});
  const [checking, setChecking] = useState(false);
  const [state, action, pending] = useActionState(register, {});

  function detail(name: keyof typeof details) {
    return {
      name, value: details[name],
      onChange: (event: React.ChangeEvent<HTMLInputElement>) => setDetails((current) => ({ ...current, [name]: event.target.value })),
    };
  }

  function mountPostcode() {
    const Postcode = (window as PostcodeWindow).daum?.Postcode;
    const container = lookupContainer.current;
    if (!container || container.childElementCount) return;
    if (!Postcode) {
      setLookupError(true);
      return;
    }
    new Postcode({
      width: '100%', height: '100%',
      oncomplete: ({ zonecode, roadAddress, jibunAddress }) => {
        setDetails((current) => ({ ...current, postalCode: zonecode, address: roadAddress || jibunAddress }));
        setLookupOpen(false);
      },
    }).embed(container);
  }

  async function verifyId() {
    setChecking(true);
    try {
      setCheck(await checkLoginId(loginId));
    } catch {
      setCheck({ error: '아이디 확인을 완료하지 못했습니다.' });
    } finally {
      setChecking(false);
    }
  }

  if (state.success) return <section className="panel stack"><Feedback success={state.success} /><a href="/login">로그인으로 이동</a></section>;

  return <form className="panel stack" action={action}>
    <input type="hidden" name="returnTo" value={returnTo} />
    <section className="stack" hidden={step !== 1} style={step !== 1 ? { display: 'none' } : undefined}>
      <h2>1. 약관 동의</h2>
      <label className="check"><input type="checkbox" checked={terms && privacy && sms && email}
        onChange={(event) => { const value = event.target.checked; setTerms(value); setPrivacy(value); setSms(value); setEmail(value); }} />전체 동의</label>
      <label className="check"><input type="checkbox" name="terms" value="yes" checked={terms} onChange={(e) => setTerms(e.target.checked)} />이용약관 동의 (필수)</label>
      <details><summary>이용약관 보기</summary><p>가입하면 레아쥬 스토어에서 회원 기능을 이용할 수 있습니다. 전문가몰 상품 열람과 이용에는 사업자 서류 심사 및 관리자 승인이 필요합니다. 정확한 정보를 제공하고 계정 정보는 본인이 관리해 주세요.</p></details>
      <label className="check"><input type="checkbox" name="privacy" value="yes" checked={privacy} onChange={(e) => setPrivacy(e.target.checked)} />개인정보 수집·이용 동의 (필수)</label>
      <details><summary>수집 항목과 이용 목적</summary><p>아이디, 이메일, 이름, 연락처, 주소는 본인 확인과 회원 관리 및 주문 처리에 사용합니다. 사업자 정보와 증빙은 전문가몰 신청 시 별도로 받아 승인 심사에 사용합니다.</p></details>
      <label className="check"><input type="checkbox" name="marketingEmail" value="yes" checked={email} onChange={(e) => setEmail(e.target.checked)} />혜택·소식 이메일 수신 (선택)</label>
      <label className="check"><input type="checkbox" name="marketingSms" value="yes" checked={sms} onChange={(e) => setSms(e.target.checked)} />혜택·소식 문자 수신 (선택)</label>
      <div><button type="button" onClick={() => setStep(2)} disabled={!terms || !privacy}>다음</button></div>
    </section>
    <section className="stack" hidden={step !== 2} style={step !== 2 ? { display: 'none' } : undefined}>
      <h2>2. 회원 정보 입력</h2>
      <fieldset><legend>회원 유형</legend><div className="links">
        <label className="check"><input type="radio" name="memberType" value="general" checked={type === 'general'} onChange={() => setType('general')} />일반 회원</label>
        <label className="check"><input type="radio" name="memberType" value="business" checked={type === 'business'} onChange={() => setType('business')} />사업자 회원</label>
      </div></fieldset>
      {type === 'business' && <p className="muted">이메일 인증 후 사업장 정보와 사업자등록증을 제출해 주세요.</p>}
      <div className="grid">
        <label>아이디<input name="loginId" autoComplete="username" value={loginId} maxLength={20} pattern="[a-z][a-z0-9_]{3,19}"
          onChange={(e) => { setLoginId(e.target.value.toLowerCase()); setCheck({}); }} readOnly={checking} required={step === 2} /></label>
        <div><button className="secondary" type="button" disabled={checking || !loginId} onClick={verifyId}>{checking ? '확인 중' : '아이디 중복 확인'}</button></div>
      </div>
      <Feedback {...check} />
      <label>이메일<input {...detail('email')} type="email" autoComplete="email" maxLength={254} required={step === 2} /></label>
      <div className="grid">
        <label>비밀번호<input name="password" type="password" autoComplete="new-password" minLength={8} maxLength={72} required={step === 2} /></label>
        <label>비밀번호 확인<input name="passwordConfirm" type="password" autoComplete="new-password" minLength={8} maxLength={72} required={step === 2} /></label>
        <label>이름<input {...detail('name')} autoComplete="name" maxLength={80} required={step === 2} /></label>
        <label>휴대전화<input {...detail('phone')} type="tel" autoComplete="tel" maxLength={15} required={step === 2} /></label>
      </div>
      <div className="grid">
        <label>우편번호<input {...detail('postalCode')} autoComplete="postal-code" inputMode="numeric" pattern="[0-9]{5}" maxLength={5} required={step === 2} /></label>
        <div><button className="secondary" type="button" aria-expanded={lookupOpen} onClick={() => { setLookupError(false); setLookupOpen(!lookupOpen); }}>{lookupOpen ? '주소 검색 닫기' : '주소 검색'}</button></div>
      </div>
      {lookupOpen && <section aria-label="우편번호 검색">
        <Script src="https://t1.daumcdn.net/mapjsapi/bundle/postcode/prod/postcode.v2.js" strategy="afterInteractive"
          onReady={mountPostcode} onError={() => setLookupError(true)} />
        {lookupError && <p className="message" role="status">주소 검색을 불러올 수 없습니다. 우편번호와 주소를 직접 입력해 주세요.</p>}
        {!lookupError && <div ref={lookupContainer} style={{ height: 390 }} />}
      </section>}
      <label>주소<input {...detail('address')} autoComplete="address-line1" maxLength={200} required={step === 2} /></label>
      <label>상세 주소<input {...detail('addressDetail')} autoComplete="address-line2" maxLength={120} /></label>
      <Feedback {...state} />
      <div className="links"><button className="secondary" type="button" onClick={() => setStep(1)}>이전</button><button disabled={pending}>{pending ? '가입 요청 중' : '인증 메일 받기'}</button></div>
    </section>
  </form>;
}
