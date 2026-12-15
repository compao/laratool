const EventEmitter = require('events');
const { app, shell } = require('electron');
const systemHelper = require('./SystemHelper');

const GITHUB_OWNER = 'compao';
const GITHUB_REPO = 'laratool';
const GITHUB_RELEASES_API = `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/releases/latest`;
const GITHUB_RELEASES_PAGE = `https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}/releases/latest`;

class UpdateManager extends EventEmitter {
  constructor() {
    super();
    this.autoUpdater = null;
    this.initialized = false;
    this.beforeInstallHook = null;
    this.state = {
      status: 'idle', // idle | checking | available | not-available | downloading | downloaded | error
      currentVersion: app.getVersion(),
      latestVersion: null,
      releaseName: null,
      releaseNotes: null,
      releaseDate: null,
      releaseUrl: GITHUB_RELEASES_PAGE,
      progress: {
        percent: 0,
        transferred: 0,
        total: 0,
        bytesPerSecond: 0
      },
      error: null,
      checkedAt: null,
      isPackaged: app.isPackaged
    };
  }

  init({ onBeforeInstall } = {}) {
    if (this.initialized) return;
    this.initialized = true;
    this.beforeInstallHook = typeof onBeforeInstall === 'function' ? onBeforeInstall : null;
    this.state.currentVersion = app.getVersion();
    this.state.isPackaged = app.isPackaged;

    try {
      const { autoUpdater } = require('electron-updater');
      this.autoUpdater = autoUpdater;
      this.autoUpdater.autoDownload = false;
      this.autoUpdater.autoInstallOnAppQuit = true;
      this.autoUpdater.allowPrerelease = false;
      this.autoUpdater.allowDowngrade = false;

      this.autoUpdater.on('checking-for-update', () => {
        this.updateState({
          status: 'checking',
          error: null
        });
      });

      this.autoUpdater.on('update-available', (info) => {
        this.updateState({
          status: 'available',
          latestVersion: info?.version || null,
          releaseName: info?.releaseName || (info?.version ? `v${info.version}` : null),
          releaseNotes: this.normalizeReleaseNotes(info?.releaseNotes),
          releaseDate: info?.releaseDate || null,
          releaseUrl: info?.version
            ? `https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}/releases/tag/v${String(info.version).replace(/^v/i, '')}`
            : GITHUB_RELEASES_PAGE,
          checkedAt: new Date().toISOString(),
          error: null
        });
      });

      this.autoUpdater.on('update-not-available', (info) => {
        this.updateState({
          status: 'not-available',
          latestVersion: info?.version || app.getVersion(),
          releaseName: info?.releaseName || null,
          releaseDate: info?.releaseDate || null,
          checkedAt: new Date().toISOString(),
          error: null
        });
      });

      this.autoUpdater.on('download-progress', (progressObj) => {
        this.updateState({
          status: 'downloading',
          progress: {
            percent: Math.round(progressObj?.percent || 0),
            transferred: progressObj?.transferred || 0,
            total: progressObj?.total || 0,
            bytesPerSecond: progressObj?.bytesPerSecond || 0
          },
          error: null
        });
      });

      this.autoUpdater.on('update-downloaded', (info) => {
        this.updateState({
          status: 'downloaded',
          latestVersion: info?.version || this.state.latestVersion,
          releaseNotes: this.normalizeReleaseNotes(info?.releaseNotes) || this.state.releaseNotes,
          progress: {
            ...this.state.progress,
            percent: 100
          },
          error: null
        });
      });

      this.autoUpdater.on('error', (err) => {
        const message = err?.message || String(err || 'Erreur inconnue lors de la mise à jour');
        this.updateState({
          status: 'error',
          error: message,
          checkedAt: new Date().toISOString()
        });
      });
    } catch (err) {
      this.autoUpdater = null;
      this.state.error = err?.message || 'electron-updater indisponible';
    }
  }

