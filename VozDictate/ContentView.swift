import SwiftUI

struct ContentView: View {
    @State private var transcriber = Transcriber()

    var body: some View {
        VStack(spacing: 20) {
            ScrollView {
                (Text(transcriber.committed) + Text(" " + transcriber.tentative).foregroundStyle(.secondary))
                    .font(.title3)
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .textSelection(.enabled)
                    .padding()
            }

            status
                .font(.footnote)
                .foregroundStyle(.secondary)
                .multilineTextAlignment(.center)

            Button {
                Task {
                    if transcriber.state == .recording { await transcriber.stop() }
                    else { await transcriber.start() }
                }
            } label: {
                Image(systemName: transcriber.state == .recording ? "stop.circle.fill" : "mic.circle.fill")
                    .font(.system(size: 72))
                    .foregroundStyle(transcriber.state == .recording ? .red : .accentColor)
            }
            .disabled(transcriber.state != .ready && transcriber.state != .recording)
        }
        .padding()
        .task { await transcriber.load() }
    }

    @ViewBuilder private var status: some View {
        switch transcriber.state {
        case .idle: Text(" ")
        case .loading(let fraction) where fraction < 1:
            ProgressView("Downloading model…", value: fraction)
        case .loading:
            ProgressView("Preparing model for the Neural Engine (first launch can take ~30 s)…")
        case .ready: Text("Tap to dictate. Speech stays on this iPhone.")
        case .recording: Text("Listening…")
        case .finishing: Text("Finishing…")
        case .failed(let message): Text(message).foregroundStyle(.red)
        }
    }
}
