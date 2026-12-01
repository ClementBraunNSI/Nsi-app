'use strict';
// Seul pont entre la page et l'ordinateur. La page n'a accès ni à Node ni au disque (sandbox, contextIsolation) :
// elle peut seulement demander quel Python est installé et lui faire exécuter un programme.
// Le processus principal vérifie l'origine de chaque demande (main.js).

const { contextBridge, ipcRenderer } = require('electron');

// Version 2 : python.run accepte les fichiers de l'exercice (`files`).
contextBridge.exposeInMainWorld('taniereDesktop', {
  version: 2,
  python: {
    info: () => ipcRenderer.invoke('python:info'),
    run: (payload) => ipcRenderer.invoke('python:run', payload),
  },
});
