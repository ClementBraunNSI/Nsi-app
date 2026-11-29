'use strict';
// Application de bureau « La tanière du code » : le site en ligne dans une fenêtre, avec le Python de l'ordinateur
// pour le bouton « Exécuter ». Aucun secret ici : la connexion et la vérification passent par le site.

const { app, BrowserWindow, Menu, dialog, ipcMain, session, shell } = require('electron');
const fs = require('node:fs');
const path = require('node:path');
const { classify } = require('./policy');
const { detectPython, probe } = require('./python/detect');
const { runPython } = require('./python/run');

const DEFAULT_URL = 'https://www.clementbraun.info/';
const PYTHON_DOWNLOAD = 'https://www.python.org/downloads/';
const APP_NAME = 'La tanière du code';

/** `--url=` (ou TANIERE_URL) seulement en développement : la version installée ouvre toujours le site officiel. */
function startUrl() {
  if (app.isPackaged) return DEFAULT_URL;
  const arg = process.argv.find((item) => item.startsWith('--url='));
  const raw = arg ? arg.slice('--url='.length) : process.env.TANIERE_URL || DEFAULT_URL;
  return new URL(raw).toString();
}

const HOME = startUrl();
const SITE_ORIGIN = new URL(HOME).origin;

// --- Réglages (dossier de l'application) -------------------------------------------------------

const settingsFile = () => path.join(app.getPath('userData'), 'settings.json');

function readSettings() {
  try {
    const data = JSON.parse(fs.readFileSync(settingsFile(), 'utf8'));
    return data && typeof data === 'object' ? data : {};
  } catch {
    return {};
  }
}

function writeSettings(next) {
  try {
    fs.mkdirSync(path.dirname(settingsFile()), { recursive: true });
    fs.writeFileSync(settingsFile(), JSON.stringify(next, null, 2), 'utf8');
  } catch {}
}

let settings = {};

// --- Python de l'ordinateur ---------------------------------------------------------------------

let python = null;
let detecting = null;

function findPython() {
  detecting = detectPython({ configured: settings.pythonPath || null })
    .catch(() => null)
    .then((found) => {
      python = found;
      updateTitle();
      buildMenu();
      return found;
    });
  return detecting;
}

const ensurePython = () => detecting ?? findPython();

const pythonLabel = () => (python ? `Python ${python.version}` : 'Python du navigateur');

// --- Fenêtre ------------------------------------------------------------------------------------

let win = null;
let pageTitle = APP_NAME;

function updateTitle() {
  if (!win || win.isDestroyed()) return;
  const base = pageTitle && pageTitle !== APP_NAME ? `${pageTitle} · ${APP_NAME}` : APP_NAME;
  win.setTitle(`${base} · ${pythonLabel()}`);
}

function openExternal(url) {
  if (classify(url, SITE_ORIGIN) === 'blocked') return;
  shell.openExternal(url).catch(() => {});
}

function openWatched(url) {
  openExternal(url);
  if (!win || win.isDestroyed()) return;
  dialog.showMessageBox(win, {
    type: 'info',
    title: APP_NAME,
    message: 'Cette épreuve se passe dans le navigateur.',
    detail: 'Les évaluations et les défis s\'ouvrent dans le navigateur de l\'ordinateur, avec leur surveillance habituelle. '
      + 'Se connecter au site dans le navigateur si besoin.',
    buttons: ['Compris'],
  }).catch(() => {});
}

/** Navigation de la page principale : le site reste ici, le reste part dans le navigateur. */
function guardNavigation(event, url) {
  const kind = classify(url, SITE_ORIGIN);
  if (kind === 'inside') return;
  event.preventDefault();
  if (kind === 'watched') openWatched(url);
  else if (kind === 'external') openExternal(url);
}

