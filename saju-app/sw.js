/* 서비스 워커: 같은 사이트의 파일만 "네트워크 우선, 실패 시 캐시"로 다룹니다.
 * - 계산이 모두 기기 안에서 이뤄지므로 한 번 열어 본 뒤에는 오프라인에서도 오늘의 운세를 볼 수 있습니다.
 * - 얼굴 인식 모델 등 다른 사이트의 파일은 캐시하지 않습니다.
 * - 사진·생년월일은 캐시에 저장하지 않습니다(요청 URL의 # 뒤는 캐시 키에 포함되지 않음).
 */
const CACHE = 'wsj-shell-v1';

self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  e.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
        }
        return res;
      })
      .catch(() => caches.match(req).then((hit) => hit || caches.match('index.html', { ignoreSearch: true })))
  );
});
