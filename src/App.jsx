import { useEffect, useMemo, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { ShieldCheck, RefreshCw, KeyRound, CheckCircle2, XCircle, Lock } from 'lucide-react';
import { buildOtpAuthUri, generateBase32Secret, generateTotp, getSecondsRemaining } from './utils/totp';

const PERIOD = 30;

export default function App() {
  const [issuer, setIssuer] = useState('KopoAuth');
  const [account, setAccount] = useState('student@kopo.ac.kr');
  const [secret, setSecret] = useState(() => generateBase32Secret(20));
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [currentCode, setCurrentCode] = useState('------');
  const [inputCode, setInputCode] = useState('');
  const [verifyResult, setVerifyResult] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 500);
    return () => window.clearInterval(timer);
  }, []);

  const remainingSeconds = useMemo(() => getSecondsRemaining(PERIOD, nowMs), [nowMs]);

  const otpAuthUri = useMemo(
    () => buildOtpAuthUri({ issuer, account, secret, period: PERIOD, digits: 6 }),
    [issuer, account, secret]
  );

  useEffect(() => {
    let active = true;
    generateTotp(secret, { period: PERIOD, digits: 6, timestampMs: nowMs })
      .then((code) => {
        if (active) {
          setCurrentCode(code);
          setErrorMsg('');
        }
      })
      .catch((err) => {
        if (active) {
          setCurrentCode('------');
          setErrorMsg(err.message || '시크릿 키를 확인하세요.');
        }
      });
    return () => {
      active = false;
    };
  }, [secret, nowMs]);

  const handleRegenerateSecret = () => {
    setSecret(generateBase32Secret(20));
    setInputCode('');
    setVerifyResult(null);
  };

  const handleVerify = (e) => {
    e.preventDefault();
    const cleanedInput = inputCode.trim();
    if (!/^\d{6}$/.test(cleanedInput)) {
      setVerifyResult({ ok: false, message: '6자리 숫자를 입력해 주세요.' });
      return;
    }

    if (cleanedInput === currentCode) {
      setVerifyResult({ ok: true, message: '인증 성공: 6자리 OTP 코드가 일치합니다.' });
    } else {
      setVerifyResult({ ok: false, message: '인증 실패: 코드가 일치하지 않습니다.' });
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-6">
      <div className="max-w-4xl mx-auto space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <ShieldCheck className="w-8 h-8 text-emerald-400" />
            <div>
              <h1 className="text-xl font-bold">Mobile TOTP 2FA Studio</h1>
              <p className="text-xs text-slate-400">
                Web Crypto API (crypto.subtle) · Zero-Transmission · RFC 6238
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 text-xs bg-slate-900 border border-slate-800 px-3 py-1.5 rounded-full text-emerald-300">
            <Lock className="w-3.5 h-3.5" />
            <span>브라우저 로컬 연산 전용</span>
          </div>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <section className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-sky-400" />
                계정 및 비밀 키 설정
              </h2>
              <button
                type="button"
                onClick={handleRegenerateSecret}
                className="inline-flex items-center gap-1.5 text-xs bg-sky-600 hover:bg-sky-500 text-white px-3 py-1.5 rounded-lg cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                새 비밀 키 생성
              </button>
            </div>

            <div className="space-y-3 text-sm">
              <div>
                <label className="block text-slate-400 mb-1">발급자 (Issuer)</label>
                <input
                  type="text"
                  value={issuer}
                  onChange={(e) => setIssuer(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-slate-100"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">계정 (Account)</label>
                <input
                  type="text"
                  value={account}
                  onChange={(e) => setAccount(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-slate-100"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Base32 비밀 키</label>
                <input
                  type="text"
                  value={secret}
                  onChange={(e) => setSecret(e.target.value.toUpperCase())}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 font-mono text-xs text-amber-300 tracking-wider"
                />
              </div>
            </div>

            <div className="pt-2 flex flex-col items-center justify-center bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-2">
              <div className="bg-white p-3 rounded-lg">
                <QRCodeSVG value={otpAuthUri} size={156} />
              </div>
              <p className="text-[11px] text-slate-400 break-all text-center font-mono">
                {otpAuthUri}
              </p>
            </div>
          </section>

          <section className="bg-slate-900 border border-slate-800 rounded-xl p-5 flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-semibold">실시간 6자리 OTP &amp; 검증</h2>
                <span className="text-sm font-mono bg-slate-950 border border-slate-700 px-3 py-1 rounded-full text-emerald-400">
                  {remainingSeconds}초 남음
                </span>
              </div>

              <div className="w-full bg-slate-950 h-2 rounded-full overflow-hidden">
                <div
                  className="bg-emerald-400 h-full transition-all duration-300"
                  style={{ width: `${(remainingSeconds / PERIOD) * 100}%` }}
                />
              </div>

              <div className="bg-slate-950 border border-slate-800 rounded-xl p-5 text-center space-y-1">
                <p className="text-xs text-slate-400">예상 OTP 코드 (비교 확인용)</p>
                <p className="text-4xl font-mono font-bold tracking-[0.35em] text-emerald-400">
                  {currentCode}
                </p>
                {errorMsg && <p className="text-xs text-rose-400">{errorMsg}</p>}
              </div>

              <form onSubmit={handleVerify} className="space-y-3">
                <label className="block text-sm text-slate-300">
                  스마트폰 Authenticator 앱의 6자리 코드 입력
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={inputCode}
                    onChange={(e) => setInputCode(e.target.value)}
                    placeholder="000000"
                    className="flex-1 bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 font-mono text-lg tracking-widest text-slate-100"
                  />
                  <button
                    type="submit"
                    className="bg-emerald-600 hover:bg-emerald-500 text-white font-medium px-4 py-2 rounded-lg cursor-pointer"
                  >
                    검증하기
                  </button>
                </div>
              </form>

              {verifyResult && (
                <div
                  className={`flex items-center gap-2 p-3 rounded-lg text-sm border ${
                    verifyResult.ok
                      ? 'bg-emerald-950/60 border-emerald-700 text-emerald-300'
                      : 'bg-rose-950/60 border-rose-700 text-rose-300'
                  }`}
                >
                  {verifyResult.ok ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                  ) : (
                    <XCircle className="w-4 h-4 shrink-0" />
                  )}
                  <span>{verifyResult.message}</span>
                </div>
              )}
            </div>

            <p className="text-xs text-slate-400 border-t border-slate-800 pt-3">
              스마트폰 앱 번호가 다를 경우 PC와 스마트폰의 시스템 시각(자동 시간 설정) 동기화 여부를 먼저 확인하세요.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}