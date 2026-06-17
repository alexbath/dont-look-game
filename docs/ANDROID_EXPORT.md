# Android Export — Do Not See Me

Steps to export an APK/AAB from Godot 4.6+.

## Prerequisites

1. **Godot export templates** — Editor → Manage Export Templates → Download (match your Godot version)
2. **JDK 17+** — install and set `JAVA_HOME`
3. **Android SDK** — via Android Studio SDK Manager or Godot Editor → Editor Settings → Export → Android:
   - Android SDK Path
   - Android NDK Path (if prompted)
   - Debug keystore (Godot can generate for debug builds)

## Project settings (already configured)

| Setting | Value |
|---------|--------|
| Package name | `com.studio.donotseeme` |
| App name | Do Not See Me |
| Orientation | Portrait |
| Min SDK | 24 |
| Target SDK | 34 |
| Export preset | `export_presets.cfg` → **Android** |

## Export steps

1. Open project in Godot
2. **Project → Export…**
3. Select **Android** preset
4. For first debug build: use default debug keystore
5. Export path: `export/DoNotSeeMe.apk`
6. Click **Export Project**

## Release build (Play Store)

1. Create a release keystore (keep backup — loss = cannot update app)
2. In Export → Android → Keystore, point to release keystore
3. Prefer **Gradle Build** + **AAB** format for Play Console upload
4. Bump `version/code` and `version/name` in export preset each release

## Device smoke test checklist

- [ ] Level select scrolls on phone
- [ ] Swipe moves one tile
- [ ] D-pad + REWIND buttons reachable (thumb zones)
- [ ] Sight cones readable at 4× room scale
- [ ] Audio plays (move, rewind, collapse)
- [ ] Save unlock persists after app restart

## Troubleshooting

| Issue | Fix |
|-------|-----|
| Export templates missing | Re-download templates matching Godot version |
| JDK not found | Set `JAVA_HOME`, restart Godot |
| SDK licenses | Run `sdkmanager --licenses` in Android SDK cmdline-tools |
| Black screen on device | Check portrait lock + main scene `scenes/main.tscn` |

Log export steps and device results in `docs/PROGRESS.md` after first successful APK.
