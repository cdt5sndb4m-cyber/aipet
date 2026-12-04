import SwiftUI

/// 启动时的一层展示：随机抽一位角色打个招呼，然后淡出
struct SplashView: View {
    @State private var characterID: String = CharacterCatalog.all.randomElement()?.id ?? CharacterCatalog.defaultID

    private var profile: CharacterProfile? { CharacterCatalog.profile(characterID) }

    var body: some View {
        ZStack {
            PetTheme.background.ignoresSafeArea()

            VStack(spacing: 18) {
                Spacer()

                Image(profile?.asset(for: .happy) ?? "shen_wave")
                    .resizable()
                    .scaledToFit()
                    .frame(height: 260)
                    .shadow(color: PetTheme.mid.opacity(0.2), radius: 26, y: 14)

                VStack(spacing: 6) {
                    Text(profile?.name ?? "小鲸")
                        .font(.title.bold())
                        .foregroundStyle(PetTheme.deep)
                    Text(profile?.subtitle ?? "AI 桌宠")
                        .font(.caption)
                        .foregroundStyle(PetTheme.deep.opacity(0.5))
                }

                Spacer()

                Text("AI 桌宠")
                    .font(.system(size: 11, weight: .medium))
                    .tracking(3)
                    .foregroundStyle(PetTheme.deep.opacity(0.35))
                    .padding(.bottom, 36)
            }
        }
    }
}
