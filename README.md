# Internxt Drive Desktop for Linux

[![DeepWiki](https://deepwiki.com/badge.svg)](https://deepwiki.com/internxt/drive-desktop-linux)

## Compatibility

Internxt Drive Desktop for Linux is currently tested and supported on Ubuntu and Debian with the file managers **Nautilus**, **Nemo**, and **Dolphin**.

The application is also available through the **.deb** and **.rpm** packages for these distributions.

We cannot guarantee full compatibility on other Linux distributions or with unsupported file managers, although the app may still work in some environments.

## Installation

Internxt Drive is available for Linux in two formats:

### .deb Package (Recommended)

Download and install the `.deb` package for full compatibility:

```bash
sudo dpkg -i internxt_2.6.0_amd64.deb
```

### Prerequisites for KDE-based distros

### KDE Wallet Configuration Guide

Our application requires the KDE key manager to be properly configured. Depending on your security needs, you can choose between two methods:

* **Method 1 (Recommended / Easy):** Uses standard symmetric encryption with a master password. It is fast, requires no additional software, and supports **automatic unlocking when you log in**.
* **Method 2 (Advanced / GPG):** Uses an OpenPGP key pair via Kleopatra for higher security, though it requires manual entry of your passphrase or PIN upon logging in.

> **Why Kleopatra?** It is the official KDE key manager, offering native integration with KDE Wallet, fewer permission conflicts, and a user-friendly setup wizard compared to generic GPG tools.
>
> For reference, Electron's secure storage API is documented here: [safe-storage](https://www.electronjs.org/docs/latest/api/safe-storage).

---

### Method 1: Standard Setup (Easy & Recommended)

This is the simplest way to set up KDE Wallet and allows seamless automatic unlocking upon system login.

#### Step 1: Open KDE Wallet Settings
1. Open **System Settings**.
2. Navigate to **KDE Wallet** (or search for *Wallet* in the search bar).
3. Ensure **Enable the KDE wallet subsystem** is checked.

#### Step 2: Create a New Wallet
1. Under **Automatic Wallet Selection**, click **Create New Wallet...**
2. Enter a name for your wallet (e.g., `kdewallet`).
3. Select **Blowfish encryption** (standard password) and click **Next**.
4. Enter and confirm your **Master Password**.
   > **Note:** If you set this password to match your Linux user login password, the wallet will unlock automatically when you sign in!
5. Click **Finish**.

---

### Method 2: GPG Key Setup (Advanced)

Use this method if you prefer asymmetric GPG encryption managed via external key managers.

#### Step 1: Install Kleopatra
Install **Kleopatra**, which will be used to generate your GPG encryption key:

```bash
sudo apt update && sudo apt install kleopatra
```

#### Step 2: Generate a GPG Key Pair
1. Open **Kleopatra** and click **New Key Pair** (or **File > New Key Pair**).
2. Select **Create a personal OpenPGP key pair**.
3. Enter your **Name** and **Email Address**.
4. Click **Create** (or **Finish**) to complete the setup.

#### Step 3: Configure KDE Wallet for GPG
1. Open **System Settings** and search for **KDE Wallet**.
2. Under **Automatic Wallet Selection**, click **Create New Wallet...**
3. Select **Use GPG encryption for added security** and click **Next**.
4. Choose the GPG key you created earlier in Kleopatra and click **Finish**.

---


### AppImage

Alternatively, you can use the AppImage format:

```bash
chmod +x Internxt-2.6.0.AppImage
./Internxt-2.6.0.AppImage
```

#### ⚠️ Important Note about AppImage and SSO Login:

Due to technical limitations of the AppImage format, the new SSO login flow is only supported when using Chrome. The .deb version does not have this restriction and remains fully compatible with all browsers.

For the best experience with SSO authentication, we recommend using the .deb package installation method.

## Development

To build and run the app from source, follow [Running the App in Development](docs/running-the-app-in-development.md). It covers setup, login configuration, running the app, and fixes for common errors.

## Packaging for Production

To package apps for the local platform:

```bash
npm run package
```

This builds the Electron app and `dist/fuse-daemon`, bundles the daemon as an application resource, and writes the AppImage, `.deb`, and `.rpm` artifacts to `build/`. The installed app does not need Go, but still needs the host FUSE device and runtime tools. The current `.deb` configuration does not explicitly declare `fuse3`, so install it on the target Ubuntu system as well.

Building the `.rpm` package requires `rpmbuild`. On Ubuntu or Debian, install the `rpm` package before running the packaging command:

```bash
sudo apt-get install rpm
```

### Official Release Build (CI Container)

The official release pipeline builds and publishes artifacts inside a pinned container image (`Dockerfile.release`) to reduce host drift.

Current release flow:

1. Build container image from `ubuntu:24.04`.
2. Run `npm ci` and `npm run publish` inside the container.
3. Upload generated artifacts (`.deb`, `.rpm`, `.AppImage`) plus build metadata.
4. Run smoke tests on the generated `.deb` without rebuilding it.

### Smoke Test Strategy

The release workflow includes a smoke test job that:

1. Downloads the previously built `.deb` artifact.
2. Installs runtime dependencies for Linux GUI startup checks.
3. Installs the package and verifies `/opt/Internxt/internxt` exists.
4. Launches the binary in headless mode (`xvfb-run`) and checks startup.
