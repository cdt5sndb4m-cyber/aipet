import SwiftUI

/// 片区里的一张纸面小地图：不追求真实比例，只把这一片的建筑摊开，
/// 让人一眼看出“大学城里有图书馆、教学楼、宿舍、食堂、操场”。
struct AreaSketchMap: View {
    let blueprint: TownBlueprint
    let area: TownAreaLabel
    let buildings: [AreaBuilding]
    let plots: [TownPlot]
    let residents: [MapResident]
    let state: PetState
    @Binding var selectedBuildingID: String?
    var onResident: (String) -> Void
    var onPlot: (String) -> Void

    private var visibleBuildings: [AreaBuilding] {
        Array(buildings.prefix(9))
    }

    private var visiblePlots: [TownPlot] {
        Array(plots.prefix(3))
    }

    private var visibleResidents: [MapResident] {
        Array(residents.prefix(4))
    }

    var body: some View {
        GeometryReader { geo in
            let w = geo.size.width
            let h = geo.size.height

            ZStack {
                paper
                scenery(width: w, height: h)
                roads(width: w, height: h)

                if !visibleResidents.isEmpty {
                    residentStreet(width: w, height: h)
                }

                if !visiblePlots.isEmpty {
                    plotRow(width: w, height: h)
                }

                ForEach(visibleBuildings.indices, id: \.self) { index in
                    let building = visibleBuildings[index]
                    let point = position(index: index, count: visibleBuildings.count, building: building)
                    AreaBuildingPin(
                        building: building,
                        selected: selectedBuildingID == building.id
                    )
                    .position(x: point.x * w, y: point.y * h)
                    .onTapGesture {
                        withAnimation(.spring(response: 0.26, dampingFraction: 0.82)) {
                            selectedBuildingID = building.id
                        }
                    }
                }

                VStack {
                    HStack {
                        Text(area.text)
                            .font(.system(size: 10, weight: .bold, design: .serif))
                            .foregroundStyle(PetTheme.deep.opacity(0.45))
                            .padding(.horizontal, 8)
                            .padding(.vertical, 4)
                            .background(Capsule().fill(.white.opacity(0.62)))
                        Spacer()
                        VStack(spacing: 0) {
                            Text("N")
                                .font(.system(size: 9, weight: .black, design: .serif))
                            Image(systemName: "location.north.fill")
                                .font(.system(size: 8))
                        }
                        .foregroundStyle(PetTheme.deep.opacity(0.45))
                    }
                    Spacer()
                }
                .padding(10)
            }
            .clipShape(RoundedRectangle(cornerRadius: 18, style: .continuous))
            .overlay(
                RoundedRectangle(cornerRadius: 18, style: .continuous)
                    .stroke(.white.opacity(0.85), lineWidth: 1)
            )
            .shadow(color: PetTheme.deep.opacity(0.10), radius: 12, y: 5)
        }
        .frame(height: 260)
    }

    private var paper: some View {
        LinearGradient(
            colors: [
                Color(red: 0.985, green: 0.965, blue: 0.905),
                Color(red: 0.945, green: 0.915, blue: 0.835)
            ],
            startPoint: .topLeading,
            endPoint: .bottomTrailing
        )
        .overlay(
            // 很浅的方格纸纹理
            GeometryReader { geo in
                Path { path in
                    let step: CGFloat = 22
                    stride(from: CGFloat(0), through: geo.size.width, by: step).forEach { x in
                        path.move(to: CGPoint(x: x, y: 0))
                        path.addLine(to: CGPoint(x: x, y: geo.size.height))
                    }
                    stride(from: CGFloat(0), through: geo.size.height, by: step).forEach { y in
                        path.move(to: CGPoint(x: 0, y: y))
                        path.addLine(to: CGPoint(x: geo.size.width, y: y))
                    }
                }
                .stroke(Color(red: 0.55, green: 0.47, blue: 0.33).opacity(0.055), lineWidth: 0.6)
            }
        )
    }

