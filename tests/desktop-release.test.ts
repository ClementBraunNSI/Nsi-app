import { describe, expect, it } from 'vitest';
import { formatSize, pickDesktopRelease } from '../lib/desktop-release';

const asset = (name: string, size = 20_000_000) => ({
  name,
  size,
  browser_download_url: `https://github.com/ClementBraunNSI/Nsi-app/releases/download/bureau-v0.2.0/${name}`,
});

const release = (tag: string, assets = [asset('taniere-du-code-windows-x64-setup.exe')], extra = {}) => ({
  tag_name: tag,
  draft: false,
  prerelease: false,
  html_url: `https://github.com/ClementBraunNSI/Nsi-app/releases/tag/${tag}`,
  published_at: '2026-11-29T12:00:00Z',
  assets,
  ...extra,
});

describe('installateurs de l\'application de bureau', () => {
  it('prend la dernière release de l\'application et ses fichiers attendus', () => {
    const picked = pickDesktopRelease([
      release('v3.0-site'),
      release('bureau-v0.3.0', undefined, { draft: true }),
      release('bureau-v0.2.0', [
        asset('taniere-du-code-windows-x64-setup.exe'),
        asset('taniere-du-code-macos-universal.dmg'),
        asset('taniere-du-code-linux-x86_64.AppImage'),
        asset('taniere-du-code-linux-amd64.deb'),
        asset('SHA256SUMS.txt'),
      ]),
      release('bureau-v0.1.0'),
    ]);
    expect(picked?.version).toBe('0.2.0');
    expect(picked?.downloads.map((item) => `${item.system}:${item.main}`)).toEqual(['windows:true', 'macos:true', 'linux:true', 'linux:false']);
  });

  it('ne propose aucun lien hors des releases du dépôt', () => {
    const foreign = { ...asset('taniere-du-code-windows-x64-setup.exe'), browser_download_url: 'https://exemple.org/piege.exe' };
    expect(pickDesktopRelease([release('bureau-v0.2.0', [foreign])])).toBeNull();
  });

  it('ne montre rien sans release ou avec une réponse inattendue', () => {
    expect(pickDesktopRelease([])).toBeNull();
    expect(pickDesktopRelease({ message: 'API rate limit exceeded' })).toBeNull();
    expect(pickDesktopRelease([release('bureau-v0.2.0', [asset('autre.zip')])])).toBeNull();
  });

  it('écrit la taille en Mo', () => {
    expect(formatSize(20_303_889)).toBe('19 Mo');
    expect(formatSize(4_718_592)).toBe('4,5 Mo');
    expect(formatSize(0)).toBe('');
  });
});
