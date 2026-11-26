// Draws the Mode Drops mark for the app icon and launch screen.
// Run from the ios folder:  swift make-icons.swift
import AppKit

let ink = NSColor(srgbRed: 5 / 255, green: 16 / 255, blue: 43 / 255, alpha: 1)
let blue = NSColor(srgbRed: 31 / 255, green: 75 / 255, blue: 1, alpha: 1)
let blueLight = NSColor(srgbRed: 107 / 255, green: 146 / 255, blue: 1, alpha: 1)
let blueDeep = NSColor(srgbRed: 15 / 255, green: 47 / 255, blue: 201 / 255, alpha: 1)
let volt = NSColor(srgbRed: 198 / 255, green: 1, blue: 61 / 255, alpha: 1)

/// The mark: a rounded square turned on its point, a white chevron over a Volt chevron.
func drawMark(in ctx: CGContext, center c: CGPoint, size s: CGFloat, glow: Bool) {
    ctx.saveGState()
    ctx.translateBy(x: c.x, y: c.y)
    ctx.rotate(by: .pi / 4)
    let side = s * 0.66, r = side * 0.27
    let rect = CGRect(x: -side / 2, y: -side / 2, width: side, height: side)
    let path = CGPath(roundedRect: rect, cornerWidth: r, cornerHeight: r, transform: nil)
    if glow { ctx.setShadow(offset: .zero, blur: s * 0.12, color: NSColor(srgbRed: 61 / 255, green: 224 / 255, blue: 1, alpha: 0.55).cgColor) }
    ctx.addPath(path); ctx.setFillColor(blue.cgColor); ctx.fillPath()
    ctx.setShadow(offset: .zero, blur: 0, color: nil)
    // soft top-left to bottom-right shading
    ctx.addPath(path); ctx.clip()
    let grad = CGGradient(colorsSpace: CGColorSpace(name: CGColorSpace.sRGB), colors: [blueLight.cgColor, blue.cgColor, blueDeep.cgColor] as CFArray, locations: [0, 0.5, 1])!
    ctx.drawLinearGradient(grad, start: CGPoint(x: rect.minX, y: rect.maxY), end: CGPoint(x: rect.maxX, y: rect.minY), options: [])
    ctx.restoreGState()

    // chevrons (y grows upward in CoreGraphics)
    ctx.saveGState()
    ctx.setLineCap(.round); ctx.setLineJoin(.round)
    ctx.setLineWidth(s * 0.075)
    let k = s * 0.15
    func chevron(_ dy: CGFloat, _ color: NSColor) {
        ctx.setStrokeColor(color.cgColor)
        ctx.move(to: CGPoint(x: c.x - k, y: c.y + dy - k * 0.55))
        ctx.addLine(to: CGPoint(x: c.x, y: c.y + dy + k * 0.45))
        ctx.addLine(to: CGPoint(x: c.x + k, y: c.y + dy - k * 0.55))
        ctx.strokePath()
    }
    chevron(s * 0.06, .white)
    chevron(-s * 0.1, volt)
    ctx.restoreGState()
}

func png(_ px: Int, path: String, background: NSColor?, markScale: CGFloat, glow: Bool) {
    let cs = CGColorSpace(name: CGColorSpace.sRGB)!
    let ctx = CGContext(data: nil, width: px, height: px, bitsPerComponent: 8, bytesPerRow: 0, space: cs,
                        bitmapInfo: background == nil ? CGImageAlphaInfo.premultipliedLast.rawValue : CGImageAlphaInfo.noneSkipLast.rawValue)!
    let size = CGFloat(px)
    if let bg = background {
        ctx.setFillColor(bg.cgColor); ctx.fill(CGRect(x: 0, y: 0, width: size, height: size))
        // a faint Volt ring behind the mark, like the brand's hero lozenge
        ctx.saveGState()
        ctx.translateBy(x: size / 2, y: size / 2); ctx.rotate(by: .pi / 4)
        let ring = size * 0.64
        ctx.addPath(CGPath(roundedRect: CGRect(x: -ring / 2, y: -ring / 2, width: ring, height: ring), cornerWidth: ring * 0.24, cornerHeight: ring * 0.24, transform: nil))
        ctx.setStrokeColor(volt.withAlphaComponent(0.5).cgColor); ctx.setLineWidth(size * 0.014); ctx.strokePath()
        ctx.restoreGState()
    }
    drawMark(in: ctx, center: CGPoint(x: size / 2, y: size / 2), size: size * markScale, glow: glow)
    let rep = NSBitmapImageRep(cgImage: ctx.makeImage()!)
    try! rep.representation(using: .png, properties: [:])!.write(to: URL(fileURLWithPath: path))
    print("wrote \(path)")
}

let assets = "ModeGames/Assets.xcassets"
png(1024, path: "\(assets)/AppIcon.appiconset/icon-1024.png", background: ink, markScale: 0.74, glow: true)
png(120, path: "\(assets)/LaunchMark.imageset/launch-mark.png", background: nil, markScale: 1, glow: false)
png(240, path: "\(assets)/LaunchMark.imageset/launch-mark@2x.png", background: nil, markScale: 1, glow: false)
png(360, path: "\(assets)/LaunchMark.imageset/launch-mark@3x.png", background: nil, markScale: 1, glow: false)
