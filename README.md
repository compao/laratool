# LaraTool

LaraTool is a native Windows development environment for PHP, Laravel, Node.js, and common supporting services. It runs local binaries directly on Windows, without Docker or WSL.

[![Platform](https://img.shields.io/badge/Platform-Windows%2010%2F11%20x64-0078D6?logo=windows)](https://github.com/compao/laratool)
[![Electron](https://img.shields.io/badge/Electron-34-47848F?logo=electron)](https://www.electronjs.org/)
[![Vue](https://img.shields.io/badge/Vue-3.5-4FC08D?logo=vuejs.org)](https://vuejs.org/)
[![License](https://img.shields.io/badge/License-MIT-green.svg)](package.json)

Use LaraTool to manage PHP runtimes, create Laravel projects, serve local sites with Nginx and HTTPS, and start databases and developer tools from one desktop application.

## What LaraTool Provides

### PHP and Laravel

- Manage PHP 8.0 through 8.5 as separate 64-bit, non-thread-safe Windows runtimes.
- Run PHP FastCGI listeners on isolated loopback ports.
- Edit `php.ini`, enable extensions, and toggle Xdebug.
- Switch PHP or Node.js versions for the whole environment or for an individual project.
- Create Laravel projects through a guided Composer workflow.
- Run common Artisan actions and inspect Laravel configuration, routes, and logs.

### Node.js

- Manage Node.js 18, 20, 22, and 24 releases.
- Access `node`, `npm`, and `npx` through LaraTool-managed Windows command shims.
- Assign a Node.js version to a project through project settings.

### Local domains and HTTPS

- Serve projects through Nginx at configurable HTTP and HTTPS ports.
- Use parked project directories and `*.test` domain names.
- Generate and trust local certificates with `mkcert`.
- Synchronize local project domains with the Windows `hosts` file.

### Integrated services

- **Databases:** MariaDB, PostgreSQL, MongoDB, and Apache CouchDB
- **Caching:** Redis and Memcached
- **Search:** Meilisearch and Typesense
- **Realtime:** Laravel Reverb and Soketi
- **Object storage:** SeaweedFS with an S3-compatible interface
- **Email testing:** Mailpit

Each service can be downloaded, configured, started, stopped, and inspected from the application.

### Desktop experience

- System tray integration and global environment controls
- English and French interfaces
- Light and dark themes
- Public HTTP tunnels through Cloudflare Tunnel or Ngrok
- Quick access to projects in the browser, file explorer, editor, or terminal

## Requirements

- Windows 10 or Windows 11, 64-bit
- Node.js 20 or newer
- npm
- Internet access for downloading runtimes and services
- Administrator access may be required for local DNS and HTTPS setup

LaraTool stores downloaded binaries and application data under:

```text
%USERPROFILE%\.config\laratool\
```

## Installation

Download and run the latest Windows installer or portable build from the [GitHub Releases](https://github.com/compao/laratool/releases) page.

The application downloads the runtimes it needs and creates its local configuration during use. No Docker installation or WSL setup is required.

## Development

### 1. Clone the repository

```bat
git clone https://github.com/compao/laratool.git
cd laratool
```

### 2. Install dependencies

```bat
npm install
```

### 3. Start the desktop application

```bat
npm run electron:dev
```

This starts the Vite development server and opens LaraTool in Electron.

To work only on the Vue interface:

```bat
npm run dev
```

The Vite interface is available at `http://localhost:5173`.

## Production build

From Windows:

```bat
npm run electron:build
```

The build command:

1. Resolves or downloads the bundled runtime tools.
2. Builds the Vue application.
3. Packages the Electron application for Windows.
4. Copies the installer and portable executable into `release/`.

Build artifacts include NSIS and portable executables under `release/`.

### Refresh bundled tools

To populate or refresh `build/preinstalled/` without starting the full packaging process:

```bat
npm run preinstall:tools
```

To ignore valid cached tools and download them again:

```bat
npm run preinstall:tools -- --force
```

`npm run electron:build` also runs the preinstall preparation step automatically.

## Project structure

```text
laratool/
├── electron/          Electron main process and native Windows services
├── src/               Vue 3 interface
├── scripts/           Preinstall and Windows packaging helpers
├── build/             Application icons and packaging resources
├── .github/workflows/ Windows build and release workflows
├── README.md          Project overview
├── PROJECT.md         Architecture and service specification
└── AUDIT_REPORT.md    Technical audit and remediation notes
```

## Technology

| Area | Technology |
|---|---|
| Desktop shell | Electron 34 |
| Interface | Vue 3, Vite 6, Tailwind CSS |
| Native integration | Node.js Win32 APIs |
| Local web server | Nginx |
| PHP | PHP 8.0–8.5 FastCGI |
| Packaging | electron-builder, NSIS, portable executable |
| Automation | GitHub Actions |

## Documentation

- [`PROJECT.md`](PROJECT.md) — architecture, runtime layout, ports, and IPC design
- [`AUDIT_REPORT.md`](AUDIT_REPORT.md) — technical findings and remediation notes
- [`.github/workflows/release.yml`](.github/workflows/release.yml) — automated Windows release process

## Contributing

Contributions are welcome. Before submitting a change:

1. Keep Windows behavior and native process handling in mind.
2. Preserve existing IPC channel names and payloads unless the contract is deliberately updated.
3. Run the frontend build and the relevant packaging or runtime checks.
4. Document user-visible behavior or configuration changes.

## License

LaraTool is available under the [MIT License](package.json).
