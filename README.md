# Voz Dictate

On-device speech-to-text for iPhone, built on the [Voz](https://desertant.com/models/voz/) speech recognition model by [Desert Ant Labs](https://desertant.com/).

**Open the web app: https://beamzer.github.io/voz-dictate/**

<img src="docs/icon.png" width="90" alt="Voz Dictate app icon"> &nbsp; <img src="docs/screenshot-app.png" width="300" alt="Voz Dictate transcribing Dutch speech">

<sub>Screenshot taken in Chrome on an Intel Mac without GPU acceleration; on an iPhone transcription is much faster.</sub>

## What it does

- Record speech and get a transcript, or transcribe an audio file (for example a `.m4a` from Voice Memos).
- Everything runs on the device: the audio is never uploaded.
- 25 European languages, including Dutch and English. Voz doesn't detect the language; speech in an unsupported language produces wrong text rather than an error.

## Install as an app (PWA)

Voz Dictate is a Progressive Web App:

1. Open https://beamzer.github.io/voz-dictate/ in Safari on your iPhone.
2. Tap the share icon, then **Add to Home Screen**.
3. Open it from the home screen once while online. It downloads the model (~409 MB) one time.

After that it opens full-screen like a regular app and works without an internet connection: the app is cached by a service worker and the model by the Voz SDK.

## The model

[Voz](https://desertant.com/models/voz/) is NVIDIA's Parakeet TDT 0.6B v3, converted by Desert Ant Labs to run on phones and in the browser ([weights on Hugging Face](https://huggingface.co/desert-ant-labs/voz), [SDK on GitHub](https://github.com/Desert-Ant-Labs/desert-ant-core)). In the browser it runs on WebGPU through ONNX Runtime and needs Safari 26 or later.

## Project layout

- `web/`: the web app (Vite). `npm install`, then `npm run dev` for a local HTTPS dev server or `npm run build` to build into `web/dist`.
- `VozDictate/` + `project.yml`: a native iOS app using the Voz Swift SDK with live transcription. Needs Xcode 26; generate the project with `xcodegen`. Not built yet.

## Deploying

GitHub Pages serves the `gh-pages` branch, which holds the contents of `web/dist`:

```sh
cd web && npm run build && touch dist/.nojekyll
cd dist && git init -b gh-pages && git add -A && git commit -m "Deploy"
git push -f git@github.com:beamzer/voz-dictate.git gh-pages
rm -rf .git
```

## License

The Voz SDK and model are under the [Desert Ant Labs Source-Available License](https://license.desertant.com/): free for most apps, with a commercial license required at scale. The model is based on [NVIDIA Parakeet TDT 0.6B v3](https://huggingface.co/nvidia/parakeet-tdt-0.6b-v3) (CC BY 4.0).
