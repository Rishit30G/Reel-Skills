// per jpg: pitch, yaw, eye openness, pupil height inside the eye (0 bottom .. 1 top)   (largest face)
import Vision; import Foundation
let dir = CommandLine.arguments[1]; let a = Int(CommandLine.arguments[2])!, b = Int(CommandLine.arguments[3])!, step = Int(CommandLine.arguments[4])!
func pts(_ r: VNFaceLandmarkRegion2D?) -> [CGPoint] { r?.normalizedPoints ?? [] }
func box(_ p: [CGPoint]) -> (CGFloat, CGFloat, CGFloat, CGFloat) { let xs = p.map{$0.x}, ys = p.map{$0.y}; return (xs.min() ?? 0, xs.max() ?? 0, ys.min() ?? 0, ys.max() ?? 0) }
var i = a
while i < b {
  let f = String(format: "%@/p%04d.jpg", dir, i)
  let req = VNDetectFaceLandmarksRequest(); req.revision = VNDetectFaceLandmarksRequestRevision3
  try? VNImageRequestHandler(url: URL(fileURLWithPath: f)).perform([req])
  if let o = (req.results ?? []).max(by: { $0.boundingBox.width < $1.boundingBox.width }), let lm = o.landmarks {
    let le = box(pts(lm.leftEye)), re = box(pts(lm.rightEye))
    let open = ((le.3 - le.2) / max(le.1 - le.0, 0.001) + (re.3 - re.2) / max(re.1 - re.0, 0.001)) / 2
    var ph: CGFloat = -1
    if let lp = pts(lm.leftPupil).first, let rp = pts(lm.rightPupil).first {
      ph = ((lp.y - le.2) / max(le.3 - le.2, 0.001) + (rp.y - re.2) / max(re.3 - re.2, 0.001)) / 2 }
    let bb = o.boundingBox
    print(i, o.pitch?.doubleValue ?? 0, o.yaw?.doubleValue ?? 0, open, ph, bb.minX, bb.minY, bb.width, bb.height)
  } else { print(i, "none") }
  i += step
}
