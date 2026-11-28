// Re-encodes an H.264 movie at a new width and bitrate (high quality scaling, same timing).
// Usage: scalemp4 <in.mp4> <out.mp4> <width> <bitsPerSecond>
import AVFoundation
import CoreImage
import Foundation

let a = CommandLine.arguments
let inURL = URL(fileURLWithPath: a[1]), outURL = URL(fileURLWithPath: a[2])
let outW = Int(a[3])!, bitrate = Int(a[4])!
try? FileManager.default.removeItem(at: outURL)
let asset = AVURLAsset(url: inURL)
let sem = DispatchSemaphore(value: 0)
var track: AVAssetTrack?
Task { track = try? await asset.loadTracks(withMediaType: .video).first; sem.signal() }
sem.wait()
guard let tr = track else { print("no video"); exit(1) }
let size = tr.naturalSize
let scale = Double(outW) / Double(size.width)
let W = outW & ~1, H = Int((Double(size.height) * scale).rounded()) & ~1
let reader = try AVAssetReader(asset: asset)
let ro = AVAssetReaderTrackOutput(track: tr, outputSettings: [kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_32BGRA])
reader.add(ro)
let writer = try AVAssetWriter(outputURL: outURL, fileType: .mp4)
let input = AVAssetWriterInput(mediaType: .video, outputSettings: [
    AVVideoCodecKey: AVVideoCodecType.h264, AVVideoWidthKey: W, AVVideoHeightKey: H,
    AVVideoCompressionPropertiesKey: [AVVideoAverageBitRateKey: bitrate, AVVideoProfileLevelKey: AVVideoProfileLevelH264HighAutoLevel, AVVideoMaxKeyFrameIntervalKey: 60],
])
input.expectsMediaDataInRealTime = false
let adaptor = AVAssetWriterInputPixelBufferAdaptor(assetWriterInput: input, sourcePixelBufferAttributes: [
    kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_32BGRA, kCVPixelBufferWidthKey as String: W, kCVPixelBufferHeightKey as String: H])
writer.add(input)
writer.shouldOptimizeForNetworkUse = true
reader.startReading(); writer.startWriting(); writer.startSession(atSourceTime: .zero)
let ci = CIContext(options: [.useSoftwareRenderer: false])
let filter = CIFilter(name: "CILanczosScaleTransform")!
while let sample = ro.copyNextSampleBuffer() {
    guard let pb = CMSampleBufferGetImageBuffer(sample) else { continue }
    let t = CMSampleBufferGetPresentationTimeStamp(sample)
    filter.setValue(CIImage(cvPixelBuffer: pb), forKey: kCIInputImageKey)
    filter.setValue(scale, forKey: kCIInputScaleKey)
    filter.setValue(1.0, forKey: kCIInputAspectRatioKey)
    var out: CVPixelBuffer?
    CVPixelBufferPoolCreatePixelBuffer(nil, adaptor.pixelBufferPool!, &out)
    guard let o = out, let img = filter.outputImage else { continue }
    ci.render(img, to: o, bounds: CGRect(x: 0, y: 0, width: W, height: H), colorSpace: CGColorSpace(name: CGColorSpace.sRGB))
    while !input.isReadyForMoreMediaData { usleep(2000) }
    adaptor.append(o, withPresentationTime: t)
}
input.markAsFinished()
writer.finishWriting { sem.signal() }
sem.wait()
print(writer.status == .completed ? "ok \(W)x\(H)" : "failed \(String(describing: writer.error))")