    @ViewBuilder
    private func residentStreet(width w: CGFloat, height h: CGFloat) -> some View {
        Path { p in
            p.move(to: CGPoint(x: w * 0.06, y: h * 0.775))
            p.addCurve(
                to: CGPoint(x: w * 0.94, y: h * 0.775),
                control1: CGPoint(x: w * 0.32, y: h * 0.748),
                control2: CGPoint(x: w * 0.68, y: h * 0.802)
            )
        }
        .stroke(.white.opacity(0.72), style: StrokeStyle(lineWidth: 15, lineCap: .round))
        .overlay(
            Path { p in
                p.move(to: CGPoint(x: w * 0.06, y: h * 0.775))
                p.addCurve(
                    to: CGPoint(x: w * 0.94, y: h * 0.775),
                    control1: CGPoint(x: w * 0.32, y: h * 0.748),
                    control2: CGPoint(x: w * 0.68, y: h * 0.802)
                )
            }
            .stroke(Color(red: 0.66, green: 0.56, blue: 0.40).opacity(0.28),
                    style: StrokeStyle(lineWidth: 1.2, dash: [4, 5]))
        )

        ForEach(visibleResidents.indices, id: \.self) { index in
            let resident = visibleResidents[index]
            VStack(spacing: 1) {
                Text(state.name(of: resident.id))
                    .font(.system(size: 7, weight: .bold))
                    .foregroundStyle(PetTheme.deep.opacity(0.78))
                    .lineLimit(1)
                    .padding(.horizontal, 3)
                    .padding(.vertical, 1)
                    .background(Capsule().fill(.white.opacity(0.82)))
                PixelPet(characterID: resident.id, head: true, skin: state.skins[resident.id])
                    .frame(width: 19, height: 19)
                    .background(Circle().fill(.white.opacity(0.92)))
                    .clipShape(Circle())
                    .shadow(color: PetTheme.deep.opacity(0.18), radius: 2, y: 1)
            }
            .contentShape(Rectangle())
            .position(x: residentX(index: index, count: visibleResidents.count) * w, y: h * 0.795)
            .onTapGesture { onResident(resident.id) }
        }
    }

    @ViewBuilder
    private func plotRow(width w: CGFloat, height h: CGFloat) -> some View {
        ForEach(visiblePlots.indices, id: \.self) { index in
            let plot = visiblePlots[index]
            Button {
                onPlot(plot.id)
            } label: {
                HStack(spacing: 4) {
                    Text(plot.shop?.emoji ?? "🪧")
                        .font(.system(size: 12))
                    VStack(alignment: .leading, spacing: 0) {
                        Text(plot.title)
                            .font(.system(size: 7.5, weight: .bold))
                            .foregroundStyle(PetTheme.deep.opacity(0.78))
                            .lineLimit(1)
                        Text(plot.shop?.name ?? (plot.owned ? "已买下 · 待开店" : "\(plot.price) 金币"))
                            .font(.system(size: 6.8, weight: .medium))
                            .foregroundStyle(plot.owned ? PetTheme.mid : PetTheme.deep.opacity(0.45))
                            .lineLimit(1)
                    }
                }
                .padding(.horizontal, 5)
                .padding(.vertical, 3)
                .background(
                    RoundedRectangle(cornerRadius: 7, style: .continuous)
                        .fill(.white.opacity(0.84))
                )
                .overlay(
                    RoundedRectangle(cornerRadius: 7, style: .continuous)
                        .stroke(style: StrokeStyle(lineWidth: 1, dash: [3, 3]))
                        .foregroundStyle(PetTheme.mid.opacity(plot.owned ? 0.55 : 0.30))
                )
            }
            .buttonStyle(.plain)
            .position(x: plotX(index: index, count: visiblePlots.count) * w, y: h * 0.915)
        }
    }

    private func plotX(index: Int, count: Int) -> CGFloat {
        if count <= 1 { return 0.5 }
        if count == 2 { return index == 0 ? 0.30 : 0.70 }
        return [0.21, 0.50, 0.79][min(index, 2)]
    }

    private func residentX(index: Int, count: Int) -> CGFloat {
        if count <= 1 { return 0.5 }
        return 0.24 + CGFloat(index) / CGFloat(count - 1) * 0.52
    }

