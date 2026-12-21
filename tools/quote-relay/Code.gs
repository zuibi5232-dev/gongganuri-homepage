/**
 * 공간누리 셀프견적 자동 수신 (구글 Apps Script)
 *
 * 홈페이지에서 고객이 "공간누리에 바로 보내기"를 누르면
 *  1) 이 시트에 한 줄 기록
 *  2) 사장님 카카오톡 "나와의 채팅"으로 견적 요약 전송 (카카오 나에게 보내기, 무료)
 *  3) 사장님 지메일로 견적서 이미지 첨부 메일 (카톡이 실패해도 놓치지 않게)
 *
 * 비밀 값은 아래 설정에만 넣고, 홈페이지 코드에는 절대 넣지 않습니다.
 * 설치 방법은 같은 폴더의 설치안내.md 를 보세요.
 */

// ───── 설정 (사장님이 채우는 곳) ─────
const CONFIG = {
  KAKAO_REST_KEY: '',        // 카카오 [앱] > [플랫폼 키] > [REST API 키]
  KAKAO_CLIENT_SECRET: '',   // 같은 화면의 [클라이언트 시크릿] 코드
  SITE_URL: 'https://gn-design.kr', // 카톡 메시지의 "자세히 보기" 링크 (카카오 웹 도메인에 등록된 주소)
  NOTIFY: ['kakao', 'email'],       // 알림 수단. 나중에 문자로 바꿀 때 'solapi' 추가
  EMAIL_TO: '',              // 비워 두면 이 스크립트를 만든 구글 계정 메일로 보냄
  // 솔라피 문자(유료, 선택): NOTIFY 에 'solapi' 를 넣고 아래를 채우면 문자로도 옵니다.
  SOLAPI_KEY: '', SOLAPI_SECRET: '', SOLAPI_FROM: '', SOLAPI_TO: ''
};
// ─────────────────────────────────────

const P = PropertiesService.getScriptProperties();
const MAX_TEXT = 4000;

/* 홈페이지에서 오는 견적 */
function doPost(e) {
  try {
    const d = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (d.website) return out_({ ok: true });                       // 스팸 봇 함정 칸
    const phone = String(d.phone || '').replace(/[^0-9]/g, '');
    if (!/^0\d{8,10}$/.test(phone)) return out_({ ok: false, error: 'phone' });
    if (!d.agree) return out_({ ok: false, error: 'agree' });
    if (!rateOk_(phone)) return out_({ ok: false, error: 'busy' });

    const q = {
      at: Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd HH:mm'),
      name: cut_(d.name, 30), phone: fmtPhone_(phone), memo: cut_(d.memo, 300),
      total: cut_(d.total, 30), pkg: cut_(d.pkg, 60), text: cut_(d.text, MAX_TEXT),
      page: cut_(d.page, 200), img: typeof d.img === 'string' && d.img.length < 6e6 ? d.img : ''
    };
    log_(q);
    const res = {};
    CONFIG.NOTIFY.forEach(ch => {
      try { NOTIFIERS[ch](q); res[ch] = 'ok'; }
      catch (err) { res[ch] = String(err).slice(0, 200); console.error(ch, err); }
    });
    // 카톡이 실패했으면 메일에 이유를 남김
    if (res.kakao && res.kakao !== 'ok' && CONFIG.NOTIFY.indexOf('email') < 0) safeMail_('[공간누리] 카톡 알림 실패', res.kakao);
    return out_({ ok: true });
  } catch (err) {
    console.error(err);
    return out_({ ok: false, error: 'server' });
  }
}

