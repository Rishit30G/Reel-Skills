// ocr.swift dir prefix a b step : every recognised text line with its box (pixels, top-left origin)
import Vision; import Foundation; import AppKit
let dir = CommandLine.arguments[1], pre = CommandLine.arguments[2]
let a = Int(CommandLine.arguments[3])!, b = Int(CommandLine.arguments[4])!, step = Int(CommandLine.arguments[5])!
var i = a
while i < b {
  let f = String(format: "%@/%@%04d.jpg", dir, pre, i)
  guard let img = NSImage(contentsOfFile: f), let cg = img.cgImage(forProposedRect: nil, context: nil, hints: nil) else { i += step; continue }
  let W = Double(cg.width), H = Double(cg.height)
  let req = VNRecognizeTextRequest(); req.recognitionLevel = .accurate; req.usesLanguageCorrection = false
  try? VNImageRequestHandler(cgImage: cg).perform([req])
  for o in req.results ?? [] {
    guard let s = o.topCandidates(1).first?.string else { continue }
    let r = o.boundingBox
    print(i, Int(r.minX * W), Int((1 - r.maxY) * H), Int(r.maxX * W), Int((1 - r.minY) * H), s.replacingOccurrences(of: " ", with: "_"))
  }
  i += step
}
