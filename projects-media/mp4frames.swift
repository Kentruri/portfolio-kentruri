// Dumps an MP4's frames as JPEGs plus times.json (the cast.cjs format), so other encoders can use them.
// Usage: mp4frames <in.mp4> <outDir>
import AVFoundation
import CoreImage
import Foundation
let a = CommandLine.arguments
let asset = AVURLAsset(url: URL(fileURLWithPath: a[1]))
let dir = URL(fileURLWithPath: a[2])
try? FileManager.default.removeItem(at: dir)
try FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
let sem = DispatchSemaphore(value: 0)
var track: AVAssetTrack?
Task { track = try? await asset.loadTracks(withMediaType: .video).first; sem.signal() }
sem.wait()
let reader = try AVAssetReader(asset: asset)
let ro = AVAssetReaderTrackOutput(track: track!, outputSettings: [kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_32BGRA])
reader.add(ro)
reader.startReading()
let ci = CIContext()
let cs = CGColorSpace(name: CGColorSpace.sRGB)!
var times: [[String: Any]] = []
var n = 0
while let s = ro.copyNextSampleBuffer() {
    guard let pb = CMSampleBufferGetImageBuffer(s) else { continue }
    n += 1
    let name = String(format: "%06d.jpg", n)
    let img = CIImage(cvPixelBuffer: pb)
    try ci.writeJPEGRepresentation(of: img, to: dir.appendingPathComponent(name), colorSpace: cs, options: [kCGImageDestinationLossyCompressionQuality as CIImageRepresentationOption: 0.93])
    times.append(["file": name, "t": CMSampleBufferGetPresentationTimeStamp(s).seconds])
}
try JSONSerialization.data(withJSONObject: times).write(to: dir.appendingPathComponent("times.json"))
print("frames", n)
