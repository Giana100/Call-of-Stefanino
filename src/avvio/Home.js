let pronto,
  installata = false;
let button, nota;

function aggiorna() {
  if (!button) return;
  const aperta = installata || navigator.standalone || matchMedia('(display-mode: standalone)').matches;
  button.disabled = !!aperta;
  button.textContent = aperta ? 'Aggiunto' : 'Aggiungi alla Home';
  if (aperta) nota.hidden = true;
}

export function paginaHome() {
  if (!document.querySelector('link[rel="manifest"]')) return;
  addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    pronto = e;
    if (nota) nota.hidden = true;
    aggiorna();
  });
  addEventListener('appinstalled', () => {
    pronto = null;
    installata = true;
    aggiorna();
  });
  if (navigator.onLine !== false && navigator.serviceWorker && isSecureContext) {
    navigator.serviceWorker.register('/luco-sw.js', { scope: '/', updateViaCache: 'none' }).catch(() => {
      // In navigazione privata il gioco può restare accessibile dal browser.
    });
  }
}
export function comandoHome(body) {
  if (!document.querySelector('link[rel="manifest"]')) return;
  const row = document.createElement('div');
  row.className = 'setting aggiungiHome';
  row.textContent = 'Avvio rapido';
  button = document.createElement('button');
  button.id = 'aggiungiHome';
  button.type = 'button';
  nota = document.createElement('p');
  nota.className = 'guidaHome';
  nota.hidden = true;
  nota.textContent =
    'Nel menu del browser cerca “Installa app” o “Aggiungi alla schermata Home”. Su iPhone o iPad usa Condividi e “Aggiungi alla schermata Home”. Puoi continuare a giocare dal link.';
  row.append(button);
  body.append(row, nota);
  button.onclick = async () => {
    if (!pronto) {
      nota.hidden = !nota.hidden;
      return;
    }
    const invito = pronto;
    pronto = null;
    try {
      await invito.prompt();
      const { outcome } = await invito.userChoice;
      if (outcome === 'accepted') installata = true;
    } catch {
      nota.hidden = false;
    }
    aggiorna();
  };
  aggiorna();
}
