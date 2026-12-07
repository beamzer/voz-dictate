import AVFoundation
import Observation
import Voz

@MainActor @Observable
final class Transcriber {
    enum State: Equatable {
        case idle
        case loading(Double)   // download fraction; 1 = preparing for the Neural Engine
        case ready
        case recording
        case finishing
        case failed(String)
    }

    var state: State = .idle
    var committed = ""
    var tentative = ""

    private var voz: Voz?
    private var live: LiveTranscriber?
    private let engine = AVAudioEngine()
    private var chunks: AsyncStream<[Float]>.Continuation?
    private var feedTask: Task<Void, Never>?

    /// Downloads the model on first launch (~337 MB), then loads it on-device.
    func load() async {
        guard voz == nil else { return }
        state = .loading(0)
        do {
            voz = try await Voz { progress in
                Task { @MainActor in
                    if case .loading = self.state { self.state = .loading(progress.fraction) }
                }
            }
            state = .ready
        } catch {
            state = .failed("Could not load model: \(error)")
        }
    }

    func start() async {
        guard let voz, state == .ready else { return }
        guard await AVAudioApplication.requestRecordPermission() else {
            state = .failed("Microphone access denied. Enable it in Settings.")
            return
        }
        do {
            let session = AVAudioSession.sharedInstance()
            try session.setCategory(.record, mode: .measurement)
            try session.setActive(true)

            committed = ""
            tentative = ""
            let live = voz.liveTranscriber()
            self.live = live

            // Show updates as they arrive; the stream ends after finish().
            Task {
                for await update in live.updates {
                    committed = update.committedText
                    tentative = update.tentativeText
                }
                state = .ready
            }

            // Feed audio to the transcriber in capture order.
            let (stream, continuation) = AsyncStream<[Float]>.makeStream()
            chunks = continuation
            let input = engine.inputNode
            let sampleRate = input.outputFormat(forBus: 0).sampleRate
            feedTask = Task {
                for await samples in stream {
                    await live.append(samples, sampleRate: sampleRate)
                }
            }
            Self.installTap(on: input, sending: continuation)

            engine.prepare()
            try engine.start()
            state = .recording
        } catch {
            state = .failed("Could not start recording: \(error)")
        }
    }

    func stop() async {
        guard state == .recording, let live else { return }
        state = .finishing
        engine.inputNode.removeTap(onBus: 0)
        engine.stop()
        chunks?.finish()
        await feedTask?.value
        await live.finish()
        try? AVAudioSession.sharedInstance().setActive(false)
    }

    /// Nonisolated so the tap block is not tied to the main actor: it runs on the audio thread.
    private nonisolated static func installTap(on input: AVAudioInputNode,
                                               sending continuation: AsyncStream<[Float]>.Continuation) {
        input.installTap(onBus: 0, bufferSize: 4096, format: input.outputFormat(forBus: 0)) { buffer, _ in
            guard let channel = buffer.floatChannelData?[0] else { return }
            continuation.yield(Array(UnsafeBufferPointer(start: channel, count: Int(buffer.frameLength))))
        }
    }
}
