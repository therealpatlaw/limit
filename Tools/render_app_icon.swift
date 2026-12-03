import AppKit

// Renders the SpeedGuard app icon in the app's Bauhaus style: a flat orange-red
// field, a black disc, and the red-ringed 90 sign overlapping the disc's edge.
// Usage: swiftc -O -o render Tools/render_app_icon.swift && ./render AppIcon.png 512
// (pass half the pixel size you want; the Retina context doubles it)
let output = CommandLine.arguments[1]
let size = CommandLine.arguments.count > 2 ? Int(CommandLine.arguments[2])! : 512
let s = CGFloat(size)

let orange = CGColor(red: 0.91, green: 0.28, blue: 0.17, alpha: 1)
let ink = CGColor(red: 0.07, green: 0.07, blue: 0.07, alpha: 1)
let red = CGColor(red: 0.89, green: 0.15, blue: 0.17, alpha: 1)
let white = CGColor(red: 1, green: 1, blue: 1, alpha: 1)

let image = NSImage(size: NSSize(width: s, height: s))
image.lockFocus()
guard let ctx = NSGraphicsContext.current?.cgContext else { fatalError("no context") }

// Flat colour field.
ctx.setFillColor(orange)
ctx.fill(CGRect(x: 0, y: 0, width: s, height: s))

// Black disc, nudged up and right so the sign can overlap at lower-left.
let discRadius = s * 0.34
let discCenter = CGPoint(x: s * 0.56, y: s * 0.56)
ctx.setFillColor(ink)
ctx.fillEllipse(in: CGRect(x: discCenter.x - discRadius, y: discCenter.y - discRadius,
                           width: discRadius * 2, height: discRadius * 2))

// The sign: white disc, red ring, black 90.
let signRadius = s * 0.235
let signCenter = CGPoint(x: s * 0.33, y: s * 0.33)
let signRect = CGRect(x: signCenter.x - signRadius, y: signCenter.y - signRadius,
                      width: signRadius * 2, height: signRadius * 2)
ctx.setFillColor(white)
ctx.fillEllipse(in: signRect)
let ringWidth = signRadius * 0.24
ctx.setStrokeColor(red)
ctx.setLineWidth(ringWidth)
ctx.strokeEllipse(in: signRect.insetBy(dx: ringWidth / 2 + signRadius * 0.06, dy: ringWidth / 2 + signRadius * 0.06))

let font = NSFont.systemFont(ofSize: signRadius * 0.82, weight: .heavy)
let paragraph = NSMutableParagraphStyle(); paragraph.alignment = .center
let text = NSAttributedString(string: "90", attributes: [
    .font: font, .foregroundColor: NSColor(cgColor: ink)!, .paragraphStyle: paragraph, .kern: -signRadius * 0.03])
let bounds = text.boundingRect(with: NSSize(width: s, height: s), options: [.usesLineFragmentOrigin])
text.draw(with: NSRect(x: signCenter.x - s / 2, y: signCenter.y - bounds.height / 2 - signRadius * 0.01,
                       width: s, height: bounds.height), options: [.usesLineFragmentOrigin])

image.unlockFocus()
guard let tiff = image.tiffRepresentation, let rep = NSBitmapImageRep(data: tiff),
      let png = rep.representation(using: .png, properties: [:]) else { fatalError("encode failed") }
try! png.write(to: URL(fileURLWithPath: output))
print("wrote \(output) \(rep.pixelsWide)x\(rep.pixelsHigh)")
