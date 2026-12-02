# Running the App in Development

Everything needed to build and run the project while developing.

## 1. Prerequisites

Ubuntu packages (`python3-nautilus` is what makes the sync status icons show up in Nautilus):

```bash
sudo apt update
sudo apt install git curl ca-certificates build-essential python3 pkg-config fuse3 python3-nautilus
```

Node.js 24 (≥ 24.18.0) through [NVM](https://github.com/nvm-sh/nvm#installing-and-updating):

```bash
nvm install 24
nvm use 24
```

The root project declares npm 10 and the core submodule declares npm ≥ 11.16. npm 11 works for both: the root install only prints an `EBADENGINE` warning.

Go ≥ 1.26.1, needed because `npm start` builds the FUSE daemon. Follow the [Go installation instructions](../packages/fuse-daemon/README.md#installing-go), then check:

```bash
go version
ls -l /dev/fuse   # if missing: sudo modprobe fuse
```

## 2. Install

```bash
git clone https://github.com/internxt/drive-desktop-linux.git
cd drive-desktop-linux
git submodule update --init --recursive
npm --prefix packages/core ci
npm run build:core
npm ci
cp .env.example .env
```

`build:core` compiles the [core package](https://github.com/internxt/drive-desktop-core) and packs it into the `packages/core/internxt-drive-desktop-core-<version>.tgz` that the root `package.json` installs. That file is not committed, so it has to be built locally.

Fill in `.env` with the development values (ask the team for them).

## 3. Set up login

Login finishes through an `internxt://` link opened by the browser, so that link has to reach the dev app.

Create `enable-sso.sh` in the project root (it is git-ignored), replacing the path:

```bash
#!/bin/bash
export NVM_DIR="$HOME/.nvm"
[ -s "$NVM_DIR/nvm.sh" ] && \. "$NVM_DIR/nvm.sh"

cd "/your-project-path/drive-desktop-linux/" || exit 1
nvm use 24
npm run start:main -- "$@"
```

Create `~/.local/share/applications/internxt-protocol.desktop`, with the same path:

```ini
[Desktop Entry]
Type=Application
Name=Internxt Desktop (Dev)
Exec=/your-project-path/drive-desktop-linux/enable-sso.sh %u
Icon=internxt
Terminal=false
MimeType=x-scheme-handler/internxt;
```

Register it:

```bash
chmod +x enable-sso.sh
chmod 644 ~/.local/share/applications/internxt-protocol.desktop
xdg-mime default internxt-protocol.desktop x-scheme-handler/internxt
update-desktop-database ~/.local/share/applications
gio mime x-scheme-handler/internxt   # should print internxt-protocol.desktop
```

## 4. Run

```bash
npm start
```

This builds the FUSE daemon, starts the renderer dev server and launches Electron.

## After pulling changes

If `packages/core` changed (shows up as modified in `git status` after a pull), sync and rebuild it before installing:

```bash
git submodule update --init --recursive
npm --prefix packages/core ci
npm run build:core
npm ci
```

To skip this step in the future: `git config submodule.recurse true`.

## Troubleshooting

### `npm install` fails with `ENOENT ... internxt-drive-desktop-core-<version>.tgz`

The core tarball for the version in the root `package.json` doesn't exist. Either the submodule is on a different commit than the one this branch expects, or the tarball was never built. Run the commands in [After pulling changes](#after-pulling-changes).

To check: `git submodule status` shows a leading `+` when the submodule is on the wrong commit, and the version in `packages/core/package.json` has to match the `.tgz` name in the root `package.json`.

### After logging in, a second app opens and the dev app stays on the login screen

The `internxt://` link is being handled by a packaged build instead of the dev app. Running a packaged build (for example the `.AppImage` from `build/`) registers itself as the handler, replacing `internxt-protocol.desktop`.

```bash
gio mime x-scheme-handler/internxt                                  # check who handles it
xdg-mime default internxt-protocol.desktop x-scheme-handler/internxt # point it back to dev
```

Quit both apps and run `npm start` again. Repeat after running a packaged build.

### The login link doesn't open the dev app, or Electron exits with a `chrome-sandbox` error

```
The SUID sandbox helper binary was found, but is not configured correctly.
You need to make sure that node_modules/electron/dist/chrome-sandbox is owned by root and has mode 4755.
```

Fix the sandbox helper permissions from the project root:

```bash
sudo chown root:root node_modules/electron/dist/chrome-sandbox
sudo chmod 4755 node_modules/electron/dist/chrome-sandbox
```

Repeat after reinstalling dependencies, since `node_modules/electron` gets recreated with your user as owner.
