import SwiftUI

// MARK: - 日报卡片（小镇里弹出来的那张）

struct TownReportCard: View {
    let day: TownReportDay?
    var pending: Int = 0
    var onCollect: () -> Void = {}
    var onClose: () -> Void

    var body: some View {
        ZStack {
            LinearGradient(
                colors: [
                    Color(red: 0.99, green: 0.96, blue: 0.93),
                    Color(red: 0.92, green: 0.95, blue: 0.98)
                ],
                startPoint: .top,
                endPoint: .bottom
            )
            .ignoresSafeArea()

            ScrollView {
                VStack(alignment: .leading, spacing: 14) {
                    header

                    if let day, !day.events.isEmpty {
                        summaryCard(day)
                        ForEach(day.groups) { group in
                            groupCard(title: group.title, events: group.events)
                        }
                    } else {
                        emptyCard
                    }

                    if pending > 0 || (day?.revenue ?? 0) > 0 {
                        revenueCard(day)
                    }

                    Button {
                        UIImpactFeedbackGenerator(style: .light).impactOccurred()
                        onClose()
                    } label: {
                        Text("去镇上逛逛")
                            .font(.system(size: 14, weight: .semibold))
                            .foregroundStyle(.white)
                            .frame(maxWidth: .infinity)
                            .padding(.vertical, 12)
                            .background(Capsule().fill(PetTheme.mid))
                    }
                    .buttonStyle(.plain)
                    .padding(.top, 2)
                }
                .padding(20)
            }
        }
        .presentationDetents([.medium, .large])
        .presentationDragIndicator(.visible)
    }

    private var header: some View {
        HStack(alignment: .firstTextBaseline, spacing: 8) {
            VStack(alignment: .leading, spacing: 3) {
                Text("小镇日报")
                    .font(.system(size: 22, weight: .bold))
                    .foregroundStyle(PetTheme.deep)
                Text(day.map { "\($0.title) · 海湾小镇" } ?? "海湾小镇")
                    .font(.system(size: 11, weight: .medium))
                    .foregroundStyle(PetTheme.deep.opacity(0.5))
            }
            Spacer()
            Image(systemName: "newspaper.fill")
                .font(.system(size: 18, weight: .semibold))
                .foregroundStyle(PetTheme.mid.opacity(0.7))
        }
    }

    private func summaryCard(_ day: TownReportDay) -> some View {
        Text(TownReportVoice.summary(day))
            .font(.system(size: 13, weight: .medium))
            .foregroundStyle(PetTheme.deep.opacity(0.78))
            .frame(maxWidth: .infinity, alignment: .leading)
            .padding(13)
            .background(
                RoundedRectangle(cornerRadius: 14, style: .continuous)
                    .fill(.white.opacity(0.72))
            )
    }

    private func groupCard(title: String, events: [TownEvent]) -> some View {
        VStack(alignment: .leading, spacing: 8) {
            Text(title)
                .font(.system(size: 10, weight: .semibold))
                .foregroundStyle(PetTheme.deep.opacity(0.42))

            ForEach(events) { event in
                HStack(alignment: .top, spacing: 8) {
                    Image(systemName: icon(for: event.kind))
                        .font(.system(size: 10, weight: .semibold))
                        .foregroundStyle(color(for: event.kind))
                        .frame(width: 16, height: 16)
                        .background(Circle().fill(color(for: event.kind).opacity(0.12)))

                    Text(event.text)
                        .font(.system(size: 12.5))
                        .foregroundStyle(PetTheme.deep.opacity(0.85))
                        .fixedSize(horizontal: false, vertical: true)
                        .frame(maxWidth: .infinity, alignment: .leading)
                }
            }
        }
        .padding(13)
        .background(
            RoundedRectangle(cornerRadius: 14, style: .continuous)
                .fill(.white.opacity(0.86))
        )
    }

    private func revenueCard(_ day: TownReportDay?) -> some View {
        HStack(spacing: 8) {
            Text("🪙").font(.system(size: 15))
            VStack(alignment: .leading, spacing: 2) {
                if pending > 0 {
                    Text("店里的营业额 \(pending) 金币还没收")
                        .font(.system(size: 12.5, weight: .semibold))
                        .foregroundStyle(PetTheme.deep)
                    Text("点右边收下，直接进钱包")
                        .font(.system(size: 9.5))
                        .foregroundStyle(PetTheme.deep.opacity(0.45))
                } else {
                    Text("今天店里进账 \(day?.revenue ?? 0) 金币")
                        .font(.system(size: 12.5, weight: .semibold))
                        .foregroundStyle(PetTheme.deep)
                    Text("已经收进钱包")
                        .font(.system(size: 9.5))
                        .foregroundStyle(PetTheme.deep.opacity(0.45))
                }
            }
            Spacer()
            if pending > 0 {
                Button {
                    UIImpactFeedbackGenerator(style: .light).impactOccurred()
                    onCollect()
                } label: {
                    Text("收下")
                        .font(.system(size: 12, weight: .semibold))
                        .foregroundStyle(.white)
                        .padding(.horizontal, 14)
                        .padding(.vertical, 7)
                        .background(Capsule().fill(PetTheme.mid))
                }
                .buttonStyle(.plain)
            }
        }
        .padding(13)
        .background(
            RoundedRectangle(cornerRadius: 14, style: .continuous)
                .fill(Color(red: 1.0, green: 0.97, blue: 0.88))
        )
    }

