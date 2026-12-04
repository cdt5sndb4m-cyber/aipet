import SwiftUI

enum PetTheme {
    static let deep = Color(red: 0.08, green: 0.13, blue: 0.36)
    static let mid = Color(red: 0.302, green: 0.420, blue: 0.996)   // DeepSeek 蓝 #4D6BFE
    static let sky = Color(red: 0.575, green: 0.655, blue: 1.0)
    static let cream = Color(red: 0.98, green: 0.99, blue: 1.0)

    static let background = LinearGradient(
        colors: [
            Color(red: 0.95, green: 0.96, blue: 1.0),
            Color(red: 0.87, green: 0.90, blue: 1.0)
        ],
        startPoint: .top,
        endPoint: .bottom
    )

    static let cardGradient = LinearGradient(
        colors: [
            Color(red: 0.97, green: 0.98, blue: 1.0),
            Color(red: 0.89, green: 0.92, blue: 1.0)
        ],
        startPoint: .topLeading,
        endPoint: .bottomTrailing
    )
}
