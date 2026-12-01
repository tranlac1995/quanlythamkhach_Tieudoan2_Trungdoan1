
const CACHE_NAME = "quanlythamkhach_Tieudoan2_Trungdoan1";

const APP_FILES = [
  "./",
  "./index.html",
  "./manifest.json"
];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(APP_FILES))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys
          .filter(key => key !== CACHE_NAME)
          .map(key => caches.delete(key))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  const request = event.request;
  const url = new URL(request.url);

  // Không can thiệp các yêu cầu POST hoặc máy chủ bên ngoài
  if (request.method !== "GET" ||
      url.origin !== self.location.origin) {
    return;
  }

  // Ưu tiên tải trang mới, mất mạng thì dùng bản đã lưu
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then(response => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME)
              .then(cache => cache.put("./", copy));
          }
          return response;
        })
        .catch(() =>
          caches.match("./").then(cached =>
            cached || caches.match("./index.html")
          )
        )
    );
    return;
  }

  // Tài nguyên tĩnh: ưu tiên bộ nhớ đệm
  event.respondWith(
    caches.match(request).then(cached => {
      if (cached) return cached;

      return fetch(request).then(response => {
        if (response && response.ok) {
          const copy = response.clone();
          caches.open(CACHE_NAME)
            .then(cache => cache.put(request, copy));
        }
        return response;
      });
    })
  );
});