    @ViewBuilder
    private func scenery(width w: CGFloat, height h: CGFloat) -> some View {
        switch blueprint.template {
        case .bay:
            bayScenery(w: w, h: h)
        case .oldPort:
            oldPortScenery(w: w, h: h)
        case .coast:
            coastScenery(w: w, h: h)
        case .mountain:
            mountainScenery(w: w, h: h)
        case .forest:
            forestScenery(w: w, h: h)
        }
    }

    private func bayScenery(w: CGFloat, h: CGFloat) -> some View {
        ZStack {
            Path { p in
                p.move(to: CGPoint(x: 0, y: 0))
                p.addLine(to: CGPoint(x: w * 0.46, y: 0))
                p.addCurve(
                    to: CGPoint(x: 0, y: h * 0.30),
                    control1: CGPoint(x: w * 0.38, y: h * 0.10),
                    control2: CGPoint(x: w * 0.16, y: h * 0.24)
                )
                p.closeSubpath()
            }
            .fill(Color(red: 0.43, green: 0.62, blue: 0.34).opacity(0.30))

            Path { p in
                p.move(to: CGPoint(x: w * 0.74, y: 0))
                p.addCurve(
                    to: CGPoint(x: w * 0.68, y: h),
                    control1: CGPoint(x: w * 0.60, y: h * 0.30),
                    control2: CGPoint(x: w * 0.78, y: h * 0.62)
                )
                p.addLine(to: CGPoint(x: w, y: h))
                p.addLine(to: CGPoint(x: w, y: 0))
                p.closeSubpath()
            }
            .fill(Color(red: 0.47, green: 0.73, blue: 0.78).opacity(0.56))
            .overlay(
                Path { p in
                    p.move(to: CGPoint(x: w * 0.74, y: 0))
                    p.addCurve(
                        to: CGPoint(x: w * 0.68, y: h),
                        control1: CGPoint(x: w * 0.60, y: h * 0.30),
                        control2: CGPoint(x: w * 0.78, y: h * 0.62)
                    )
                }
                .stroke(.white.opacity(0.55), lineWidth: 2)
            )

            // 左下角几块田
            HStack(spacing: 3) {
                ForEach(0..<3, id: \.self) { i in
                    RoundedRectangle(cornerRadius: 2)
                        .fill(Color(red: 0.60, green: 0.67, blue: 0.36).opacity(0.24))
                        .frame(width: w * 0.07, height: h * 0.15)
                        .rotationEffect(.degrees(Double(i) * 3 - 3))
                }
            }
            .position(x: w * 0.10, y: h * 0.82)
        }
    }

    private func oldPortScenery(w: CGFloat, h: CGFloat) -> some View {
        ZStack {
            ForEach(0..<5, id: \.self) { i in
                RoundedRectangle(cornerRadius: 3)
                    .fill(Color(red: 0.72, green: 0.55, blue: 0.36).opacity(0.13))
                    .frame(width: w * 0.13, height: h * 0.11)
                    .position(x: w * (0.10 + 0.15 * CGFloat(i % 3)), y: h * (0.78 + 0.10 * CGFloat(i / 3)))
            }

            Path { p in
                p.move(to: CGPoint(x: w * 0.80, y: 0))
                p.addCurve(
                    to: CGPoint(x: w * 0.52, y: h),
                    control1: CGPoint(x: w * 0.94, y: h * 0.32),
                    control2: CGPoint(x: w * 0.58, y: h * 0.62)
                )
                p.addLine(to: CGPoint(x: w * 0.64, y: h))
                p.addCurve(
                    to: CGPoint(x: w, y: 0),
                    control1: CGPoint(x: w * 0.78, y: h * 0.58),
                    control2: CGPoint(x: w * 0.94, y: h * 0.20)
                )
                p.closeSubpath()
            }
            .fill(Color(red: 0.43, green: 0.66, blue: 0.66).opacity(0.42))
        }
    }