function createWindow() {
  win = new BrowserWindow({
    width: 1360,
    height: 880,
    minWidth: 800,
    minHeight: 560,
    title: APP_NAME,
    backgroundColor: '#111111',
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
      webSecurity: true,
      spellcheck: false,
      devTools: !app.isPackaged,
    },
  });

  const contents = win.webContents;
  win.once('ready-to-show', () => win.show());

  contents.on('page-title-updated', (event, title) => {
    event.preventDefault();
    pageTitle = title;
    updateTitle();
  });

  contents.on('will-navigate', guardNavigation);
  contents.on('will-redirect', guardNavigation);

  // Filet de sécurité : si une épreuve s'affiche malgré tout (navigation interne du site), la fenêtre revient à l'accueil.
  const recheck = (_event, url) => {
    if (classify(url, SITE_ORIGIN) === 'watched') {
      contents.loadURL(HOME);
      openWatched(url);
    }
  };
  contents.on('did-navigate', recheck);
  contents.on('did-navigate-in-page', recheck);

  contents.setWindowOpenHandler(({ url }) => {
    const kind = classify(url, SITE_ORIGIN);
    if (kind === 'inside') contents.loadURL(url);
    else if (kind === 'watched') openWatched(url);
    else if (kind === 'external') openExternal(url);
    return { action: 'deny' };
  });

  contents.on('did-fail-load', (_event, errorCode, _description, validatedURL, isMainFrame) => {
    // -3 : navigation annulée (par exemple par guardNavigation), pas une panne de réseau.
    if (!isMainFrame || errorCode === -3) return;
    const target = classify(validatedURL, SITE_ORIGIN) === 'inside' ? validatedURL : HOME;
    win.loadFile(path.join(__dirname, 'offline.html'), { query: { url: target } });
  });

  win.on('closed', () => {
    win = null;
  });

  updateTitle();
  win.loadURL(HOME);
}

// --- Session : requêtes vers les épreuves, autorisations ------------------------------------------

function configureSession() {
  const ses = session.defaultSession;

  // Navigation interne du site (Next.js) vers une épreuve : la requête est annulée, le site recharge alors
  // la page entière, ce qui passe par guardNavigation et ouvre l'épreuve dans le navigateur.
  ses.webRequest.onBeforeRequest((details, callback) => {
    const watched = details.resourceType !== 'mainFrame' && classify(details.url, SITE_ORIGIN) === 'watched';
    callback({ cancel: watched });
  });

  const allowed = new Set(['clipboard-sanitized-write', 'fullscreen']);
  const fromSite = (url) => classify(url || '', SITE_ORIGIN) === 'inside';
  ses.setPermissionRequestHandler((_contents, permission, callback, details) => {
    callback(allowed.has(permission) && fromSite(details.requestingUrl));
  });
  ses.setPermissionCheckHandler((_contents, permission, requestingOrigin) => (
    allowed.has(permission) && requestingOrigin === SITE_ORIGIN
  ));
}

// --- Pont avec la page ----------------------------------------------------------------------------

/** Seule la page principale, sur le site et hors épreuve surveillée, peut lancer Python. */
function allowedSender(event) {
  const frame = event.senderFrame;
  if (!win || win.isDestroyed() || !frame || frame !== win.webContents.mainFrame) return false;
  return classify(frame.url, SITE_ORIGIN) === 'inside';
}

let running = 0;
const MAX_RUNNING = 2;

function registerIpc() {
  ipcMain.handle('python:info', async (event) => {
    if (!allowedSender(event)) return { available: false };
    const found = await ensurePython();
    return found ? { available: true, version: found.version } : { available: false };
  });

  ipcMain.handle('python:run', async (event, payload) => {
    if (!allowedSender(event)) return { ok: false, reason: 'unavailable', message: 'Demande refusée.' };
    const found = await ensurePython();
    if (!found) return { ok: false, reason: 'unavailable', message: 'Python introuvable.' };
    if (running >= MAX_RUNNING) return { ok: false, reason: 'unavailable', message: 'Un programme tourne déjà.' };
    running += 1;
    try {
      return await runPython(found.executable, payload);
    } finally {
      running -= 1;
    }
  });
}

// --- Menus et messages ----------------------------------------------------------------------------

async function choosePython() {
  if (!win) return;
  const picked = await dialog.showOpenDialog(win, {
    title: 'Choisir l\'interpréteur Python',
    properties: ['openFile'],
    filters: process.platform === 'win32' ? [{ name: 'Python', extensions: ['exe'] }] : [],
  });
  if (picked.canceled || !picked.filePaths[0]) return;
  const found = await probe({ command: picked.filePaths[0], args: [] });
  if (!found) {
    await dialog.showMessageBox(win, {
      type: 'warning',
      title: APP_NAME,
      message: 'Ce fichier n\'est pas un interpréteur Python 3.9 ou plus récent.',
      buttons: ['Fermer'],
    });
    return;
  }
  settings = { ...settings, pythonPath: picked.filePaths[0] };
  writeSettings(settings);
  await findPython();
}

async function resetPython() {
  const { pythonPath, ...rest } = settings;
  settings = rest;
  writeSettings(settings);
  await findPython();
}

