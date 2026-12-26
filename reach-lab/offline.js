(() => {
  const status = document.getElementById('offlineStatus')
  const unavailable = () => {
    status.textContent = 'Delovanje brez povezave trenutno ni na voljo. Odpri aplikacijo ob aktivni internetni povezavi in poskusi znova.'
  }
  if (!('serviceWorker' in navigator) || !window.isSecureContext) return unavailable()
  const scope = new URL('./', document.baseURI).href
  navigator.serviceWorker.register('./sw.js', {scope, updateViaCache:'none'}).then(reg => {
    function check() {
      if (reg.active?.state === 'activated') {
        status.textContent = 'Reach Lab je pripravljen za uporabo brez povezave v tem brskalniku. Zunanje povezave do virov potrebujejo internet.'
        status.dataset.ready = 'true'
      } else if (!reg.installing && !reg.waiting && !reg.active) {
        unavailable()
      }
    }
    function watch() {
      for (const worker of [reg.installing,reg.waiting,reg.active]) {
        worker?.addEventListener('statechange',check)
      }
      check()
    }
    reg.addEventListener('updatefound',watch)
    watch()
  }).catch(unavailable)
})()
