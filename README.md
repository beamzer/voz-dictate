# Voz Dictate

On-device speech-to-text with [Voz](https://desertant.com/models/voz/) by Desert Ant Labs.

- `web/` — web app (runs in Safari on iPhone, WebGPU). `npm install && npm run dev` / `npm run build`.
- `VozDictate/` + `project.yml` — native iOS app (needs Xcode 26; generate the project with `xcodegen`). Not built yet.

The Voz SDK and model are under the [Desert Ant Labs Source-Available License](https://license.desertant.com/); the model is based on NVIDIA Parakeet TDT 0.6B v3 (CC BY 4.0).