/* 알림 수단: 새 수단은 여기에 함수 하나만 추가 */
const NOTIFIERS = {
  kakao: q => {
    const head = ['[셀프견적 접수] ' + q.at, '성함: ' + (q.name || '-'), '연락처: ' + q.phone,
      q.pkg ? '패키지: ' + q.pkg : '', '합계: ' + (q.total || '-') + ' (부가세 별도)', q.memo ? '메모: ' + q.memo : ''].filter(Boolean).join('\n');
    const msgs = [head].concat(chunks_(q.text.replace(/^\[공간누리 셀프 견적\]\n?/, '').replace(/\n?바로 상담 연결:.*$/, ''), 190));
    if (msgs.length > 8) { msgs.length = 7; msgs.push('(견적이 길어 나머지는 메일과 시트에서 확인해 주세요.)'); }
    msgs.forEach(t => kakaoMemo_(t));
  },
  email: q => {
    const to = CONFIG.EMAIL_TO || Session.getEffectiveUser().getEmail();
    const body = ['셀프견적이 접수됐어요.', '', '접수: ' + q.at, '성함: ' + (q.name || '-'), '연락처: ' + q.phone,
      '메모: ' + (q.memo || '-'), '', q.text, '', '보낸 페이지: ' + (q.page || '-')].join('\n');
    const opt = {};
    if (q.img) {
      const m = q.img.match(/^data:(image\/\w+);base64,(.+)$/);
      if (m) opt.attachments = [Utilities.newBlob(Utilities.base64Decode(m[2]), m[1], 'quote-' + q.phone + '.png')];
    }
    MailApp.sendEmail(to, '[공간누리 견적] ' + (q.name || '고객') + ' ' + q.phone + ' · ' + (q.total || ''), body, opt);
  },
  solapi: q => {
    const date = new Date().toISOString(), salt = Utilities.getUuid();
    const sig = Utilities.computeHmacSha256Signature(date + salt, CONFIG.SOLAPI_SECRET)
      .map(b => ('0' + (b & 255).toString(16)).slice(-2)).join('');
    const text = '[공간누리 견적] ' + (q.name || '고객') + ' ' + q.phone + '\n' + (q.pkg || '') + '\n합계 ' + (q.total || '-') + (q.memo ? '\n' + q.memo : '');
    const r = UrlFetchApp.fetch('https://api.solapi.com/messages/v4/send', {
      method: 'post', contentType: 'application/json', muteHttpExceptions: true,
      headers: { Authorization: 'HMAC-SHA256 apiKey=' + CONFIG.SOLAPI_KEY + ', date=' + date + ', salt=' + salt + ', signature=' + sig },
      payload: JSON.stringify({ message: { to: CONFIG.SOLAPI_TO, from: CONFIG.SOLAPI_FROM, text: text } })
    });
    if (r.getResponseCode() >= 300) throw new Error('solapi ' + r.getResponseCode() + ' ' + r.getContentText().slice(0, 150));
  }
};

/* 카카오 연결 화면 (주소 끝에 ?connect=1) 과 로그인 후 돌아오는 곳 */
function doGet(e) {
  const p = (e && e.parameter) || {};
  if (p.code) return finishConnect_(p);
  if (p.connect) {
    if (P.getProperty('KAKAO_REFRESH') && p.connect !== 'again') return page_('이미 카카오톡이 연결돼 있어요.', '다시 연결하려면 주소 끝을 ?connect=again 으로 바꿔 열어 주세요.');
    if (!CONFIG.KAKAO_REST_KEY) return page_('REST API 키가 비어 있어요.', 'Code.gs 맨 위 CONFIG 에 카카오 REST API 키를 넣고 다시 배포해 주세요.');
    const state = Utilities.getUuid();
    CacheService.getScriptCache().put('state_' + state, '1', 600);
    const url = 'https://kauth.kakao.com/oauth/authorize?response_type=code&scope=talk_message'
      + '&client_id=' + encodeURIComponent(CONFIG.KAKAO_REST_KEY)
      + '&redirect_uri=' + encodeURIComponent(redirectUri_()) + '&state=' + state;
    return HtmlService.createHtmlOutput('<div style="font:16px sans-serif;padding:24px;line-height:1.6">'
      + '<h2>공간누리 견적 카톡 연결</h2><p>아래 버튼을 눌러 사장님 카카오 계정으로 로그인하고 <b>카카오톡 메시지 전송</b>에 동의해 주세요.</p>'
      + '<p><a href="' + url + '" target="_top" style="display:inline-block;background:#fee500;color:#191600;padding:12px 22px;border-radius:10px;text-decoration:none;font-weight:700">카카오로 연결하기</a></p>'
      + '<p style="color:#888;font-size:13px">카카오에 등록할 리다이렉트 URI: ' + redirectUri_() + '</p></div>').setTitle('카톡 연결');
  }
  return out_({ ok: true, service: 'gongganuri-quote', kakao: !!P.getProperty('KAKAO_REFRESH') });
}

function finishConnect_(p) {
  const c = CacheService.getScriptCache();
  if (!p.state || !c.get('state_' + p.state)) return page_('연결 시간이 지났어요.', '?connect=1 주소를 다시 열어 처음부터 해 주세요.');
  c.remove('state_' + p.state);
  const t = kakaoToken_({ grant_type: 'authorization_code', code: p.code, redirect_uri: redirectUri_() });
  saveToken_(t);
  ensureTrigger_();
  try { kakaoMemo_('공간누리 견적 알림이 연결됐어요. 이제 홈페이지 셀프견적이 이 채팅으로 옵니다.'); }
  catch (err) { return page_('로그인은 됐지만 시험 메시지가 실패했어요.', String(err)); }
  return page_('연결 완료!', '카카오톡 "나와의 채팅"에 시험 메시지가 왔는지 확인해 주세요. 이 창은 닫아도 됩니다.');
}

/* 토큰이 만료되지 않게 매일 한 번 갱신 (연결할 때 자동 등록) */
function keepAlive() { if (P.getProperty('KAKAO_REFRESH')) accessToken_(true); }

/* ── 내부 함수 ── */
function redirectUri_() { return ScriptApp.getService().getUrl(); }

