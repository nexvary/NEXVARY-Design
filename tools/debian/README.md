# NEXVARY Design on Debian

RC.4 supports Debian 12 and 13 on amd64 and arm64. Local installation defaults to Full, Arabic and the signature appearance. The existing bundle launchers and compatibility profiles remain available.

After the approved release assets are published, download the versioned bootstrap from GitHub Releases. Confirm the bootstrap against the independently supplied SHA-256 before running it. If curl is already available, the one-command form is:

```bash
bootstrap=$(mktemp) && curl -fsSL --proto '=https' --proto-redir '=https' https://github.com/nexvary/NEXVARY-Design/releases/download/v1.0.0-rc.4/install-debian.sh -o "$bootstrap" && bash "$bootstrap"
```

The bootstrap itself checks and installs curl when launched from a saved file. Use `--dry-run` for the dependency plan or `--yes` for noninteractive execution. Available options include `--template full|minimal|custom`, `--locale ar|en`, `--theme signature|light|dark|system|command`, `--modules charts,clock`, and `--target PATH`. Missing Debian packages need root or sudo. Prefer running as the application owner so the app, npm cache and isolated runtime belong to that account.

Existing compatible Node.js and npm are reused. Otherwise Node.js 22 LTS and its npm are downloaded to the user's data directory and checked against architecture-specific pinned checksums. This leaves distribution packages, shell profiles and other applications untouched. The installed `debian-start.sh` and `debian-stop.sh` reuse the recorded runtime. Logs are under `${XDG_STATE_HOME:-$HOME/.local/state}/nexvary-design`. A repeated successful install reuses the build and preview if the original options are supplied. Use a new target for a different version or configuration.

## Server mode

Use `--mode server --domain design.example.com --tls-cert /etc/path/fullchain.pem --tls-key /etc/path/privkey.pem --auth-file /etc/nginx/design.htpasswd --approve-server` on a Debian systemd host. Set DNS and obtain a valid certificate for the hostname first. Supply a populated password file readable by nginx's `www-data` user. A separate nginx HTTPS site protects the complete demo with HTTP Basic authentication. A dedicated unprivileged systemd service binds the application to loopback. Use `--port` to choose an unused backend port. Certificate issuance, certificate renewal and DNS remain under the server owner's management. Use `--dry-run` to inspect the settings before approval.

The deployment creates only the hostname's dedicated unit and nginx site. It rejects occupied service/site paths and uses the existing nginx listener. If nginx was already installed but inactive, start it after reviewing its existing sites. Local installation has no nginx dependency. Server mode does not modify the firewall. The owner should install the app in a location readable by the service user, using paths without spaces for server mode.

## Release preparation

Build the checked candidate and package it as `NEXVARY-Design-v1.0.0-rc.4-Full-Installer.zip`. Run `bash scripts/sign-debian-distribution.sh ZIP OWNER_ED25519_KEY OUTPUT_DIRECTORY` using the established owner-controlled signing key. The output contains the pinned bootstrap, archive, SHA-256 manifest, detached Ed25519 signature, public key and bootstrap SHA-256. Authenticate the public key fingerprint and the bootstrap hash independently. The public bootstrap embeds the signing key's public half. `--source` with `--public-key` supports verification of isolated signed test distributions. The bootstrap checks the signature and archive checksum before extraction or application execution.

Attach the prepared assets to the approved GitHub Release tagged `v1.0.0-rc.4`. The stable asset URL is versioned. A future `install.nexvary.com/design` alias can point to the same approved asset. CI uses ephemeral fixture keys for qualification. Release signing and publication require owner approval.
