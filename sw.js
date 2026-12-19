/* 문진강원 홈페이지 서비스 워커 — 설치 가능(PWA) 조건만 채우는 최소 패스스루 (2026-12-19)
   오프라인 캐시를 잡지 않는다. 홈페이지를 고치면 다음 방문에 곧바로 새 화면이 보이도록
   어떤 요청도 가로채지 않고 브라우저 기본 처리로 그대로 넘긴다. */
self.addEventListener('install', function () {
  self.skipWaiting();
});

self.addEventListener('activate', function (event) {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', function () {
  /* 아무것도 가로채지 않음 — 네트워크 그대로 */
});