function kakaoToken_(params) {
  params.client_id = CONFIG.KAKAO_REST_KEY;
  if (CONFIG.KAKAO_CLIENT_SECRET) params.client_secret = CONFIG.KAKAO_CLIENT_SECRET;
  const r = UrlFetchApp.fetch('https://kauth.kakao.com/oauth/token', { method: 'post', payload: params, muteHttpExceptions: true });
  const j = JSON.parse(r.getContentText() || '{}');
  if (!j.access_token) throw new Error('카카오 토큰 오류: ' + r.getContentText().slice(0, 200));
  return j;
}

function saveToken_(t) {
  P.setProperty('KAKAO_ACCESS', t.access_token);
  P.setProperty('KAKAO_ACCESS_EXP', String(Date.now() + (t.expires_in - 300) * 1000));
  if (t.refresh_token) P.setProperty('KAKAO_REFRESH', t.refresh_token);
}

function accessToken_(force) {
  const exp = Number(P.getProperty('KAKAO_ACCESS_EXP') || 0);
  if (!force && exp > Date.now()) return P.getProperty('KAKAO_ACCESS');
  const rt = P.getProperty('KAKAO_REFRESH');
  if (!rt) throw new Error('카카오가 아직 연결되지 않았어요 (?connect=1)');
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try { const t = kakaoToken_({ grant_type: 'refresh_token', refresh_token: rt }); saveToken_(t); return t.access_token; }
  finally { lock.releaseLock(); }
}

function kakaoMemo_(text) {
  const tpl = { object_type: 'text', text: text.slice(0, 200), link: { web_url: CONFIG.SITE_URL, mobile_web_url: CONFIG.SITE_URL }, button_title: '홈페이지' };
  const send = tok => UrlFetchApp.fetch('https://kapi.kakao.com/v2/api/talk/memo/default/send', {
    method: 'post', headers: { Authorization: 'Bearer ' + tok }, payload: { template_object: JSON.stringify(tpl) }, muteHttpExceptions: true });
  let r = send(accessToken_());
  if (r.getResponseCode() === 401) r = send(accessToken_(true));   // 토큰이 만료됐으면 한 번 갱신 후 재시도
  if (r.getResponseCode() !== 200) throw new Error('카톡 전송 실패 ' + r.getResponseCode() + ' ' + r.getContentText().slice(0, 150));
}

function ensureTrigger_() {
  if (ScriptApp.getProjectTriggers().some(t => t.getHandlerFunction() === 'keepAlive')) return;
  ScriptApp.newTrigger('keepAlive').timeBased().everyDays(1).atHour(6).create();
}

function log_(q) {
  const ss = SpreadsheetApp.getActiveSpreadsheet(); if (!ss) return;
  let sh = ss.getSheetByName('견적접수');
  if (!sh) { sh = ss.insertSheet('견적접수'); sh.appendRow(['접수시각', '성함', '연락처', '패키지', '합계', '메모', '견적 내용', '보낸 페이지']); sh.setFrozenRows(1); }
  const safe = v => /^[=+\-@]/.test(v) ? "'" + v : v;   // 시트 수식으로 실행되지 않게
  sh.appendRow([q.at, safe(q.name), "'" + q.phone, safe(q.pkg), q.total, safe(q.memo), safe(q.text), q.page]);
}

/* 같은 번호는 10분에 3번, 전체는 1시간에 40번까지 (장난 전송 막기) */
function rateOk_(phone) {
  const c = CacheService.getScriptCache(), k1 = 'r_' + phone, k2 = 'r_all_' + new Date().getHours();
  const a = Number(c.get(k1) || 0), b = Number(c.get(k2) || 0);
  if (a >= 3 || b >= 40) return false;
  c.put(k1, String(a + 1), 600); c.put(k2, String(b + 1), 3600);
  return true;
}

function chunks_(s, n) {
  const out = []; let cur = '';
  String(s || '').split('\n').forEach(line => {
    while (line.length > n) { if (cur) { out.push(cur); cur = ''; } out.push(line.slice(0, n)); line = line.slice(n); }
    if ((cur ? cur.length + 1 : 0) + line.length > n) { out.push(cur); cur = line; } else cur = cur ? cur + '\n' + line : line;
  });
  if (cur.trim()) out.push(cur);
  return out;
}
function cut_(v, n) { return String(v == null ? '' : v).replace(/[<>]/g, '').slice(0, n); }
function fmtPhone_(p) { return p.length === 11 ? p.replace(/(\d{3})(\d{4})(\d{4})/, '$1-$2-$3') : p.replace(/(\d{2,3})(\d{3,4})(\d{4})/, '$1-$2-$3'); }
function safeMail_(s, b) { try { MailApp.sendEmail(CONFIG.EMAIL_TO || Session.getEffectiveUser().getEmail(), s, b); } catch (e) {} }
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function page_(h, p) { return HtmlService.createHtmlOutput('<div style="font:16px sans-serif;padding:24px;line-height:1.6"><h2>' + h + '</h2><p>' + p + '</p></div>'); }