    private var emptyCard: some View {
        VStack(spacing: 8) {
            Text("🌾")
                .font(.system(size: 26))
            Text("今天还没什么故事，镇上安安静静的")
                .font(.system(size: 12.5))
                .foregroundStyle(PetTheme.deep.opacity(0.6))
            Text("过几个小时再来看看，她可能已经出门了")
                .font(.system(size: 10))
                .foregroundStyle(PetTheme.deep.opacity(0.4))
        }
        .frame(maxWidth: .infinity)
        .padding(.vertical, 26)
        .background(
            RoundedRectangle(cornerRadius: 16, style: .continuous)
                .fill(.white.opacity(0.7))
        )
    }

    private func icon(for kind: TownEventKind) -> String {
        switch kind {
        case .life: return "leaf.fill"
        case .meet: return "person.2.fill"
        case .weather: return "cloud.sun.fill"
        case .shop: return "bag.fill"
        case .milestone: return "star.fill"
        }
    }

    private func color(for kind: TownEventKind) -> Color {
        switch kind {
        case .life: return Color(red: 0.36, green: 0.62, blue: 0.42)
        case .meet: return Color(red: 0.90, green: 0.52, blue: 0.56)
        case .weather: return Color(red: 0.36, green: 0.60, blue: 0.82)
        case .shop: return Color(red: 0.82, green: 0.62, blue: 0.24)
        case .milestone: return Color(red: 0.72, green: 0.52, blue: 0.86)
        }
    }
}

// MARK: - 手机壳里的日报列表

struct TownReportFeed: View {
    var days: [TownReportDay]

    var body: some View {
        ScrollView {
            VStack(spacing: 10) {
                ForEach(days) { day in
                    dayCard(day)
                }
            }
            .padding(.horizontal, 10)
            .padding(.bottom, 14)
        }
    }

    private func dayCard(_ day: TownReportDay) -> some View {
        VStack(alignment: .leading, spacing: 8) {
            HStack(alignment: .firstTextBaseline) {
                Text(day.title)
                    .font(.system(size: 12, weight: .semibold))
                    .foregroundStyle(PetTheme.deep)
                Text(TownReportVoice.summary(day))
                    .font(.system(size: 9))
                    .foregroundStyle(PetTheme.deep.opacity(0.42))
                    .lineLimit(1)
                Spacer(minLength: 0)
            }

            if day.events.isEmpty {
                Text("这一天没有留下什么记录")
                    .font(.system(size: 10.5))
                    .foregroundStyle(PetTheme.deep.opacity(0.38))
            } else {
                ForEach(day.events) { event in
                    HStack(alignment: .top, spacing: 6) {
                        Circle()
                            .fill(color(for: event.kind).opacity(0.6))
                            .frame(width: 3, height: 3)
                            .padding(.top, 6)
                        Text(event.text)
                            .font(.system(size: 10.5))
                            .foregroundStyle(PetTheme.deep.opacity(0.72))
                            .fixedSize(horizontal: false, vertical: true)
                            .frame(maxWidth: .infinity, alignment: .leading)
                    }
                }
            }

            if day.revenue > 0 {
                Text("店里进账 \(day.revenue) 金币")
                    .font(.system(size: 9.5, weight: .medium))
                    .foregroundStyle(PetTheme.mid)
            }
        }
        .padding(11)
        .background(
            RoundedRectangle(cornerRadius: 13, style: .continuous)
                .fill(.white.opacity(0.86))
        )
    }

    private func color(for kind: TownEventKind) -> Color {
        switch kind {
        case .life: return Color(red: 0.36, green: 0.62, blue: 0.42)
        case .meet: return Color(red: 0.90, green: 0.52, blue: 0.56)
        case .weather: return Color(red: 0.36, green: 0.60, blue: 0.82)
        case .shop: return Color(red: 0.82, green: 0.62, blue: 0.24)
        case .milestone: return Color(red: 0.72, green: 0.52, blue: 0.86)
        }
    }
}
