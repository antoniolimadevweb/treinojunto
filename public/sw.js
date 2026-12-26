// Service worker do TreinoJunto: recebe os avisos e abre o site ao tocar neles.
self.addEventListener("push", (event) => {
  let dados = {};
  try {
    dados = event.data ? event.data.json() : {};
  } catch (e) {
    dados = {};
  }
  event.waitUntil(
    self.registration.showNotification(dados.titulo || "TreinoJunto", {
      body: dados.corpo || "",
      icon: "/icons/icon-192.png",
      badge: "/icons/icon-192.png",
      data: { url: dados.url || "/" },
    })
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || "/";
  event.waitUntil(
    clients.matchAll({ type: "window", includeUncontrolled: true }).then((janelas) => {
      for (const janela of janelas) {
        if ("focus" in janela) {
          if ("navigate" in janela) janela.navigate(url);
          return janela.focus();
        }
      }
      return clients.openWindow(url);
    })
  );
});
