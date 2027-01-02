/* 영어 공부 - 서비스 워커 (성경 읽기 앱 V3.9 방식 그대로) */
const CACHE = 'english-cache-app-20270103a';   // 2027-01-03 V0.24 🎙 현장 녹음 잠금(누르면 앱 소리가 저절로 다시 나지 않음) / 2026-12-22 V0.23 들은 횟수 = 들은 시간 ÷ 장 길이(구간·문장 반복도 오름) · 끊김 기록 묶기 · 폰 기종 / 2026-12-20 V0.22 화면 꺼진 채 폰이 멈춘 소리는 60초로 늦추지 않고 3초마다 다시 걸기 / 2026-12-19 V0.21 책 이름표 66권 전부(「책 47」 → 고린도후서) · 2026-12-19 V0.20 듣는 동안에도 45초마다 시트로 올림(예전엔 듣는 동안 한 번도 안 올라감) · 폰이 멈춘 소리 0.5초 뒤 다시 걸기 · 끊김 기록 보강(앱열림·잠금화면멈춤·숨은채재생) /    // 2026-12-19 V0.19 폰이 멈춘 소리 자동으로 다시 걸기(⏸ 누른 것 제외) · 끊김 기록(왜 멈췄는지 · 시트로 같이 감) /    // 2026-12-19 V0.18 구간🔁·문장🔁 중 반복 횟수를 앞에 크게 · 한 바퀴마다 바로 +1 (사장님 「106회째에서 멈춰있음 · 되게 해야지」) /    // 2026-12-16 V0.17a 모스탄 12편 한국어 통역 소리 전부 잘라냄(앞뒤 다듬기 · 소리 판 번호 2) /    // 2026-12-16 V0.17 장별 반복 횟수(공부 화면 「로마서 8장 N회 반복 · 지금 N+1회째」 · 나의 공부 기록에 성경/모스탄 나눠 장별 횟수) /   // 2026-12-16 V0.16 모스탄 대사 분류 추가(🎤 모스탄 대사 · 주일설교·국민대회 연설·짧은 영상 · 12편 · 기능은 성경과 똑같이 · 다음 편은 같은 분류 안에서만) /   // 2026-12-16 V0.15 화면 꺼져도 반복 유지(장·문장·구간 반복은 되풀이 재생 · 화면 꺼졌을 때 반복 판정 1초→0.2초) /   // 2026-12-15 V0.14 폰 화면 끈 채 듣다 멈춤 수정(장 넘김 재생 거절 시 재시도 유지 · 다음 장 소리 미리 받기 · 받기 멈춤 8초 자동 회복) /   // 2026-11-26 고린도전서 13장도 판 번호 (라이브 c 와 다르게) /   // 2026-11-26 소리 주소 판 번호(audioVer) — 이사야 53장 옛 소리 캐시 문제 /   // 2026-11-24 리더 탭 추가(S25 페이퍼프로 리더 통합 · 호흡청크 66권 · 읽은 횟수 자동 누적) / 2026-11-19 책 이름표에 사무엘상·하 추가 / 2026-10-27 쉐도잉 5문장 단계(단계 끝 통독) · 이음 읽기(앞 장 마지막 문장 → 이 장 첫 문장) · 장 단위 쉐도잉(권역) · 소리 나는 동안 자막 따라가기 안전망 / 2026-10-23 우리말 자막 전부 개역한글 정본 · 전 책 음량 -19 LUFS 통일 /   // 2026-10-22 쉐도잉 끝까지 쌓으면 다음 장으로 이어서 / 쉐도잉 누적 반복 모드(1 → 1~2 → 1~3 …) / 창세기 50장(색번호 1,236세트 · 음량 올림) 추가 / 쭉 듣기 장 넘김 끊김 수정(다음 장 미리 받기) · 절 구간 반복 / 2026-10-11 마지막 읽은·들은 곳 자동 저장 · 켜면 그 자리로 자동 열기 / 2026-10-09 18권 전부 색번호 (188장 · 4279세트) · 게스트 입장 · 공부 탭 책·장 고르기 · 관리 화면 자세히(서버 V1.1 올린 뒤 채워짐)
const ASSETS = ['./', 'index.html', 'manifest.json', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => Promise.allSettled(ASSETS.map((u) => c.add(new Request(u, { cache: 'reload' }))))));
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  if (url.pathname.indexOf('/audio/') >= 0 && url.pathname.endsWith('.m4a')) return;   // 소리 파일은 건드리지 않는다 (아이폰 구간 요청 그대로)

  // 화면·설정·데이터는 인터넷 먼저 (새로 올린 것이 바로 보이게) → 끊기면 저장본
  const p = url.pathname;
  if (req.mode === 'navigate' || p.endsWith('/') || p.endsWith('.html') || p.endsWith('config.js') || p.endsWith('manifest.json') || p.indexOf('/data/') >= 0) {
    e.respondWith(
      fetch(req.url, { cache: 'no-store', credentials: 'same-origin' })
        .then((res) => { if (res.ok) { const cp = res.clone(); caches.open(CACHE).then((c) => c.put(req.url, cp)); } return res; })
        .catch(() => caches.open(CACHE).then((c) => c.match(req.url, { ignoreSearch: true }).then((hit) => hit || c.match('./'))))
    );
    return;
  }

  // 그 외(그림 등): 캐시 우선
  e.respondWith(
    caches.open(CACHE).then((c) => c.match(req).then((hit) => hit || fetch(req).then((res) => { if (res.ok) c.put(req, res.clone()); return res; })))
  );
});
