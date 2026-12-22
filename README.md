# Voice Type

**Stop typing. Start talking.**
Free, private, unlimited voice dictation for **Web** and **Windows Desktop**, built with zero own servers, custom shortcuts (**Hold to Talk**, **Toggle**, **Lock Mode**), nearby app context, custom vocabulary, selection-aware **Edit Mode**, **Groq** default / OpenAI-compatible / local models, and a live **Today's Words Used Dashboard**.

---

## Project Structure

- `vercel.json` & `.vercelignore` — Zero-config Vercel deployment (`framework: null`, `outputDirectory: "web"`) ignoring desktop/Mac native files
- `index.html` — Root redirect for GitHub Pages (`./web/index.html`)
- `web/` — Live Browser Studio, Today's Dashboard & Android Full-Screen PWA (`index.html`, `standalone.html`, `manifest.webmanifest`, `sw.js`, `css/voice-type.css`, `js/voice-type.js`, `downloads/Voice-type-Windows-Setup.ps1`)
- `desktop/` — Windows Desktop Tray App (`voice_type_desktop.py`, `Start-VoiceType.bat`, `settings.py`, `build.ps1`, `install.ps1`, `requirements.txt`)
- `Sources/`, `Makefile`, `Info.plist`, `VoiceType.entitlements`, `Resources/` — Native macOS Swift app & shared editorial assets
- `.github/workflows/build-releases.yml` — Automated Windows `.exe` & macOS `.app` release builds on GitHub

---

## 1. Run Web Studio & Android App (Zero Install)

```powershell
python -m http.server 3030 --directory web
```

Open **http://localhost:3030** (or your Vercel URL) in Chrome/Edge:
- **Android Mobile:** Tap **📱 Android App → Install Android App** (or Chrome `⋮ → Install app`) to run full-screen on Android.

- **Unlimited Daily Voice Typing:** Continuous Web Speech API stream with zero daily word caps.
- **Today's Words Dashboard:** Real-time Today's Voice Words, Sessions Today, All-Time Words, Time Saved, and 7-Day Bar Chart.
- **Shortcut Modes:** Hold to Talk, Toggle (`Ctrl+Shift+Space`), and Lock Mode (`Ctrl+Alt+Space`).
- **Context & Custom Vocabulary:** Set Nearby App Context (`General`, `Email`, `Code / IDE`, `Chat`) and custom project terms/names.
- **Selection-Aware Edit Mode:** Highlight text and say or type commands like *"make this shorter"* or *"turn this into bullets"*.
- **Zero-Data Ephemeral Mode:** Toggle in Settings to keep everything in memory only and store nothing after closing the tab.

---

## 2. Run on Windows Desktop (`Start-VoiceType.bat`)

Double-click `desktop\Start-VoiceType.bat` (auto-creates `.venv`, installs dependencies, and starts **Voice-type**), or run manually:

```powershell
cd desktop
pip install -r requirements.txt
python voice_type_desktop.py
```

## 3. Build on macOS 13+

```bash
make app
```

- Includes a built-in **Dashboard** tab tracking `Today's Voice Words`, `Sessions Today`, `All-Time Voice Words`, and daily history in `%LOCALAPPDATA%\VoiceType\voice_stats.json`.
- Supports system-wide shortcuts (`Ctrl+Shift+Space`, `Ctrl+Alt+Space`, `Ctrl+Alt+V`) using Groq (`whisper-large-v3` & `openai/gpt-oss-20b`), OpenAI-compatible APIs, or local Whisper / Ollama models.

### Build Standalone Windows `.exe` (Optional)

```powershell
pip install pyinstaller
powershell -ExecutionPolicy Bypass -File desktop\build.ps1 -SelfTest
```

Outputs `desktop\dist\VoiceType-Windows.exe`.

---

## License

See [LICENSE](LICENSE) and [ThirdPartyNotices.md](ThirdPartyNotices.md).