    private func coastScenery(w: CGFloat, h: CGFloat) -> some View {
        ZStack {
            Path { p in
                p.move(to: CGPoint(x: w * 0.78, y: 0))
                p.addCurve(
                    to: CGPoint(x: w * 0.62, y: h),
                    control1: CGPoint(x: w * 0.60, y: h * 0.30),
                    control2: CGPoint(x: w * 0.86, y: h * 0.64)
                )
                p.addLine(to: CGPoint(x: w, y: h))
                p.addLine(to: CGPoint(x: w, y: 0))
                p.closeSubpath()
            }
            .fill(Color(red: 0.44, green: 0.72, blue: 0.78).opacity(0.58))

            Path { p in
                p.move(to: CGPoint(x: w * 0.78, y: 0))
                p.addCurve(
                    to: CGPoint(x: w * 0.62, y: h),
                    control1: CGPoint(x: w * 0.60, y: h * 0.30),
                    control2: CGPoint(x: w * 0.86, y: h * 0.64)
                )
                p.addLine(to: CGPoint(x: w * 0.70, y: h))
                p.addCurve(
                    to: CGPoint(x: w * 0.86, y: 0),
                    control1: CGPoint(x: w * 0.92, y: h * 0.66),
                    control2: CGPoint(x: w * 0.78, y: h * 0.28)
                )
                p.closeSubpath()
            }
            .fill(Color(red: 0.91, green: 0.82, blue: 0.60).opacity(0.52))
        }
    }

    private func mountainRiver(w: CGFloat, h: CGFloat) -> Path {
        var path = Path()
        path.move(to: CGPoint(x: w * 0.08, y: 0))
        path.addCurve(
            to: CGPoint(x: w * 0.56, y: h),
            control1: CGPoint(x: w * 0.36, y: h * 0.34),
            control2: CGPoint(x: w * 0.26, y: h * 0.66)
        )
        return path
    }

    private func mountainScenery(w: CGFloat, h: CGFloat) -> some View {
        ZStack {
            ForEach(0..<3, id: \.self) { i in
                Path { p in
                    p.move(to: CGPoint(x: 0, y: h * (0.10 + 0.16 * CGFloat(i))))
                    p.addCurve(
                        to: CGPoint(x: w, y: h * (0.05 + 0.15 * CGFloat(i))),
                        control1: CGPoint(x: w * 0.32, y: h * (0.00 + 0.16 * CGFloat(i))),
                        control2: CGPoint(x: w * 0.62, y: h * (0.22 + 0.12 * CGFloat(i)))
                    )
                    p.addLine(to: CGPoint(x: w, y: h))
                    p.addLine(to: CGPoint(x: 0, y: h))
                    p.closeSubpath()
                }
                .fill(Color(red: 0.34, green: 0.52, blue: 0.30).opacity(0.10 + 0.04 * Double(i)))
            }

            mountainRiver(w: w, h: h)
                .stroke(Color(red: 0.47, green: 0.72, blue: 0.76).opacity(0.50), lineWidth: 5)
        }
    }

    private func forestScenery(w: CGFloat, h: CGFloat) -> some View {
        ZStack {
            Path { p in
                p.move(to: CGPoint(x: 0, y: 0))
                p.addLine(to: CGPoint(x: w * 0.34, y: 0))
                p.addCurve(
                    to: CGPoint(x: 0, y: h * 0.42),
                    control1: CGPoint(x: w * 0.22, y: h * 0.16),
                    control2: CGPoint(x: w * 0.08, y: h * 0.30)
                )
                p.closeSubpath()
            }
            .fill(Color(red: 0.26, green: 0.43, blue: 0.29).opacity(0.34))

            Path { p in
                p.move(to: CGPoint(x: w, y: h * 0.58))
                p.addCurve(
                    to: CGPoint(x: w * 0.62, y: h),
                    control1: CGPoint(x: w * 0.90, y: h * 0.76),
                    control2: CGPoint(x: w * 0.80, y: h * 0.92)
                )
                p.addLine(to: CGPoint(x: w, y: h))
                p.closeSubpath()
            }
            .fill(Color(red: 0.40, green: 0.66, blue: 0.66).opacity(0.45))

            ForEach(0..<3, id: \.self) { i in
                Circle()
                    .stroke(.white.opacity(0.38), lineWidth: 1)
                    .frame(width: 22 + CGFloat(i) * 9, height: 10 + CGFloat(i) * 4)
                    .position(x: w * 0.73, y: h * (0.26 + 0.05 * CGFloat(i)))
            }
        }
    }

