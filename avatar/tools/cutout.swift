import Vision
import CoreImage
import CoreImage.CIFilterBuiltins
import Foundation

let inURL = URL(fileURLWithPath: CommandLine.arguments[1])
let outURL = URL(fileURLWithPath: CommandLine.arguments[2])
guard let ci = CIImage(contentsOf: inURL) else { print("cannot read"); exit(1) }
let handler = VNImageRequestHandler(ciImage: ci)
let req = VNGenerateForegroundInstanceMaskRequest()
try handler.perform([req])
guard let res = req.results?.first else { print("no foreground"); exit(1) }
let w = Int(ci.extent.width), h = Int(ci.extent.height)
var best: Int? = nil
var bestScore = -1.0
for inst in res.allInstances {
    let buf = try res.generateScaledMaskForImage(forInstances: IndexSet(integer: inst), from: handler)
    CVPixelBufferLockBaseAddress(buf, .readOnly)
    let bw = CVPixelBufferGetWidth(buf), bh = CVPixelBufferGetHeight(buf)
    let rowBytes = CVPixelBufferGetBytesPerRow(buf)
    let base = CVPixelBufferGetBaseAddress(buf)!.assumingMemoryBound(to: Float32.self)
    var area = 0.0, cx = 0.0, cy = 0.0
    for y in stride(from: 0, to: bh, by: 2) {
        let row = base.advanced(by: y * rowBytes / 4)
        for x in stride(from: 0, to: bw, by: 2) {
            let v = Double(row[x])
            if v > 0.5 { area += 1; cx += Double(x); cy += Double(y) }
        }
    }
    CVPixelBufferUnlockBaseAddress(buf, .readOnly)
    if area == 0 { continue }
    cx /= area; cy /= area
    let dx = cx / Double(bw) - 0.5, dy = cy / Double(bh) - 0.45
    let score = area * (1.0 - min(1.0, (dx*dx + dy*dy) * 4))
    print("instance \(inst): area \(Int(area)) centroid \(Int(cx)),\(Int(cy)) score \(Int(score))")
    if score > bestScore { bestScore = score; best = inst }
}
guard let pick = best else { print("no instance"); exit(1) }
print("picked \(pick) of \(w)x\(h)")
let masked = try res.generateMaskedImage(ofInstances: IndexSet(integer: pick), from: handler, croppedToInstancesExtent: false)
let outCI = CIImage(cvPixelBuffer: masked)
let ctx = CIContext()
try ctx.writePNGRepresentation(of: outCI, to: outURL, format: .RGBA8, colorSpace: CGColorSpace(name: CGColorSpace.sRGB)!)
print("ok")