async function noticeMissingPython() {
  if (python || settings.hideMissingPython || !win) return;
  const answer = await dialog.showMessageBox(win, {
    type: 'info',
    title: APP_NAME,
    message: 'Python n\'est pas installé sur cet ordinateur.',
    detail: 'Les programmes s\'exécutent avec le Python du navigateur, plus lent à démarrer. '
      + 'Pour utiliser le Python de l\'ordinateur, installer Python 3.9 ou plus récent depuis python.org, puis relancer l\'application.',
    buttons: ['Télécharger Python', 'Continuer'],
    defaultId: 1,
    cancelId: 1,
    checkboxLabel: 'Ne plus afficher ce message',
  });
  if (answer.checkboxChecked) {
    settings = { ...settings, hideMissingPython: true };
    writeSettings(settings);
  }
  if (answer.response === 0) openExternal(PYTHON_DOWNLOAD);
}

function buildMenu() {
  const isMac = process.platform === 'darwin';
  const current = python
    ? `${pythonLabel()} : ${python.executable}`
    : 'Aucun Python trouvé : Python du navigateur';
  const template = [
    ...(isMac ? [{ role: 'appMenu' }] : []),
    {
      label: 'Fichier',
      submenu: [
        { label: 'Accueil', accelerator: 'Alt+Home', click: () => win?.loadURL(HOME) },
        { label: 'Recharger', accelerator: 'CmdOrCtrl+R', click: () => win?.webContents.reload() },
        { type: 'separator' },
        isMac ? { role: 'close', label: 'Fermer' } : { role: 'quit', label: 'Quitter' },
      ],
    },
    {
      label: 'Édition',
      submenu: [
        { role: 'undo', label: 'Annuler' },
        { role: 'redo', label: 'Rétablir' },
        { type: 'separator' },
        { role: 'cut', label: 'Couper' },
        { role: 'copy', label: 'Copier' },
        { role: 'paste', label: 'Coller' },
        { role: 'selectAll', label: 'Tout sélectionner' },
      ],
    },
    {
      label: 'Affichage',
      submenu: [
        { label: 'Page précédente', accelerator: 'Alt+Left', click: () => win?.webContents.navigationHistory.goBack() },
        { label: 'Page suivante', accelerator: 'Alt+Right', click: () => win?.webContents.navigationHistory.goForward() },
        { type: 'separator' },
        { role: 'resetZoom', label: 'Taille réelle' },
        { role: 'zoomIn', label: 'Agrandir' },
        { role: 'zoomOut', label: 'Réduire' },
        { type: 'separator' },
        { role: 'togglefullscreen', label: 'Plein écran' },
        ...(app.isPackaged ? [] : [{ type: 'separator' }, { role: 'toggleDevTools', label: 'Outils de développement' }]),
      ],
    },
    {
      label: 'Python',
      submenu: [
        { label: current, enabled: false },
        { type: 'separator' },
        { label: 'Choisir l\'interpréteur Python…', click: () => void choosePython() },
        { label: 'Rechercher Python à nouveau', click: () => void findPython() },
        ...(settings.pythonPath ? [{ label: 'Revenir à la recherche automatique', click: () => void resetPython() }] : []),
        { type: 'separator' },
        { label: 'Télécharger Python…', click: () => openExternal(PYTHON_DOWNLOAD) },
      ],
    },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

// --- Mises à jour ---------------------------------------------------------------------------------

/** Windows et Linux : depuis les Releases GitHub. macOS exige une application signée (voir README). */
function checkForUpdates() {
  if (!app.isPackaged || process.platform === 'darwin') return;
  try {
    const { autoUpdater } = require('electron-updater');
    autoUpdater.checkForUpdatesAndNotify().catch(() => {});
  } catch {}
}

// --- Démarrage ------------------------------------------------------------------------------------

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.setName(APP_NAME);

  app.on('second-instance', () => {
    if (!win) return;
    if (win.isMinimized()) win.restore();
    win.focus();
  });

  app.on('web-contents-created', (_event, contents) => {
    contents.on('will-attach-webview', (event) => event.preventDefault());
  });

  app.whenReady().then(() => {
    // Les en-têtes HTTP n'acceptent que l'ASCII. Electron met le nom de l'application dans l'identifiant du
    // navigateur ; avec le « è » de « tanière », Supabase n'arrivait pas à enregistrer la session et la connexion
    // échouait (« Database error granting user »).
    app.userAgentFallback = app.userAgentFallback
      .replace(/(\(KHTML, like Gecko\) )\S+\/\S+ (Chrome\/)/, `$1TaniereDuCode/${app.getVersion()} $2`)
      .replace(/[^\x20-\x7e]/g, '');
    settings = readSettings();
    configureSession();
    registerIpc();
    buildMenu();
    createWindow();
    findPython().then(() => noticeMissingPython());
    checkForUpdates();

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
  });
}
