import Foundation
import CoreLocation

/// A speed limit read from map data.
struct MapSpeedLimit: Equatable {
    let kmh: Int
    let roadName: String?
    /// True when a sign is recorded in the map data; false when the limit is
    /// the legal default for an unsigned road.
    let posted: Bool
    let fetchedAt: Date
}

/// Speed limits for Singapore from a bundled OpenStreetMap extract
/// (Resources/sg_speed_limits.json, built by Tools/build_speed_limits.py).
/// Everything runs on the phone: no network, millisecond lookups.
actor OfflineSpeedLimitProvider {
    struct Road {
        let name: String?
        let highway: String
        let kmh: Int
        let posted: Bool
        let points: [CLLocationCoordinate2D]
    }

    /// Rough bounding box of Singapore; positions outside it are not covered.
    static let coverage = (latMin: 1.13, latMax: 1.48, lonMin: 103.55, lonMax: 104.15)

    let defaultKmh: Int
    let generated: String
    private let roads: [Road]
    private let grid: [Int: [Int32]]
    private static let cellDegrees = 0.004 // about 440 m

    /// Loads the bundled file off the main thread. Returns nil when it is absent.
    static func loadFromBundle(_ bundle: Bundle = .main) async -> OfflineSpeedLimitProvider? {
        guard let url = bundle.url(forResource: "sg_speed_limits", withExtension: "json") else { return nil }
        return await Task.detached(priority: .utility) { () -> OfflineSpeedLimitProvider? in
            guard let data = try? Data(contentsOf: url),
                  let file = try? JSONDecoder().decode(DataFile.self, from: data) else { return nil }
            return OfflineSpeedLimitProvider(file: file)
        }.value
    }

    init(file: DataFile) {
        defaultKmh = file.defaultKmh
        generated = file.generated
        roads = file.roads.map { raw in
            Road(name: raw.n,
                 highway: raw.h,
                 kmh: raw.k,
                 posted: raw.p == 1,
                 points: raw.c.map { CLLocationCoordinate2D(latitude: $0[0], longitude: $0[1]) })
        }
        grid = Self.buildGrid(for: roads)
    }

    static func covers(_ coordinate: CLLocationCoordinate2D) -> Bool {
        coordinate.latitude >= coverage.latMin && coordinate.latitude <= coverage.latMax &&
            coordinate.longitude >= coverage.lonMin && coordinate.longitude <= coverage.lonMax
    }

    /// The limit of the road the car is most likely on: nearest by geometry,
    /// with a preference for roads running in the direction of travel so a
    /// slip road or service road beside an expressway is not mistaken for it.
    func limit(near location: CLLocation, maxDistance: Double = 40) -> MapSpeedLimit? {
        let coordinate = location.coordinate
        let course = location.speed > 2 && location.course >= 0 ? location.course : nil
        let metresPerDegLat = 111_320.0
        let metresPerDegLon = 111_320.0 * cos(coordinate.latitude * .pi / 180)

        var best: (score: Double, road: Road)?
        var visited = Set<Int32>()

        for index in candidateRoads(around: coordinate) where !visited.contains(index) {
            visited.insert(index)
            let road = roads[Int(index)]
            let projected: [(x: Double, y: Double)] = road.points.map {
                (($0.longitude - coordinate.longitude) * metresPerDegLon,
                 ($0.latitude - coordinate.latitude) * metresPerDegLat)
            }
            for i in 0..<(projected.count - 1) {
                let a = projected[i], b = projected[i + 1]
                let distance = Self.distanceFromOrigin(toSegment: a, b)
                guard distance <= maxDistance else { continue }
                var score = distance
                if let course {
                    let bearing = Self.bearing(from: a, to: b)
                    var difference = abs(bearing - course).truncatingRemainder(dividingBy: 180)
                    if difference > 90 { difference = 180 - difference } // either direction of the road
                    if difference > 30 { score += 15 } // misaligned: penalise
                }
                if best == nil || score < best!.score {
                    best = (score, road)
                }
            }
        }

        guard let match = best else { return nil }
        return MapSpeedLimit(kmh: match.road.kmh, roadName: match.road.name, posted: match.road.posted, fetchedAt: Date())
    }

    // MARK: Spatial index

    private static func buildGrid(for roads: [Road]) -> [Int: [Int32]] {
        var grid: [Int: [Int32]] = [:]
        for (index, road) in roads.enumerated() {
            guard road.points.count >= 2 else { continue }
            for i in 0..<(road.points.count - 1) {
                let a = road.points[i], b = road.points[i + 1]
                let latRange = cellRange(min(a.latitude, b.latitude), max(a.latitude, b.latitude))
                let lonRange = cellRange(min(a.longitude, b.longitude), max(a.longitude, b.longitude))
                for lat in latRange {
                    for lon in lonRange {
                        let key = cellKey(lat, lon)
                        if grid[key]?.last != Int32(index) {
                            grid[key, default: []].append(Int32(index))
                        }
                    }
                }
            }
        }
        return grid
    }

    private func candidateRoads(around coordinate: CLLocationCoordinate2D) -> [Int32] {
        let lat = Self.cell(coordinate.latitude)
        let lon = Self.cell(coordinate.longitude)
        var result: [Int32] = []
        for dLat in -1...1 {
            for dLon in -1...1 {
                if let indices = grid[Self.cellKey(lat + dLat, lon + dLon)] {
                    result.append(contentsOf: indices)
                }
            }
        }
        return result
    }

    private static func cell(_ degrees: Double) -> Int { Int((degrees / cellDegrees).rounded(.down)) }
    private static func cellRange(_ lo: Double, _ hi: Double) -> ClosedRange<Int> { cell(lo)...cell(hi) }
    private static func cellKey(_ lat: Int, _ lon: Int) -> Int { lat &* 100_000 &+ lon }

    // MARK: Geometry

    private static func distanceFromOrigin(toSegment a: (x: Double, y: Double), _ b: (x: Double, y: Double)) -> Double {
        let dx = b.x - a.x, dy = b.y - a.y
        let lengthSquared = dx * dx + dy * dy
        if lengthSquared == 0 { return hypot(a.x, a.y) }
        let t = max(0, min(1, -(a.x * dx + a.y * dy) / lengthSquared))
        return hypot(a.x + t * dx, a.y + t * dy)
    }

    /// Compass bearing in degrees of the segment a→b in local metres (x east, y north).
    private static func bearing(from a: (x: Double, y: Double), to b: (x: Double, y: Double)) -> Double {
        let degrees = atan2(b.x - a.x, b.y - a.y) * 180 / .pi
        return degrees < 0 ? degrees + 360 : degrees
    }

    // MARK: File format

    struct DataFile: Decodable {
        let version: Int
        let generated: String
        let defaultKmh: Int
        let roads: [RawRoad]
    }

    struct RawRoad: Decodable {
        let n: String?
        let h: String
        let k: Int
        let p: Int
        let c: [[Double]]
    }
}
