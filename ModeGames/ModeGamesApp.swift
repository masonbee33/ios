import SwiftUI
import AVFoundation

@main
struct ModeGamesApp: App {
    init() {
        // Game sounds mix with the player's music and respect the silent switch.
        try? AVAudioSession.sharedInstance().setCategory(.ambient, options: [.mixWithOthers])
        try? AVAudioSession.sharedInstance().setActive(true)
    }

    var body: some Scene {
        WindowGroup {
            ZStack {
                Color.modeInk.ignoresSafeArea()
                GameWebView()
                    .ignoresSafeArea() // the pages handle safe areas themselves
            }
            .preferredColorScheme(.dark)
            .statusBarHidden(false)
        }
    }
}

extension Color {
    /// Mode Drops Ink, #05102B
    static let modeInk = Color(red: 5 / 255, green: 16 / 255, blue: 43 / 255)
}
