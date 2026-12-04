import WidgetKit
import SwiftUI

@main
struct AIPetWidgetBundle: WidgetBundle {
    var body: some Widget {
        PetHomeWidget()
        PetLiveActivity()
    }
}
