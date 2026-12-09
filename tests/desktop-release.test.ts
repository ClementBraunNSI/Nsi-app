import { describe, expect, it } from 'vitest';
import { expectedDesktopRelease, formatSize, pickDesktopRelease } from '../lib/desktop-release';

const asset = (name: string, size = 20_000_000, tag = 'bureau-v0.2.0') => ({
  name,
  size,
  browser_download_url: `https://github.com/ClementBraunNSI/Nsi-app/releases/download/${tag}/${name}`,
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

  it('sépare les releases de Plume et celles de La tanière du code', () => {
    const plume = (name: string) => asset(name, 4_000_000, 'plume-v0.1.0');
    const releases = [
      release('bureau-v0.3.0', [asset('taniere-du-code-windows-x64-setup.exe')]),
      release('plume-v0.1.0', [
        plume('plume-windows-x64-setup.exe'),
        plume('plume-macos-universal.dmg'),
        plume('plume-linux-x86_64.AppImage'),
        plume('plume-linux-amd64.deb'),
        // Un fichier de l'autre application dans la release de Plume n'est pas proposé.
        plume('taniere-du-code-windows-x64-setup.exe'),
      ]),
    ];
    const picked = pickDesktopRelease(releases, 'plume');
    expect(picked?.version).toBe('0.1.0');
    expect(picked?.downloads.map((item) => item.file)).toEqual([
      'plume-windows-x64-setup.exe',
      'plume-macos-universal.dmg',
      'plume-linux-x86_64.AppImage',
      'plume-linux-amd64.deb',
    ]);
    expect(pickDesktopRelease(releases)?.version).toBe('0.3.0');
    expect(pickDesktopRelease([releases[0]], 'plume')).toBeNull();
  });

  it('trouve les releases de Pelage', () => {
    const pelage = (name: string) => asset(name, 4_000_000, 'pelage-v0.1.0');
    const releases = [
      release('plume-v0.1.2', [asset('plume-windows-x64-setup.exe', 4_000_000, 'plume-v0.1.2')]),
      release('pelage-v0.1.0', [pelage('pelage-windows-x64-setup.exe'), pelage('pelage-linux-x86_64.AppImage')]),
    ];
    const picked = pickDesktopRelease(releases, 'pelage');
    expect(picked?.version).toBe('0.1.0');
    expect(picked?.downloads.map((item) => item.file)).toEqual(['pelage-windows-x64-setup.exe', 'pelage-linux-x86_64.AppImage']);
    expect(expectedDesktopRelease('pelage', '0.1.0').downloads[2].url).toBe(
      'https://github.com/ClementBraunNSI/Nsi-app/releases/download/pelage-v0.1.0/pelage-linux-x86_64.AppImage',
    );
  });

  it('trouve les releases de Terrier', () => {
    const terrier = (name: string) => asset(name, 6_000_000, 'terrier-v0.1.1');
    const releases = [
      release('terrier-v0.1.1', [terrier('terrier-windows-x64-setup.exe'), terrier('terrier-macos-universal.dmg')]),
      release('pelage-v0.1.0', [asset('pelage-windows-x64-setup.exe', 4_000_000, 'pelage-v0.1.0')]),
    ];
    const picked = pickDesktopRelease(releases, 'terrier');
    expect(picked?.version).toBe('0.1.1');
    expect(picked?.downloads.map((item) => item.file)).toEqual(['terrier-windows-x64-setup.exe', 'terrier-macos-universal.dmg']);
    expect(pickDesktopRelease(releases, 'pelage')?.version).toBe('0.1.0');
  });

  it('construit les liens d\'une version connue quand GitHub ne répond pas', () => {
    const expected = expectedDesktopRelease('plume', '0.1.0');
    expect(expected.pageUrl).toBe('https://github.com/ClementBraunNSI/Nsi-app/releases/tag/plume-v0.1.0');
    expect(expected.downloads[0]).toMatchObject({
      system: 'windows',
      main: true,
      url: 'https://github.com/ClementBraunNSI/Nsi-app/releases/download/plume-v0.1.0/plume-windows-x64-setup.exe',
      size: 0,
    });
    expect(expected.downloads).toHaveLength(4);
  });

  it('écrit la taille en Mo', () => {
    expect(formatSize(20_303_889)).toBe('19 Mo');
    expect(formatSize(4_718_592)).toBe('4,5 Mo');
    expect(formatSize(0)).toBe('');
  });
});

describe('noms des mises à jour', () => {
  it('une espèce de renard par mise à jour de contenu, gardée par ses correctifs', async () => {
    const { desktopVersionName } = await import('../lib/desktop-release');
    expect(desktopVersionName('taniere', '0.4.0')).toEqual({ nom: 'Fennec', correctif: false });
    expect(desktopVersionName('taniere', '0.4.2')).toEqual({ nom: 'Fennec', correctif: true });
    expect(desktopVersionName('taniere', '0.3.0')).toBeNull();
    expect(desktopVersionName('plume', '0.4.0')).toBeNull();
  });
});

describe('flux des releases (secours sans l’API de GitHub)', () => {
  it('donne la version la plus récente de chaque application, sans confondre les préfixes', async () => {
    const { versionFromFeed } = await import('../lib/desktop-release');
    const flux = [
      '<entry><link rel="alternate" href="https://github.com/ClementBraunNSI/Nsi-app/releases/tag/plume-v0.2.1"/></entry>',
      '<entry><link rel="alternate" href="https://github.com/ClementBraunNSI/Nsi-app/releases/tag/bureau-v0.4.0"/></entry>',
      '<entry><link rel="alternate" href="https://github.com/ClementBraunNSI/Nsi-app/releases/tag/plume-v0.2.0"/></entry>',
    ].join('\n');
    expect(versionFromFeed(flux, 'plume-v')).toBe('0.2.1');
    expect(versionFromFeed(flux, 'bureau-v')).toBe('0.4.0');
    expect(versionFromFeed(flux, 'terrier-v')).toBeNull();
  });
});
