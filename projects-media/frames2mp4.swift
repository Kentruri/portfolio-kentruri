// Turns screencast JPEG frames (node-tools/cast.cjs: times.json plus 000001.jpg...)
// into a constant-rate H.264 MP4 for the web. Each output frame shows the latest
// captured frame at that moment, so still stretches hold and motion keeps its
// real timing.
// Usage: frames2mp4 <framesDir> <out.mp4> [fps=30] [bitsPerSecond=5000000] [startSec=0] [endSec=last frame + 0.4] [outWidth=frame width]
// (pass - for startSec or endSec to keep the default)
import AVFoundation
import CoreGraphics
import Foundation
import ImageIO

struct Frame: Decodable { let file: String; let t: Double }
let a = CommandLine.arguments
guard a.count >= 3 else { print("usage: frames2mp4 <framesDir> <out.mp4> [fps] [bps] [startSec] [endSec]"); exit(2) }
let dir = URL(fileURLWithPath: a[1])
let outURL = URL(fileURLWithPath: a[2])
let fps = a.count > 3 ? Int32(a[3])! : 30
let bitrate = a.count > 4 ? Int(a[4])! : 5_000_000
var frames = try JSONDecoder().decode([Frame].self, from: Data(contentsOf: dir.appendingPathComponent("times.json")))
frames.sort { $0.t < $1.t }
guard let first = frames.first else { print("no frames"); exit(1) }
let t0 = first.t
let start = a.count > 5 && a[5] != "-" ? Double(a[5])! : 0
let end = a.count > 6 && a[6] != "-" ? Double(a[6])! : (frames.last!.t - t0 + 0.4)

func load(_ name: String) -> CGImage? {
    guard let src = CGImageSourceCreateWithURL(dir.appendingPathComponent(name) as CFURL, nil) else { return nil }
    return CGImageSourceCreateImageAtIndex(src, 0, nil)
}
guard let img0 = load(first.file) else { print("bad first frame"); exit(1) }
let outW = a.count > 7 ? Int(a[7])! : img0.width
let scale = Double(outW) / Double(img0.width)
let W = outW & ~1
let H = Int((Double(img0.height) * scale).rounded()) & ~1
try? FileManager.default.removeItem(at: outURL)
let writer = try AVAssetWriter(outputURL: outURL, fileType: .mp4)
let input = AVAssetWriterInput(mediaType: .video, outputSettings: [
    AVVideoCodecKey: AVVideoCodecType.h264,
    AVVideoWidthKey: W,
    AVVideoHeightKey: H,
    AVVideoColorPropertiesKey: [
        AVVideoColorPrimariesKey: AVVideoColorPrimaries_ITU_R_709_2,
        AVVideoTransferFunctionKey: AVVideoTransferFunction_ITU_R_709_2,
        AVVideoYCbCrMatrixKey: AVVideoYCbCrMatrix_ITU_R_709_2,
    ],
    AVVideoCompressionPropertiesKey: [
        AVVideoAverageBitRateKey: bitrate,
        AVVideoProfileLevelKey: AVVideoProfileLevelH264HighAutoLevel,
        AVVideoMaxKeyFrameIntervalKey: Int(fps) * 2,
    ],
])
input.expectsMediaDataInRealTime = false
let adaptor = AVAssetWriterInputPixelBufferAdaptor(assetWriterInput: input, sourcePixelBufferAttributes: [
    kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_32BGRA,
    kCVPixelBufferWidthKey as String: W,
    kCVPixelBufferHeightKey as String: H,
])
writer.add(input)
writer.shouldOptimizeForNetworkUse = true
writer.startWriting()
writer.startSession(atSourceTime: .zero)

let srgb = CGColorSpace(name: CGColorSpace.sRGB)!
func buffer(_ img: CGImage) -> CVPixelBuffer? {
    var pb: CVPixelBuffer?
    CVPixelBufferPoolCreatePixelBuffer(nil, adaptor.pixelBufferPool!, &pb)
    guard let p = pb else { return nil }
    CVPixelBufferLockBaseAddress(p, [])
    let ctx = CGContext(data: CVPixelBufferGetBaseAddress(p), width: W, height: H, bitsPerComponent: 8,
                        bytesPerRow: CVPixelBufferGetBytesPerRow(p), space: srgb,
                        bitmapInfo: CGImageAlphaInfo.premultipliedFirst.rawValue | CGBitmapInfo.byteOrder32Little.rawValue)
    ctx?.setFillColor(gray: 1, alpha: 1)
    ctx?.fill(CGRect(x: 0, y: 0, width: W, height: H))
    // top-left aligned; scaled by the requested width with high quality resampling
    ctx?.interpolationQuality = .high
    let w = Double(img.width) * scale, h = Double(img.height) * scale
    ctx?.draw(img, in: CGRect(x: 0, y: Double(H) - h, width: w, height: h))
    CVPixelBufferUnlockBaseAddress(p, [])
    return p
}

let total = max(1, Int(((end - start) * Double(fps)).rounded()))
var k = 0
var shown = -1
var current: CVPixelBuffer?
for i in 0..<total {
    let t = start + Double(i) / Double(fps)
    while k + 1 < frames.count && frames[k + 1].t - t0 <= t { k += 1 }
    if k != shown, let img = load(frames[k].file) {
        current = buffer(img)
        shown = k
    }
    guard let pb = current else { continue }
    while !input.isReadyForMoreMediaData { usleep(2000) }
    adaptor.append(pb, withPresentationTime: CMTime(value: CMTimeValue(i), timescale: fps))
}
input.markAsFinished()
let sem = DispatchSemaphore(value: 0)
writer.finishWriting { sem.signal() }
sem.wait()
print(writer.status == .completed ? "ok \(W)x\(H) \(total) frames, \(String(format: "%.1f", Double(total) / Double(fps))) s" : "failed \(String(describing: writer.error))")
