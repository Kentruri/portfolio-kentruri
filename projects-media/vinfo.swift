import AVFoundation
let a = AVURLAsset(url: URL(fileURLWithPath: CommandLine.arguments[1]))
let sem = DispatchSemaphore(value: 0)
Task {
  let d = try await a.load(.duration)
  let t = try await a.loadTracks(withMediaType: .video).first!
  let r = try await t.load(.estimatedDataRate)
  let fr = try await t.load(.nominalFrameRate)
  let s = try await t.load(.naturalSize)
  print(String(format: "%.1f s, %.0fx%.0f, %.1f fps, %.2f Mbps", d.seconds, s.width, s.height, fr, r / 1e6))
  sem.signal()
}
sem.wait()
