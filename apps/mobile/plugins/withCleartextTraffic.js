const {
  withAndroidManifest,
  AndroidConfig,
  withDangerousMod,
} = require("expo/config-plugins");
const fs = require("fs");
const path = require("path");

const NETWORK_SECURITY_XML = `<?xml version="1.0" encoding="utf-8"?>
<!-- Permite HTTP (API local em LAN) no release — Expo só habilita cleartext no debug por padrão. -->
<network-security-config>
  <base-config cleartextTrafficPermitted="true" />
</network-security-config>
`;

/** Garante cleartext HTTP no Manifest de release (não só debug). */
function withCleartextTraffic(config) {
  config = withDangerousMod(config, [
    "android",
    async (cfg) => {
      const xmlDir = path.join(
        cfg.modRequest.platformProjectRoot,
        "app/src/main/res/xml"
      );
      fs.mkdirSync(xmlDir, { recursive: true });
      fs.writeFileSync(
        path.join(xmlDir, "network_security_config.xml"),
        NETWORK_SECURITY_XML,
        "utf8"
      );
      return cfg;
    },
  ]);

  config = withAndroidManifest(config, (cfg) => {
    const app = AndroidConfig.Manifest.getMainApplicationOrThrow(cfg.modResults);
    app.$["android:usesCleartextTraffic"] = "true";
    app.$["android:networkSecurityConfig"] = "@xml/network_security_config";
    return cfg;
  });

  return config;
}

module.exports = withCleartextTraffic;