    private func roads(width w: CGFloat, height h: CGFloat) -> some View {
        ZStack {
            Path { p in
                p.move(to: CGPoint(x: 0, y: h * 0.54))
                p.addCurve(
                    to: CGPoint(x: w, y: h * 0.50),
                    control1: CGPoint(x: w * 0.30, y: h * 0.46),
                    control2: CGPoint(x: w * 0.68, y: h * 0.60)
                )
            }
            .stroke(.white.opacity(0.82), style: StrokeStyle(lineWidth: 9, lineCap: .round))

            Path { p in
                p.move(to: CGPoint(x: w * 0.50, y: 0))
                p.addCurve(
                    to: CGPoint(x: w * 0.48, y: h),
                    control1: CGPoint(x: w * 0.44, y: h * 0.34),
                    control2: CGPoint(x: w * 0.56, y: h * 0.68)
                )
            }
            .stroke(.white.opacity(0.72), style: StrokeStyle(lineWidth: 7, lineCap: .round))

            Path { p in
                p.move(to: CGPoint(x: 0, y: h * 0.54))
                p.addCurve(
                    to: CGPoint(x: w, y: h * 0.50),
                    control1: CGPoint(x: w * 0.30, y: h * 0.46),
                    control2: CGPoint(x: w * 0.68, y: h * 0.60)
                )
            }
            .stroke(Color(red: 0.66, green: 0.56, blue: 0.40).opacity(0.34), style: StrokeStyle(lineWidth: 1.5, dash: [5, 5]))

            Path { p in
                p.move(to: CGPoint(x: w * 0.50, y: 0))
                p.addCurve(
                    to: CGPoint(x: w * 0.48, y: h),
                    control1: CGPoint(x: w * 0.44, y: h * 0.34),
                    control2: CGPoint(x: w * 0.56, y: h * 0.68)
                )
            }
            .stroke(Color(red: 0.66, green: 0.56, blue: 0.40).opacity(0.26), style: StrokeStyle(lineWidth: 1.2, dash: [4, 5]))
        }
    }

    private func position(index: Int, count: Int, building: AreaBuilding) -> CGPoint {
        let columns = count <= 4 ? 2 : 3
        let rows = max(1, Int(ceil(Double(count) / Double(columns))))
        let col = CGFloat(index % columns)
        let row = CGFloat(index / columns)
        let columnCount = CGFloat(columns)

        let x = 0.18 + (col + 0.5) / columnCount * 0.64
        let y: CGFloat
        if rows == 1 {
            y = 0.40
        } else {
            y = 0.18 + row / CGFloat(rows - 1) * 0.44
        }

        // 用 id 做一个稳定的小抖动，避免每一排像表格一样死板。
        let seed = building.id.unicodeScalars.reduce(0) { $0 + Int($1.value) }
        let jitterX = CGFloat((seed % 7) - 3) * 0.006
        let jitterY = CGFloat((seed % 5) - 2) * 0.008
        return CGPoint(x: x + jitterX, y: y + jitterY)
    }
}

private struct AreaBuildingPin: View {
    let building: AreaBuilding
    let selected: Bool

    var body: some View {
        VStack(spacing: 2) {
            Text(building.emoji)
                .font(.system(size: selected ? 17 : 14))
                .frame(width: selected ? 36 : 29, height: selected ? 36 : 29)
                .background(Circle().fill(.white.opacity(0.96)))
                .overlay(
                    Circle().stroke(selected ? PetTheme.mid : .white.opacity(0.9), lineWidth: selected ? 2 : 1)
                )
                .shadow(color: PetTheme.deep.opacity(selected ? 0.22 : 0.12), radius: selected ? 6 : 3, y: 2)

            Text(building.name)
                .font(.system(size: 8, weight: selected ? .bold : .semibold))
                .foregroundStyle(PetTheme.deep.opacity(selected ? 0.9 : 0.68))
                .lineLimit(1)
                .minimumScaleFactor(0.62)
                .padding(.horizontal, 4)
                .padding(.vertical, 1)
                .background(Capsule().fill(.white.opacity(selected ? 0.92 : 0.70)))
        }
        .frame(width: 74)
        .contentShape(Rectangle())
    }
}