  normalizeReleaseNotes(notes) {
    if (!notes) return null;
    if (typeof notes === 'string') {
      return notes.replace(/<[^>]+>/g, '').trim();
    }
    if (Array.isArray(notes)) {
      return notes
        .map((n) => (typeof n === 'string' ? n : `${n.version ? `v${n.version}: ` : ''}${n.note || ''}`))
        .join('\n')
        .replace(/<[^>]+>/g, '')
        .trim();
    }
    return null;
  }

  getState() {
    return {
      ...this.state,
      currentVersion: app.getVersion(),
      isPackaged: app.isPackaged,
      progress: { ...this.state.progress }
    };
  }

  updateState(patch) {
    this.state = {
      ...this.state,
      ...patch,
      currentVersion: app.getVersion(),
      isPackaged: app.isPackaged
    };
    this.emit('status', this.getState());
  }

  async checkForUpdates() {
    if (!this.initialized) this.init();

    // In packaged builds, use electron-updater directly against GitHub Releases (latest.yml)
    if (app.isPackaged && this.autoUpdater) {
      try {
        this.updateState({ status: 'checking', error: null });
        await this.autoUpdater.checkForUpdates();
        return this.getState();
      } catch (err) {
        this.updateState({
          status: 'error',
          error: err?.message || 'Impossible de vérifier les mises à jour',
          checkedAt: new Date().toISOString()
        });
        return this.getState();
      }
    }

    // In development mode (unpackaged), query GitHub Releases API for read-only version status
    this.updateState({ status: 'checking', error: null });
    try {
      const release = await systemHelper.fetchJson(GITHUB_RELEASES_API, 10000);
      const tag = String(release?.tag_name || '').replace(/^v/i, '');
      const current = String(app.getVersion() || '0.0.0').replace(/^v/i, '');
      const hasUpdate = tag && systemHelper.compareVersions(tag, current) > 0;

      this.updateState({
        status: hasUpdate ? 'available' : 'not-available',
        latestVersion: tag || current,
        releaseName: release?.name || (tag ? `v${tag}` : null),
        releaseNotes: this.normalizeReleaseNotes(release?.body),
        releaseDate: release?.published_at || null,
        releaseUrl: release?.html_url || GITHUB_RELEASES_PAGE,
        checkedAt: new Date().toISOString(),
        error: null
      });
      return this.getState();
    } catch (err) {
      this.updateState({
        status: 'error',
        error: err?.message || 'Impossible de contacter GitHub Releases',
        checkedAt: new Date().toISOString()
      });
      return this.getState();
    }
  }

  async downloadUpdate() {
    if (!this.initialized) this.init();

    if (!app.isPackaged || !this.autoUpdater) {
      // Unpackaged dev build cannot self-replace via NSIS; open the GitHub Release page
      const url = this.state.releaseUrl || GITHUB_RELEASES_PAGE;
      await shell.openExternal(url);
      return {
        ...this.getState(),
        openedExternal: true
      };
    }

    try {
      this.updateState({
        status: 'downloading',
        progress: { percent: 0, transferred: 0, total: 0, bytesPerSecond: 0 },
        error: null
      });
      await this.autoUpdater.downloadUpdate();
      return this.getState();
    } catch (err) {
      this.updateState({
        status: 'error',
        error: err?.message || 'Échec du téléchargement de la mise à jour'
      });
      return this.getState();
    }
  }

  async quitAndInstall() {
    if (!app.isPackaged || !this.autoUpdater) {
      return { success: false, error: 'Installation automatique disponible uniquement dans la version installée.' };
    }
    if (this.state.status !== 'downloaded') {
      return { success: false, error: 'Aucune mise à jour téléchargée prête à être installée.' };
    }

    try {
      if (this.beforeInstallHook) {
        await this.beforeInstallHook();
      }
      setImmediate(() => {
        this.autoUpdater.quitAndInstall(false, true);
      });
      return { success: true };
    } catch (err) {
      this.updateState({
        status: 'error',
        error: err?.message || 'Échec du lancement de l\'installeur'
      });
      return { success: false, error: err?.message };
    }
  }

  openReleasePage() {
    const url = this.state.releaseUrl || GITHUB_RELEASES_PAGE;
    return shell.openExternal(url);
  }
}

module.exports = new UpdateManager();
