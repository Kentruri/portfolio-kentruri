// Face landmarks with Apple Vision, printed as JSON in image pixels (origin top left).
// Build: xcrun swiftc -O landmarks.swift -o landmarks
// Run:   ./landmarks avatar/kevin-avatar-pad.png > rig-landmarks.json
import CoreImage
import Foundation
import Vision

let url = URL(fileURLWithPath: CommandLine.arguments[1])
guard let ci = CIImage(contentsOf: url) else {
    FileHandle.standardError.write("cannot read image\n".data(using: .utf8)!)
    exit(1)
}
let w = ci.extent.width
let h = ci.extent.height
let handler = VNImageRequestHandler(ciImage: ci)
let req = VNDetectFaceLandmarksRequest()
try handler.perform([req])
guard let face = req.results?.first, let lm = face.landmarks else {
    FileHandle.standardError.write("no face found\n".data(using: .utf8)!)
    exit(1)
}

func pts(_ r: VNFaceLandmarkRegion2D?) -> [[Double]] {
    guard let r = r else { return [] }
    return r.pointsInImage(imageSize: CGSize(width: w, height: h)).map { [Double($0.x), Double(h - $0.y)] }
}

let bb = face.boundingBox
var out: [String: Any] = [
    "size": [Double(w), Double(h)],
    "bbox": [Double(bb.minX * w), Double((1 - bb.maxY) * h), Double(bb.width * w), Double(bb.height * h)],
    "leftEye": pts(lm.leftEye),
    "rightEye": pts(lm.rightEye),
    "leftPupil": pts(lm.leftPupil),
    "rightPupil": pts(lm.rightPupil),
    "leftEyebrow": pts(lm.leftEyebrow),
    "rightEyebrow": pts(lm.rightEyebrow),
    "nose": pts(lm.nose),
    "noseCrest": pts(lm.noseCrest),
    "medianLine": pts(lm.medianLine),
    "outerLips": pts(lm.outerLips),
    "innerLips": pts(lm.innerLips),
    "faceContour": pts(lm.faceContour),
]
if let yaw = face.yaw { out["yaw"] = yaw.doubleValue }
if let roll = face.roll { out["roll"] = roll.doubleValue }
let data = try JSONSerialization.data(withJSONObject: out, options: [.prettyPrinted, .sortedKeys])
print(String(data: data, encoding: .utf8)!)
