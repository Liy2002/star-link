import { useEffect, useMemo, useRef, useState } from 'react'
import * as echarts from 'echarts'
import {
  BoundingSphere,
  Cartesian2,
  Cartesian3,
  Color,
  DistanceDisplayCondition,
  HeadingPitchRange,
  HeightReference,
  HorizontalOrigin,
  GridImageryProvider,
  ImageryLayer,
  Ion,
  IonWorldImageryStyle,
  LabelStyle,
  Matrix3,
  Math as CesiumMath,
  NearFarScalar,
  OpenStreetMapImageryProvider,
  PolygonHierarchy,
  PolylineGlowMaterialProperty,
  PostProcessStage,
  Quaternion,
  ScreenSpaceEventType,
  TileMapServiceImageryProvider,
  VerticalOrigin,
  Viewer,
  buildModuleUrl,
  createWorldImageryAsync,
} from 'cesium'
import 'cesium/Build/Cesium/Widgets/widgets.css'
import {
  Activity,
  Bell,
  Box,
  ChartNoAxesCombined,
  ChevronRight,
  CircleGauge,
  Crosshair,
  Database,
  Plane,
  Expand,
  Focus,
  Layers3,
  LocateFixed,
  Map as MapIcon,
  Maximize2,
  Menu,
  Minus,
  Pause,
  Play,
  Plus,
  Radio,
  RefreshCcw,
  RotateCcw,
  Satellite,
  ScanLine,
  Search,
  Settings,
  ShieldCheck,
  Signal,
  SlidersHorizontal,
  Target,
  TowerControl,
  Wifi,
  X,
  Zap,
} from 'lucide-react'
import { useRealtimeFeed } from './hooks/useRealtimeFeed.js'
import {
  beamColors,
  cells,
  directionAssets,
  hourlyDetections,
  satellites,
  terminals,
} from './data/mockData.js'

const NAV_ITEMS = [
  { id: 'downlink', label: '下行监测', icon: Satellite },
  { id: 'uplink', label: '上行测向', icon: Crosshair },
  { id: 'situation', label: '态势管理', icon: ChartNoAxesCombined },
]

function LiquidButton({ children, icon: Icon, className = '', active = false, ...props }) {
  return (
    <button className={`liquid-button ${active ? 'is-active' : ''} ${className}`} {...props}>
      {Icon ? <Icon size={15} strokeWidth={1.8} aria-hidden="true" /> : null}
      <span>{children}</span>
    </button>
  )
}

function IconButton({ label, icon: Icon, active = false, className = '', ...props }) {
  return (
    <button
      className={`liquid-icon-button ${active ? 'is-active' : ''} ${className}`}
      aria-label={label}
      title={label}
      {...props}
    >
      <Icon size={17} strokeWidth={1.7} aria-hidden="true" />
    </button>
  )
}

function StatusDot({ tone = 'cyan', pulse = false }) {
  return <span className={`status-dot status-${tone} ${pulse ? 'is-pulsing' : ''}`} aria-hidden="true" />
}

function Panel({ title, titleMeta, eyebrow, action, className = '', children }) {
  return (
    <section className={`panel ${className}`}>
      <header className="panel-header">
        <div className="panel-title-wrap">
          <div>
            {eyebrow ? <span className="panel-eyebrow">{eyebrow}</span> : null}
            <h2><span className="panel-title-text">{title}</span>{titleMeta ? <small className="panel-title-meta">{titleMeta}</small> : null}</h2>
          </div>
        </div>
        {action ? <div className="panel-action">{action}</div> : null}
      </header>
      <div className="panel-body">{children}</div>
    </section>
  )
}

function Clock() {
  const [now, setNow] = useState(new Date())
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000)
    return () => window.clearInterval(timer)
  }, [])
  return (
    <div className="clock" aria-label={`当前时间 ${now.toLocaleTimeString('zh-CN')}`}>
      <span>{now.toLocaleDateString('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit' }).replaceAll('/', '.')}</span>
      <strong>{now.toLocaleTimeString('zh-CN', { hour12: false })}</strong>
    </div>
  )
}

function BrandMark() {
  return (
    <div className="brand-mark" aria-hidden="true">
      <span className="brand-orbit orbit-a" />
      <span className="brand-orbit orbit-b" />
      <span className="brand-core" />
    </div>
  )
}

function NavRail({ current, onChange, expanded, onToggle }) {
  return (
    <aside className={`nav-rail ${expanded ? 'is-expanded' : ''}`} aria-label="主导航">
      <button className="nav-mobile-toggle" onClick={onToggle} aria-label={expanded ? '收起导航' : '展开导航'}>
        {expanded ? <X size={19} /> : <Menu size={19} />}
      </button>
      <nav>
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon
          return (
            <button
              key={item.id}
              className={`nav-item ${current === item.id ? 'is-active' : ''}`}
              onClick={() => onChange(item.id)}
              aria-label={item.label}
              aria-current={current === item.id ? 'page' : undefined}
            >
              <span className="nav-icon"><Icon size={19} strokeWidth={1.7} /></span>
              <span className="nav-copy"><strong>{item.label}</strong></span>
            </button>
          )
        })}
      </nav>
      <div className="nav-spacer" />
      <button className="nav-item nav-secondary" aria-label="数据中心">
        <span className="nav-icon"><Database size={18} strokeWidth={1.7} /></span>
        <span className="nav-copy"><strong>数据中心</strong></span>
      </button>
      <button className="nav-item nav-secondary" aria-label="系统设置">
        <span className="nav-icon"><Settings size={18} strokeWidth={1.7} /></span>
        <span className="nav-copy"><strong>系统设置</strong></span>
      </button>
      <div className="operator-badge" title="当前操作员">
        <span>LY</span>
        <div><strong>操作员 07</strong><small>权限等级 A3</small></div>
      </div>
    </aside>
  )
}

function SatelliteRow({ satellite, selected, color, onToggle }) {
  const passStart = -15 + satellite.start * 0.3
  const passEnd = passStart + satellite.width * 0.3
  const passState = satellite.active
    ? '过顶中'
    : passStart > 0
      ? `${Math.ceil(passStart)}m 后`
      : '已过顶'
  return (
    <button
      className={`satellite-row ${selected ? 'is-selected' : ''}`}
      onClick={onToggle}
      aria-pressed={selected}
      aria-label={`${satellite.id}，距离 ${satellite.distance} 公里，波束 ${satellite.beam}，中心 ${satellite.center}，过顶窗口 ${passStart.toFixed(1)} 到 ${passEnd.toFixed(1)} 分钟，${passState}`}
      style={{ '--beam-color': color }}
    >
      <div className="satellite-row-main">
        <div>
          <strong>{satellite.id}</strong>
          <small>{satellite.center}</small>
        </div>
        <span className="distance">{satellite.distance}<small> km</small></span>
        <span className="beam-id" title={`波束 ID：${satellite.beam}`} aria-label={`波束 ID ${satellite.beam}`}>{satellite.beam}</span>
      </div>
      <div className="pass-timeline">
        <span className="pass-track" aria-hidden="true">
          <span className="timeline-axis" />
          <span className="now-marker" />
          <span
            className={`pass-window ${satellite.active ? 'is-active' : ''}`}
            style={{ left: `${satellite.start}%`, width: `${satellite.width}%` }}
          />
        </span>
        <span className={`pass-state ${satellite.active ? 'is-active' : ''}`}>{passState}</span>
      </div>
    </button>
  )
}

function CellRow({ cell, selected, onSelect }) {
  return (
    <button className={`cell-row ${selected ? 'is-selected' : ''}`} onClick={onSelect} aria-pressed={selected}>
      <div><strong>{cell.id}</strong><small>{cell.location}</small></div>
      <div className="cell-meta"><strong>{cell.quality}%</strong><small>{cell.time}</small></div>
    </button>
  )
}

const ORBIT_CONFIGS = [
  { altitude: 380000, inclination: 35, offset: [-0.48, 0.28], displayPhase: -64, descending: false, layer: 'L1 低轨', color: '#32D6FF' },
  { altitude: 455000, inclination: 41, offset: [0.56, 0.2], displayPhase: -43, descending: true, layer: 'L1 低轨', color: '#25B8FF' },
  { altitude: 560000, inclination: 48, offset: [-0.42, -0.36], displayPhase: -22, descending: false, layer: 'L2 中低轨', color: '#2A91FF' },
  { altitude: 690000, inclination: 54, offset: [0.38, -0.42], displayPhase: 18, descending: true, layer: 'L2 中低轨', color: '#407DFF' },
  { altitude: 840000, inclination: 61, offset: [-0.62, 0.14], displayPhase: 39, descending: false, layer: 'L3 中轨', color: '#3EC9F5' },
  { altitude: 1010000, inclination: 69, offset: [0.5, 0.34], displayPhase: 61, descending: true, layer: 'L3 中轨', color: '#3077E8' },
  { altitude: 1220000, inclination: 78, offset: [-0.32, -0.5], displayPhase: 84, descending: false, layer: 'L4 高轨', color: '#53E1E5' },
  { altitude: 1480000, inclination: 87, offset: [0.44, -0.22], displayPhase: 110, descending: true, layer: 'L4 高轨', color: '#3569D8' },
]

const SATELLITE_LABEL_OFFSETS = [
  [-18, -20], [-14, -30], [10, -32], [18, -20],
  [20, 6], [16, 24], [-10, 30], [-18, 18],
]

const BEAM_LABEL_PLACEMENTS = [
  { circleIndex: 60, offset: [0, -16], horizontalOrigin: HorizontalOrigin.CENTER, verticalOrigin: VerticalOrigin.BOTTOM },
  { circleIndex: 30, offset: [16, -20], horizontalOrigin: HorizontalOrigin.LEFT, verticalOrigin: VerticalOrigin.BOTTOM },
  { circleIndex: 90, offset: [-16, -20], horizontalOrigin: HorizontalOrigin.RIGHT, verticalOrigin: VerticalOrigin.BOTTOM },
  { circleIndex: 0, offset: [16, 0], horizontalOrigin: HorizontalOrigin.LEFT, verticalOrigin: VerticalOrigin.CENTER },
  { circleIndex: 120, offset: [-16, 0], horizontalOrigin: HorizontalOrigin.RIGHT, verticalOrigin: VerticalOrigin.CENTER },
  { circleIndex: 210, offset: [14, 10], horizontalOrigin: HorizontalOrigin.LEFT, verticalOrigin: VerticalOrigin.TOP },
  { circleIndex: 150, offset: [-14, 10], horizontalOrigin: HorizontalOrigin.RIGHT, verticalOrigin: VerticalOrigin.TOP },
  { circleIndex: 180, offset: [0, 16], horizontalOrigin: HorizontalOrigin.CENTER, verticalOrigin: VerticalOrigin.TOP },
]

function getBeamLabelPlacement(index, containerWidth = 900) {
  const placement = BEAM_LABEL_PLACEMENTS[index % BEAM_LABEL_PLACEMENTS.length]
  const scale = containerWidth < 560 ? 0.82 : containerWidth < 800 ? 0.92 : containerWidth < 1200 ? 1 : 1.08
  return {
    ...placement,
    pixelOffset: new Cartesian2(
      Math.round(placement.offset[0] * scale),
      Math.round(placement.offset[1] * scale),
    ),
  }
}

function getCesiumVisualMetrics(containerWidth = 900) {
  if (containerWidth < 560) {
    return { satelliteLabel: 12, auxiliaryLabel: 12, satellite: 42, selectedSatellite: 62, mutedSatellite: 31 }
  }
  if (containerWidth < 800) {
    return { satelliteLabel: 13, auxiliaryLabel: 13, satellite: 48, selectedSatellite: 70, mutedSatellite: 34 }
  }
  if (containerWidth < 1200) {
    return { satelliteLabel: 14, auxiliaryLabel: 14, satellite: 54, selectedSatellite: 78, mutedSatellite: 38 }
  }
  return { satelliteLabel: 15, auxiliaryLabel: 15, satellite: 60, selectedSatellite: 86, mutedSatellite: 42 }
}

function cesiumLabelFont(size) {
  return `700 ${size}px Arial, "Microsoft YaHei", sans-serif`
}

function getSatelliteCenter(satellite) {
  const values = satellite?.center.match(/-?[\d.]+/g)?.map(Number)
  return values?.length >= 2 ? { latitude: values[0], longitude: values[1] } : { latitude: 31.2304, longitude: 121.4737 }
}

function getOrbitDefinition(satellite, index, altitudeOverride) {
  const config = ORBIT_CONFIGS[index % ORBIT_CONFIGS.length]
  const center = getSatelliteCenter(satellite)
  const targetLatitude = center.latitude + config.offset[1]
  const targetLongitude = center.longitude + config.offset[0]
  const inclination = CesiumMath.toRadians(config.inclination)
  const latitude = CesiumMath.toRadians(targetLatitude)
  const basePhase = Math.asin(CesiumMath.clamp(Math.sin(latitude) / Math.sin(inclination), -0.999, 0.999))
  const phase = config.descending ? Math.PI - basePhase : basePhase
  const longitudeAlongOrbit = Math.atan2(
    Math.sin(phase) * Math.cos(inclination),
    Math.cos(phase),
  )
  return {
    inclination,
    ascendingNode: CesiumMath.negativePiToPi(CesiumMath.toRadians(targetLongitude) - longitudeAlongOrbit),
    phase,
    altitude: altitudeOverride ?? config.altitude,
    layer: config.layer,
    color: config.color,
    displayPhase: config.displayPhase,
  }
}

function orbitGeodeticPosition(definition, phase = definition.phase) {
  const sinPhase = Math.sin(phase)
  const cosPhase = Math.cos(phase)
  const latitude = Math.asin(sinPhase * Math.sin(definition.inclination))
  const longitude = definition.ascendingNode + Math.atan2(
    sinPhase * Math.cos(definition.inclination),
    cosPhase,
  )
  return {
    longitude: CesiumMath.negativePiToPi(longitude),
    latitude,
    altitude: definition.altitude,
  }
}

function getSatelliteVisualPosition(satellite, index, nearCoverage = false) {
  const definition = getOrbitDefinition(satellite, index)
  const phase = nearCoverage
    ? definition.phase
    : definition.phase + CesiumMath.toRadians(definition.displayPhase)
  const position = orbitGeodeticPosition(definition, phase)
  return {
    longitude: CesiumMath.toDegrees(position.longitude),
    latitude: CesiumMath.toDegrees(position.latitude),
    altitude: position.altitude,
    layer: definition.layer,
    color: definition.color,
  }
}

function flyCesiumCamera(viewer, mode, immediate = false) {
  if (!viewer || viewer.isDestroyed()) return
  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  const duration = immediate || reducedMotion ? 0 : 1.45
  if (mode === 'city') {
    viewer.camera.flyTo({
      destination: Cartesian3.fromDegrees(121.4737, 31.2304, 235000),
      orientation: {
        heading: CesiumMath.toRadians(8),
        pitch: CesiumMath.toRadians(-58),
        roll: 0,
      },
      duration,
    })
  } else {
    viewer.camera.flyTo({
      destination: Cartesian3.fromDegrees(105, 30, 18_700_000),
      orientation: {
        heading: 0,
        pitch: CesiumMath.toRadians(-90),
        roll: 0,
      },
      duration,
    })
  }
}

function createOrbitPositions(satellite, index, altitudeOverride) {
  const definition = getOrbitDefinition(satellite, index, altitudeOverride)
  const values = []
  for (let step = -180; step <= 180; step += 2) {
    const position = orbitGeodeticPosition(definition, definition.phase + CesiumMath.toRadians(step))
    values.push(
      CesiumMath.toDegrees(position.longitude),
      CesiumMath.toDegrees(position.latitude),
      position.altitude,
    )
  }
  return Cartesian3.fromDegreesArrayHeights(values)
}

const ORBIT_NODE_STEPS = [35, 145]

function createBeamConeTransform(satellitePosition, longitude, latitude) {
  const groundPosition = Cartesian3.fromDegrees(longitude, latitude, BEAM_COVERAGE_HEIGHT)
  const axis = Cartesian3.subtract(satellitePosition, groundPosition, new Cartesian3())
  const length = Cartesian3.magnitude(axis)
  const zAxis = Cartesian3.normalize(axis, new Cartesian3())
  const referenceAxis = Math.abs(Cartesian3.dot(zAxis, Cartesian3.UNIT_Z)) > 0.96
    ? Cartesian3.UNIT_X
    : Cartesian3.UNIT_Z
  const xAxis = Cartesian3.normalize(Cartesian3.cross(referenceAxis, zAxis, new Cartesian3()), new Cartesian3())
  const yAxis = Cartesian3.normalize(Cartesian3.cross(zAxis, xAxis, new Cartesian3()), new Cartesian3())
  const rotation = Matrix3.clone(Matrix3.IDENTITY, new Matrix3())
  Matrix3.setColumn(rotation, 0, xAxis, rotation)
  Matrix3.setColumn(rotation, 1, yAxis, rotation)
  Matrix3.setColumn(rotation, 2, zAxis, rotation)
  return {
    position: Cartesian3.midpoint(satellitePosition, groundPosition, new Cartesian3()),
    orientation: Quaternion.fromRotationMatrix(rotation),
    length,
  }
}

function coverageFramePoints(satellitePosition, longitude, latitude, radiusMeters) {
  const points = [satellitePosition, Cartesian3.fromDegrees(longitude, latitude, BEAM_COVERAGE_HEIGHT)]
  const latitudeScale = radiusMeters / 111320
  const longitudeScale = radiusMeters / (111320 * Math.cos(CesiumMath.toRadians(latitude)))
  for (let index = 0; index < 12; index += 1) {
    const angle = CesiumMath.toRadians(index * 30)
    points.push(Cartesian3.fromDegrees(
      longitude + Math.cos(angle) * longitudeScale,
      latitude + Math.sin(angle) * latitudeScale,
      BEAM_COVERAGE_HEIGHT,
    ))
  }
  return points
}

function createCoverageCirclePositions(longitude, latitude, radiusMeters, height = BEAM_COVERAGE_HEIGHT) {
  const values = []
  const latitudeScale = radiusMeters / 111320
  const longitudeScale = radiusMeters / (111320 * Math.cos(CesiumMath.toRadians(latitude)))
  const segments = 240
  for (let index = 0; index <= segments; index += 1) {
    const angle = CesiumMath.toRadians((index / segments) * 360)
    values.push(
      longitude + Math.cos(angle) * longitudeScale,
      latitude + Math.sin(angle) * latitudeScale,
      height,
    )
  }
  return Cartesian3.fromDegreesArrayHeights(values)
}

function focusSatelliteCoverage(viewer, entry, satellite) {
  if (!viewer || viewer.isDestroyed() || !entry || !satellite) return
  const parts = satellite.center.match(/[\d.]+/g)?.map(Number)
  if (!parts) return
  const [latitude, longitude] = parts
  const frame = BoundingSphere.fromPoints(
    coverageFramePoints(entry.position, longitude, latitude, satellite.radiusKm * 1000),
  )
  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  viewer.camera.flyToBoundingSphere(frame, {
    duration: reducedMotion ? 0 : 1.15,
    offset: new HeadingPitchRange(
      0,
      CesiumMath.toRadians(-90),
      Math.max(frame.radius * 3.15, 860_000),
    ),
  })
}

function focusSelectedCoverages(viewer, selectedIds, satelliteEntries) {
  if (!viewer || viewer.isDestroyed() || !selectedIds.length) return
  const coverages = []
  let highestOrbit = 0
  selectedIds.forEach((id) => {
    const satellite = satellites.find((item) => item.id === id)
    const entry = satelliteEntries.get(id)
    const parts = satellite?.center.match(/[\d.]+/g)?.map(Number)
    if (!satellite || !entry || !parts) return
    const [latitude, longitude] = parts
    const satelliteIndex = satellites.findIndex((item) => item.id === id)
    highestOrbit = Math.max(highestOrbit, getOrbitDefinition(satellite, satelliteIndex).altitude)
    coverages.push({ latitude, longitude, radiusMeters: satellite.radiusKm * 1000 })
  })
  if (!coverages.length) return
  const centerLatitude = coverages.reduce((total, item) => total + item.latitude, 0) / coverages.length
  const centerLongitude = coverages.reduce((total, item) => total + item.longitude, 0) / coverages.length
  const longitudeScale = Math.cos(CesiumMath.toRadians(centerLatitude))
  const footprintRadius = coverages.reduce((largest, item) => {
    const northMeters = (item.latitude - centerLatitude) * 111320
    const eastMeters = (item.longitude - centerLongitude) * 111320 * longitudeScale
    return Math.max(largest, Math.hypot(northMeters, eastMeters) + item.radiusMeters)
  }, 0)
  const cameraHeight = CesiumMath.clamp(
    Math.max(
      selectedIds.length > 1 ? 2_350_000 : 1_950_000,
      highestOrbit + 780_000,
      footprintRadius * 7.2,
    ),
    1_950_000,
    5_400_000,
  )
  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  viewer.camera.flyTo({
    destination: Cartesian3.fromDegrees(centerLongitude, centerLatitude, cameraHeight),
    orientation: {
      heading: 0,
      pitch: CesiumMath.toRadians(-90),
      roll: 0,
    },
    duration: reducedMotion ? 0 : 1.15,
  })
}

const BEAM_COVERAGE_HEIGHT = 1400
const BEAM_RING_HEIGHT = BEAM_COVERAGE_HEIGHT + 280
const CELL_HIGHLIGHT_HEIGHT = 180

function createHexagonCoordinates(longitude, latitude, radiusMeters = 5200) {
  const coordinates = []
  const latScale = radiusMeters / 111320
  const lonScale = radiusMeters / (111320 * Math.cos(CesiumMath.toRadians(latitude)))
  for (let i = 0; i < 6; i += 1) {
    const angle = CesiumMath.toRadians(60 * i + 30)
    coordinates.push([
      longitude + Math.cos(angle) * lonScale,
      latitude + Math.sin(angle) * latScale,
    ])
  }
  return coordinates
}

function createHexagonPositions(coordinates, height = CELL_HIGHLIGHT_HEIGHT, close = false) {
  const vertices = close ? [...coordinates, coordinates[0]] : coordinates
  return Cartesian3.fromDegreesArrayHeights(
    vertices.flatMap(([longitude, latitude]) => [longitude, latitude, height]),
  )
}

function createHexagon(longitude, latitude, radiusMeters = 5200) {
  return createHexagonPositions(createHexagonCoordinates(longitude, latitude, radiusMeters))
}

function focusCellPolygon(viewer, longitude, latitude, radiusMeters = 5200) {
  if (!viewer || viewer.isDestroyed()) return
  const frame = BoundingSphere.fromPoints([
    Cartesian3.fromDegrees(longitude, latitude, CELL_HIGHLIGHT_HEIGHT),
    ...createHexagon(longitude, latitude, radiusMeters),
  ])
  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  viewer.camera.flyToBoundingSphere(frame, {
    duration: reducedMotion ? 0 : 0.95,
    offset: new HeadingPitchRange(
      CesiumMath.toRadians(0),
      CesiumMath.toRadians(-76),
      Math.max(frame.radius * 7.5, 54_000),
    ),
  })
}

function CesiumGlobe({ selectedIds, selectedCell, layersVisible, resetSignal, mode, onReady, onCameraChange, onBlankClick }) {
  const mountRef = useRef(null)
  const viewerRef = useRef(null)
  const naturalLayerRef = useRef(null)
  const globeGridLayerRef = useRef(null)
  const globeToneStageRef = useRef(null)
  const osmLayerRef = useRef(null)
  const satelliteEntitiesRef = useRef(new globalThis.Map())
  const beamEntitiesRef = useRef([])
  const cellEntityRef = useRef(null)
  const previousSelectedIdsRef = useRef(selectedIds)
  const selectedIdsRef = useRef(selectedIds)
  const selectedCellRef = useRef(selectedCell)
  const modeRef = useRef(mode)
  const readyRef = useRef(onReady)
  const cameraChangeRef = useRef(onCameraChange)
  const blankClickRef = useRef(onBlankClick)
  const [loading, setLoading] = useState(true)

  useEffect(() => { modeRef.current = mode }, [mode])
  useEffect(() => { selectedIdsRef.current = selectedIds }, [selectedIds])
  useEffect(() => { selectedCellRef.current = selectedCell }, [selectedCell])
  useEffect(() => { readyRef.current = onReady }, [onReady])
  useEffect(() => { cameraChangeRef.current = onCameraChange }, [onCameraChange])
  useEffect(() => { blankClickRef.current = onBlankClick }, [onBlankClick])

  useEffect(() => {
    const mount = mountRef.current
    if (!mount) return undefined
    let disposed = false
    let removeCameraListener = null
    let resizeObserver = null
    let creditObserver = null
    let resizeRecenterTimer = null
    let initialiseRetryTimer = null
    let initialiseAttempts = 0

    const initialise = async () => {
      if (disposed || document.hidden || (viewerRef.current && !viewerRef.current.isDestroyed())) return
      mount.replaceChildren()
      const viewer = new Viewer(mount, {
        animation: false,
        baseLayer: false,
        baseLayerPicker: false,
        fullscreenButton: false,
        geocoder: false,
        homeButton: false,
        infoBox: false,
        navigationHelpButton: false,
        sceneModePicker: false,
        selectionIndicator: false,
        timeline: false,
        scene3DOnly: true,
        shouldAnimate: false,
        requestRenderMode: true,
        maximumRenderTimeChange: Number.POSITIVE_INFINITY,
        contextOptions: {
          webgl: {
            alpha: false,
            antialias: true,
            preserveDrawingBuffer: false,
            powerPreference: 'high-performance',
          },
        },
      })
      if (disposed) {
        viewer.destroy()
        return
      }
      viewerRef.current = viewer
      viewer.useBrowserRecommendedResolution = false
      viewer.resolutionScale = Math.min(Math.max(window.devicePixelRatio || 1, 1.2), 1.5)
      viewer.scene.backgroundColor = Color.fromCssColorString('#020713')
      viewer.scene.highDynamicRange = false
      viewer.scene.postProcessStages.fxaa.enabled = true
      viewer.scene.msaaSamples = 2
      viewer.scene.shadowMap.enabled = false
      viewer.scene.globe.baseColor = Color.fromCssColorString('#020B20')
      viewer.scene.globe.enableLighting = false
      viewer.scene.globe.dynamicAtmosphereLighting = false
      viewer.scene.globe.dynamicAtmosphereLightingFromSun = false
      viewer.scene.globe.showGroundAtmosphere = true
      viewer.scene.globe.maximumScreenSpaceError = 1.05
      viewer.scene.globe.depthTestAgainstTerrain = false
      viewer.scene.fog.enabled = false
      viewer.scene.skyAtmosphere.show = true
      viewer.scene.skyAtmosphere.atmosphereLightIntensity = 12
      // Shift the natural cyan limb into a restrained deep-space blue halo.
      viewer.scene.skyAtmosphere.hueShift = 0.1
      viewer.scene.skyAtmosphere.saturationShift = 0.5
      viewer.scene.skyAtmosphere.brightnessShift = -0.14
      const bloom = viewer.scene.postProcessStages.bloom
      if (bloom?.uniforms) {
        bloom.enabled = false
        bloom.uniforms.glowOnly = false
        bloom.uniforms.contrast = 112
        bloom.uniforms.brightness = -0.72
        bloom.uniforms.delta = 1
        bloom.uniforms.sigma = 2.2
        bloom.uniforms.stepSize = 1
      }
      viewer.scene.sun.show = false
      viewer.scene.moon.show = false
      viewer.clock.shouldAnimate = true
      viewer.scene.screenSpaceCameraController.minimumZoomDistance = 1800
      viewer.scene.screenSpaceCameraController.maximumZoomDistance = 36_000_000
      viewer.cesiumWidget.screenSpaceEventHandler.removeInputAction(ScreenSpaceEventType.LEFT_DOUBLE_CLICK)
      viewer.cesiumWidget.screenSpaceEventHandler.setInputAction((movement) => {
        const picked = viewer.scene.pick(movement.position)
        if (!picked?.id) blankClickRef.current?.()
      }, ScreenSpaceEventType.LEFT_CLICK)

      const creditContainer = viewer.cesiumWidget.creditContainer
      const cleanCesiumCredits = () => {
        const expandLink = creditContainer?.querySelector('.cesium-credit-expand-link')
        if (expandLink && expandLink.textContent !== '地图数据来源') expandLink.textContent = '地图数据来源'
        creditContainer?.querySelectorAll('.cesium-credit-wrapper').forEach((wrapper) => {
          if (wrapper.textContent.includes("default ion access token")) wrapper.remove()
        })
      }
      cleanCesiumCredits()
      if (creditContainer) {
        creditObserver = new MutationObserver(cleanCesiumCredits)
        creditObserver.observe(creditContainer, { childList: true, subtree: true })
      }

      const ionToken = import.meta.env.VITE_CESIUM_ION_TOKEN?.trim()
      if (ionToken) Ion.defaultAccessToken = ionToken

      let globalProvider
      let isOfflineFallback = false
      try {
        globalProvider = await createWorldImageryAsync({
          style: IonWorldImageryStyle.AERIAL,
        })
      } catch (error) {
        console.warn('Cesium 全球航空影像加载失败，切换到内置地球底图。', error)
        isOfflineFallback = true
        globalProvider = await TileMapServiceImageryProvider.fromUrl(
          buildModuleUrl('Assets/Textures/NaturalEarthII'),
        )
      }
      if (disposed || document.hidden || viewer.isDestroyed()) {
        if (!viewer.isDestroyed()) viewer.destroy()
        viewerRef.current = null
        return
      }
      const globalLayer = viewer.imageryLayers.addImageryProvider(globalProvider)
      globalLayer.show = modeRef.current !== 'city'
      globalLayer.alpha = 1
      globalLayer.brightness = isOfflineFallback ? 1.02 : 0.98
      globalLayer.contrast = isOfflineFallback ? 1.24 : 1.3
      globalLayer.saturation = 0
      globalLayer.gamma = isOfflineFallback ? 0.94 : 0.92
      naturalLayerRef.current = globalLayer

      const globeGridLayer = viewer.imageryLayers.addImageryProvider(new GridImageryProvider({
        cells: 12,
        color: Color.fromCssColorString('#398DFF').withAlpha(0.1),
        glowColor: Color.fromCssColorString('#3ABFFF').withAlpha(0.014),
        glowWidth: 0.5,
        backgroundColor: Color.TRANSPARENT,
      }))
      globeGridLayer.show = modeRef.current !== 'city'
      globeGridLayer.alpha = 0.14
      globeGridLayerRef.current = globeGridLayer

      const globeToneStage = viewer.scene.postProcessStages.add(new PostProcessStage({
        name: 'deep-space-blue-globe-tone',
        fragmentShader: `
          uniform sampler2D colorTexture;
          uniform sampler2D depthTexture;
          in vec2 v_textureCoordinates;

          void main(void) {
            vec4 source = texture(colorTexture, v_textureCoordinates);
            float depth = czm_unpackDepth(texture(depthTexture, v_textureCoordinates));
            float isSceneGeometry = 1.0 - step(0.999999, depth);
            float luminance = dot(source.rgb, vec3(0.2126, 0.7152, 0.0722));

            float landSignal = smoothstep(0.035, 0.135, luminance);
            float landTexture = pow(clamp(luminance, 0.0, 1.0), 0.78);
            float fineDetail = clamp((abs(dFdx(luminance)) + abs(dFdy(luminance))) * 2.4, 0.0, 0.06);

            vec3 ocean = vec3(0.0015, 0.008, 0.036)
              + vec3(0.0, luminance * 0.014, luminance * 0.05);
            vec3 landLow = vec3(0.028, 0.066, 0.17);
            vec3 landHigh = vec3(0.22, 0.38, 0.64);
            vec3 land = mix(landLow, landHigh, smoothstep(0.028, 0.72, landTexture));
            float citySignal = smoothstep(0.36, 0.86, luminance);
            land += vec3(0.18, 0.43, 0.96) * fineDetail * 1.5;
            land += vec3(0.48, 0.66, 0.94) * citySignal * 0.13;
            land *= mix(0.94, 1.26, smoothstep(0.1, 0.56, luminance));
            vec3 earthColor = mix(ocean, land, landSignal);

            float blueBias = source.b - source.r;
            float signalStrength = max(source.g, source.b);
            float colorRange = max(source.r, max(source.g, source.b)) - min(source.r, min(source.g, source.b));
            float keepSignal = smoothstep(0.1, 0.25, blueBias)
              * smoothstep(0.07, 0.22, colorRange)
              * smoothstep(0.34, 0.7, signalStrength);
            float keepBrightNeutral = (1.0 - smoothstep(0.02, 0.11, colorRange)) * smoothstep(0.88, 0.995, luminance);
            vec3 styledGeometry = mix(earthColor, source.rgb, max(keepSignal, keepBrightNeutral));
            out_FragColor = vec4(mix(source.rgb, styledGeometry, isSceneGeometry), source.a);
          }
        `,
      }))
      globeToneStage.enabled = modeRef.current !== 'city'
      globeToneStageRef.current = globeToneStage

      const osmLayer = ImageryLayer.fromProviderAsync(
        Promise.resolve(new OpenStreetMapImageryProvider({ url: 'https://tile.openstreetmap.org/' })),
      )
      osmLayer.show = modeRef.current === 'city'
      osmLayer.alpha = 1
      osmLayer.brightness = 0.36
      osmLayer.contrast = 1.34
      osmLayer.saturation = 0.44
      osmLayer.gamma = 0.82
      viewer.imageryLayers.add(osmLayer)
      osmLayerRef.current = osmLayer

      const initialVisualMetrics = getCesiumVisualMetrics(mount.clientWidth)
      satellites.forEach((satellite, index) => {
        const isPrimaryOrbitTrack = true
        const orbitPositions = createOrbitPositions(satellite, index)
        const groundOrbitPositions = createOrbitPositions(satellite, index, 1200)
        const visual = getSatelliteVisualPosition(satellite, index)
        const position = Cartesian3.fromDegrees(visual.longitude, visual.latitude, visual.altitude)
        const orbitColor = Color.fromCssColorString(visual.color)
        const [labelOffsetX, labelOffsetY] = SATELLITE_LABEL_OFFSETS[index] ?? [14, 0]
        const track = viewer.entities.add({
          id: `orbit-${satellite.id}`,
          polyline: {
            positions: orbitPositions,
            width: 1.15,
            material: new PolylineGlowMaterialProperty({
              glowPower: 0.14,
              taperPower: 1,
              color: orbitColor.withAlpha(0.58),
            }),
          },
        })
        track.show = modeRef.current !== 'city' && isPrimaryOrbitTrack
        const orbitNodes = ORBIT_NODE_STEPS.map((step, nodeIndex) => {
          const node = viewer.entities.add({
            id: `orbit-node-${satellite.id}-${nodeIndex}`,
            position: orbitPositions[step],
            point: {
              pixelSize: 3.5,
              color: Color.fromCssColorString('#D9F2FF').withAlpha(0.94),
              outlineColor: Color.fromCssColorString(index % 2 ? '#208BFF' : '#2AB9FF').withAlpha(0.62),
              outlineWidth: 3,
              scaleByDistance: new NearFarScalar(1_500_000, 1.15, 28_000_000, 0.56),
              distanceDisplayCondition: new DistanceDisplayCondition(0, 28_000_000),
            },
          })
          node.show = modeRef.current !== 'city' && isPrimaryOrbitTrack
          return node
        })
        const groundTrack = viewer.entities.add({
          id: `ground-track-${satellite.id}`,
          polyline: {
            positions: groundOrbitPositions,
            width: 0.9,
            material: new PolylineGlowMaterialProperty({
              glowPower: 0.05,
              color: Color.fromCssColorString('#246BFE').withAlpha(0.28),
            }),
          },
        })
        groundTrack.show = modeRef.current === 'city' && isPrimaryOrbitTrack
        const marker = viewer.entities.add({
          id: satellite.id,
          position,
          billboard: {
            image: '/satellite-orbital.svg',
            width: initialVisualMetrics.satellite,
            height: Math.round(initialVisualMetrics.satellite * 0.64),
            color: Color.WHITE,
            scaleByDistance: new NearFarScalar(450000, 1.08, 26000000, 0.72),
            distanceDisplayCondition: new DistanceDisplayCondition(0, 24_000_000),
          },
          point: {
            show: false,
            pixelSize: 4,
            color: Color.fromCssColorString('#2DA8FF').withAlpha(0.72),
            outlineColor: Color.fromCssColorString('#D7FAFF'),
            outlineWidth: 1,
            scaleByDistance: new NearFarScalar(500000, 1.45, 22000000, 0.55),
          },
          label: {
            text: `${satellite.id}  ${satellite.beam}\n${visual.layer} · ${Math.round(visual.altitude / 1000)} km`,
            show: true,
            font: cesiumLabelFont(initialVisualMetrics.satelliteLabel),
            fillColor: Color.fromCssColorString('#DDE2E7'),
            outlineColor: Color.fromCssColorString('#0B1020'),
            outlineWidth: 3,
            style: LabelStyle.FILL_AND_OUTLINE,
            pixelOffset: new Cartesian2(labelOffsetX, labelOffsetY),
            horizontalOrigin: labelOffsetX < 0 ? HorizontalOrigin.RIGHT : HorizontalOrigin.LEFT,
            verticalOrigin: VerticalOrigin.CENTER,
            showBackground: true,
            backgroundColor: Color.BLACK.withAlpha(0.55),
            backgroundPadding: new Cartesian2(7, 4),
            scaleByDistance: new NearFarScalar(1_500_000, 1, 40_000_000, 0.5),
            translucencyByDistance: new NearFarScalar(1_500_000, 1, 40_000_000, 0.6),
            distanceDisplayCondition: new DistanceDisplayCondition(0, 24_000_000),
          },
        })
        satelliteEntitiesRef.current.set(satellite.id, {
          marker,
          track,
          groundTrack,
          orbitNodes,
          position,
          isPrimaryOrbitTrack,
        })
      })

      viewer.entities.add({
        id: 'SH-MSS-01',
        position: Cartesian3.fromDegrees(121.4737, 31.2304, 80),
        point: {
          pixelSize: 11,
          color: Color.fromCssColorString('#2DA8FF'),
          outlineColor: Color.WHITE,
          outlineWidth: 2,
          heightReference: HeightReference.RELATIVE_TO_GROUND,
        },
        label: {
          text: 'SH-MSS-01  监测站',
          font: cesiumLabelFont(initialVisualMetrics.auxiliaryLabel),
          fillColor: Color.fromCssColorString('#D4EEFF'),
          outlineColor: Color.BLACK,
          outlineWidth: 3,
          style: LabelStyle.FILL_AND_OUTLINE,
          pixelOffset: new Cartesian2(13, 16),
          verticalOrigin: VerticalOrigin.TOP,
          distanceDisplayCondition: new DistanceDisplayCondition(0, 4200000),
        },
      })
      viewer.entities.add({
        position: Cartesian3.fromDegrees(121.4737, 31.2304, 0),
        ellipse: {
          semiMajorAxis: 118000,
          semiMinorAxis: 118000,
          material: Color.fromCssColorString('#2DA8FF').withAlpha(0.025),
          outline: true,
          outlineColor: Color.fromCssColorString('#2DA8FF').withAlpha(0.52),
        },
      })

      const updateCameraReadout = () => {
        const position = viewer.camera.positionCartographic
        cameraChangeRef.current?.({
          height: position.height,
          latitude: CesiumMath.toDegrees(position.latitude),
          longitude: CesiumMath.toDegrees(position.longitude),
        })
      }
      const applyResponsiveCesiumVisuals = () => {
        const metrics = getCesiumVisualMetrics(mount.clientWidth)
        const activeSelection = selectedIdsRef.current
        satelliteEntitiesRef.current.forEach(({ marker }, id) => {
          const selected = activeSelection.includes(id)
          const iconWidth = selected
            ? metrics.selectedSatellite
            : activeSelection.length
              ? metrics.mutedSatellite
              : metrics.satellite
          marker.billboard.width = iconWidth
          marker.billboard.height = Math.round(iconWidth * 0.64)
          marker.label.font = cesiumLabelFont(metrics.satelliteLabel)
        })
        const station = viewer.entities.getById('SH-MSS-01')
        if (station?.label) station.label.font = cesiumLabelFont(metrics.auxiliaryLabel)
        viewer.entities.values.forEach((entity) => {
          if (!entity.label) return
          const entityId = `${entity.id}`
          if (entityId.startsWith('beam-label-')) {
            const beamIndex = Math.max(selectedIdsRef.current.indexOf(entityId.slice('beam-label-'.length)), 0)
            const placement = getBeamLabelPlacement(beamIndex, mount.clientWidth)
            entity.label.font = cesiumLabelFont(metrics.auxiliaryLabel)
            entity.label.pixelOffset = placement.pixelOffset
            entity.label.horizontalOrigin = placement.horizontalOrigin
            entity.label.verticalOrigin = placement.verticalOrigin
          } else if (entityId.startsWith('cell-')) {
            entity.label.font = cesiumLabelFont(metrics.auxiliaryLabel)
          }
        })
      }
      removeCameraListener = viewer.camera.moveEnd.addEventListener(updateCameraReadout)
      resizeObserver = new ResizeObserver(() => {
        viewer.resize()
        applyResponsiveCesiumVisuals()
        if (modeRef.current !== 'city' && !selectedIdsRef.current.length && !selectedCellRef.current) {
          window.clearTimeout(resizeRecenterTimer)
          resizeRecenterTimer = window.setTimeout(() => {
            if (!viewer.isDestroyed() && modeRef.current !== 'city' && !selectedIdsRef.current.length && !selectedCellRef.current) {
              viewer.resize()
              flyCesiumCamera(viewer, 'global', true)
              viewer.scene.requestRender()
            }
          }, 380)
        }
      })
      resizeObserver.observe(mount)
      applyResponsiveCesiumVisuals()

      const api = {
        zoomIn: () => viewer.camera.moveForward(Math.max(viewer.camera.positionCartographic.height * 0.24, 1200)),
        zoomOut: () => viewer.camera.moveBackward(Math.max(viewer.camera.positionCartographic.height * 0.24, 1200)),
        reset: () => flyCesiumCamera(viewer, modeRef.current),
      }
      readyRef.current?.(api)
      flyCesiumCamera(viewer, modeRef.current, true)
      updateCameraReadout()
      setLoading(false)
      initialiseAttempts = 0
      viewer.scene.requestRender()
    }

    const startInitialise = () => {
      if (disposed || document.hidden || (viewerRef.current && !viewerRef.current.isDestroyed())) return
      initialise().catch((error) => {
        console.error('Cesium 初始化失败', error)
        mount.replaceChildren()
        viewerRef.current = null
        initialiseAttempts += 1
        if (!disposed && !document.hidden && initialiseAttempts <= 3) {
          initialiseRetryTimer = window.setTimeout(startInitialise, 700 * initialiseAttempts)
          return
        }
        setLoading(false)
      })
    }

    const handleVisibilityChange = () => {
      const viewer = viewerRef.current
      if (document.hidden) {
        if (viewer && !viewer.isDestroyed()) viewer.useDefaultRenderLoop = false
        return
      }
      if (viewer && !viewer.isDestroyed()) {
        viewer.useDefaultRenderLoop = true
        viewer.resize()
        viewer.scene.requestRender()
      } else {
        setLoading(true)
        startInitialise()
      }
    }

    document.addEventListener('visibilitychange', handleVisibilityChange)
    startInitialise()

    return () => {
      disposed = true
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      window.clearTimeout(initialiseRetryTimer)
      window.clearTimeout(resizeRecenterTimer)
      resizeObserver?.disconnect()
      creditObserver?.disconnect()
      removeCameraListener?.()
      if (viewerRef.current && !viewerRef.current.isDestroyed()) viewerRef.current.destroy()
      viewerRef.current = null
      globeToneStageRef.current = null
      satelliteEntitiesRef.current.clear()
      beamEntitiesRef.current = []
    }
  }, [])

  useEffect(() => {
    const viewer = viewerRef.current
    if (!viewer || viewer.isDestroyed()) return
    if (osmLayerRef.current) osmLayerRef.current.show = mode === 'city'
    if (naturalLayerRef.current) naturalLayerRef.current.show = mode !== 'city'
    if (globeGridLayerRef.current) globeGridLayerRef.current.show = mode !== 'city'
    if (globeToneStageRef.current) globeToneStageRef.current.enabled = mode !== 'city'
    if (viewer.scene.postProcessStages.bloom) viewer.scene.postProcessStages.bloom.enabled = false
    const hasSelection = selectedIdsRef.current.length > 0
    satelliteEntitiesRef.current.forEach(({ track, groundTrack, orbitNodes = [], isPrimaryOrbitTrack }, id) => {
      const showOrbit = layersVisible && (selectedIdsRef.current.includes(id) || (!hasSelection && isPrimaryOrbitTrack))
      track.show = mode !== 'city' && showOrbit
      groundTrack.show = mode === 'city' && showOrbit
      orbitNodes.forEach((node) => { node.show = mode !== 'city' && showOrbit })
    })
    beamEntitiesRef.current.forEach((entity) => {
      entity.show = layersVisible
    })
    flyCesiumCamera(viewer, mode)
    viewer.scene.requestRender()
  }, [mode])

  useEffect(() => {
    const viewer = viewerRef.current
    if (!viewer || viewer.isDestroyed()) return
    const hasSelection = selectedIdsRef.current.length > 0
    satelliteEntitiesRef.current.forEach(({ track, groundTrack, orbitNodes = [], isPrimaryOrbitTrack }, id) => {
      const showOrbit = layersVisible && (selectedIdsRef.current.includes(id) || (!hasSelection && isPrimaryOrbitTrack))
      track.show = modeRef.current !== 'city' && showOrbit
      groundTrack.show = modeRef.current === 'city' && showOrbit
      orbitNodes.forEach((node) => { node.show = modeRef.current !== 'city' && showOrbit })
    })
    beamEntitiesRef.current.forEach((entity) => {
      entity.show = layersVisible
    })
    viewer.scene.requestRender()
  }, [layersVisible])

  useEffect(() => {
    const viewer = viewerRef.current
    if (!viewer || viewer.isDestroyed()) return
    const hadSatelliteSelection = previousSelectedIdsRef.current.length > 0
    const newlySelectedId = selectedIds.find((id) => !previousSelectedIdsRef.current.includes(id))
    beamEntitiesRef.current.forEach((entity) => viewer.entities.remove(entity))
    beamEntitiesRef.current = []

    satelliteEntitiesRef.current.forEach((entry, id) => {
      const { marker, track, groundTrack, orbitNodes = [], isPrimaryOrbitTrack } = entry
      const selectedIndex = selectedIds.indexOf(id)
      const selected = selectedIndex >= 0
      const hasSelection = selectedIds.length > 0
      const satelliteIndex = satellites.findIndex((item) => item.id === id)
      const satellite = satellites[satelliteIndex]
      const visual = getSatelliteVisualPosition(satellite, satelliteIndex, selected)
      const visualPosition = Cartesian3.fromDegrees(visual.longitude, visual.latitude, visual.altitude)
      entry.position = visualPosition
      marker.position = visualPosition
      const orbitPositions = createOrbitPositions(satellite, satelliteIndex)
      track.polyline.positions = orbitPositions
      groundTrack.polyline.positions = createOrbitPositions(satellite, satelliteIndex, 1200)
      const color = Color.fromCssColorString(selected ? beamColors[selectedIndex % beamColors.length] : '#6F929E')
      const metrics = getCesiumVisualMetrics(mountRef.current?.clientWidth)
      marker.billboard.color = selected
        ? Color.WHITE
        : hasSelection
          ? Color.WHITE.withAlpha(0.42)
          : Color.WHITE.withAlpha(0.9)
      const iconWidth = selected
        ? metrics.selectedSatellite
        : hasSelection
          ? metrics.mutedSatellite
          : metrics.satellite
      marker.billboard.width = iconWidth
      marker.billboard.height = Math.round(iconWidth * 0.64)
      marker.label.font = cesiumLabelFont(metrics.satelliteLabel)
      marker.label.text = `${satellite.id}  ${satellite.beam}\n${visual.layer} · ${Math.round(visual.altitude / 1000)} km`
      const orbitConfig = ORBIT_CONFIGS[satelliteIndex % ORBIT_CONFIGS.length]
      const defaultLabelOffset = SATELLITE_LABEL_OFFSETS[satelliteIndex] ?? [14, 0]
      const labelOffsetX = selected ? (orbitConfig.offset[0] >= 0 ? 20 : -20) : defaultLabelOffset[0]
      const labelOffsetY = selected ? (orbitConfig.offset[1] >= 0 ? -23 : 23) : defaultLabelOffset[1]
      marker.label.pixelOffset = new Cartesian2(labelOffsetX, labelOffsetY)
      marker.label.horizontalOrigin = labelOffsetX < 0 ? HorizontalOrigin.RIGHT : HorizontalOrigin.LEFT
      marker.label.show = selected || !hasSelection
      marker.label.fillColor = selected ? Color.fromCssColorString('#FFFFFF') : Color.fromCssColorString('#DDE2E7')
      marker.label.backgroundColor = selected ? Color.fromCssColorString('#111720').withAlpha(0.82) : Color.fromCssColorString('#10151D').withAlpha(0.68)
      const showOrbit = layersVisible && (selected || (!hasSelection && isPrimaryOrbitTrack))
      track.show = modeRef.current !== 'city' && showOrbit
      groundTrack.show = modeRef.current === 'city' && showOrbit
      orbitNodes.forEach((node) => { node.show = modeRef.current !== 'city' && showOrbit })
      track.polyline.width = selected ? 2.1 : 0.85
      track.polyline.material = new PolylineGlowMaterialProperty({
        glowPower: selected ? 0.2 : 0.06,
        taperPower: 1,
        color: selected ? Color.fromCssColorString('#58D7FF').withAlpha(0.96) : Color.fromCssColorString(visual.color).withAlpha(0.58),
      })
      orbitNodes.forEach((node, nodeIndex) => {
        node.position = orbitPositions[ORBIT_NODE_STEPS[nodeIndex]]
        node.point.pixelSize = selected ? 5.5 : 3.5
        node.point.color = Color.fromCssColorString(selected ? '#FFFFFF' : '#D9F2FF').withAlpha(selected ? 1 : hasSelection ? 0.68 : 0.94)
        node.point.outlineColor = Color.fromCssColorString(selected ? '#58D6FF' : satelliteIndex % 2 ? '#208BFF' : '#2AB9FF').withAlpha(selected ? 0.88 : 0.62)
      })
      groundTrack.polyline.width = selected ? 2.3 : 0.9
      groundTrack.polyline.material = new PolylineGlowMaterialProperty({
        glowPower: selected ? 0.2 : 0.05,
        color: selected ? color.withAlpha(0.9) : Color.fromCssColorString(beamColors[satelliteIndex % beamColors.length]).withAlpha(0.25),
      })
    })

    selectedIds.forEach((id, index) => {
      const satellite = satellites.find((item) => item.id === id)
      const entry = satelliteEntitiesRef.current.get(id)
      const parts = satellite?.center.match(/[\d.]+/g)?.map(Number)
      if (!entry || !parts) return
      const latitude = parts[0]
      const longitude = parts[1]
      const color = Color.fromCssColorString(beamColors[index % beamColors.length])
      const metrics = getCesiumVisualMetrics(mountRef.current?.clientWidth)
      const labelPlacement = getBeamLabelPlacement(index, mountRef.current?.clientWidth)
      const coneTransform = createBeamConeTransform(entry.position, longitude, latitude)
      const coveragePositions = createCoverageCirclePositions(
        longitude,
        latitude,
        satellite.radiusKm * 1000,
        BEAM_RING_HEIGHT,
      )
      const innerCoveragePositions = createCoverageCirclePositions(
        longitude,
        latitude,
        satellite.radiusKm * 560,
        BEAM_RING_HEIGHT + 90,
      )
      const coverageHalo = viewer.entities.add({
        id: `beam-halo-${id}`,
        position: Cartesian3.fromDegrees(longitude, latitude, BEAM_COVERAGE_HEIGHT),
        ellipse: {
          semiMajorAxis: satellite.radiusKm * 1160,
          semiMinorAxis: satellite.radiusKm * 1160,
          height: BEAM_COVERAGE_HEIGHT,
          material: color.withAlpha(0.045),
          outline: false,
        },
      })
      const coverage = viewer.entities.add({
        id: `beam-${id}`,
        position: Cartesian3.fromDegrees(longitude, latitude, BEAM_COVERAGE_HEIGHT),
        ellipse: {
          semiMajorAxis: satellite.radiusKm * 1000,
          semiMinorAxis: satellite.radiusKm * 1000,
          height: BEAM_COVERAGE_HEIGHT,
          material: color.withAlpha(0.2),
          outline: false,
        },
      })
      const coverageCore = viewer.entities.add({
        id: `beam-core-${id}`,
        position: Cartesian3.fromDegrees(longitude, latitude, BEAM_COVERAGE_HEIGHT + 80),
        ellipse: {
          semiMajorAxis: satellite.radiusKm * 560,
          semiMinorAxis: satellite.radiusKm * 560,
          height: BEAM_COVERAGE_HEIGHT + 80,
          material: color.withAlpha(0.1),
          outline: false,
        },
      })
      const coverageCone = viewer.entities.add({
        id: `beam-cone-${id}`,
        position: coneTransform.position,
        orientation: coneTransform.orientation,
        cylinder: {
          length: coneTransform.length,
          topRadius: 0,
          bottomRadius: satellite.radiusKm * 1000,
          material: color.withAlpha(0.12),
          outline: false,
          numberOfVerticalLines: 0,
          slices: 64,
        },
      })
      const coverageLabel = viewer.entities.add({
        id: `beam-label-${id}`,
        position: coveragePositions[labelPlacement.circleIndex],
        label: {
          text: `${satellite.beam}  波束覆盖`,
          font: cesiumLabelFont(metrics.auxiliaryLabel),
          fillColor: color.brighten(0.25, new Color()),
          outlineColor: Color.BLACK,
          outlineWidth: 3,
          style: LabelStyle.FILL_AND_OUTLINE,
          pixelOffset: labelPlacement.pixelOffset,
          horizontalOrigin: labelPlacement.horizontalOrigin,
          verticalOrigin: labelPlacement.verticalOrigin,
          disableDepthTestDistance: Number.POSITIVE_INFINITY,
          distanceDisplayCondition: new DistanceDisplayCondition(0, 3500000),
        },
      })
      const coverageRingMaterial = new PolylineGlowMaterialProperty({
        glowPower: 0.22,
        taperPower: 1,
        color: color.withAlpha(0.98),
      })
      const coverageRing = viewer.entities.add({
        id: `beam-ring-${id}`,
        polyline: {
          positions: coveragePositions,
          width: 2.6,
          clampToGround: false,
          material: coverageRingMaterial,
          depthFailMaterial: coverageRingMaterial,
        },
      })
      const innerRingMaterial = new PolylineGlowMaterialProperty({
        glowPower: 0.16,
        taperPower: 1,
        color: color.withAlpha(0.62),
      })
      const coverageInnerRing = viewer.entities.add({
        id: `beam-inner-ring-${id}`,
        polyline: {
          positions: innerCoveragePositions,
          width: 1.35,
          clampToGround: false,
          material: innerRingMaterial,
          depthFailMaterial: innerRingMaterial,
        },
      })
      const targetMarker = viewer.entities.add({
        id: `beam-target-${id}`,
        position: Cartesian3.fromDegrees(longitude, latitude, BEAM_RING_HEIGHT + 180),
        point: {
          pixelSize: 6,
          color: Color.WHITE.withAlpha(0.94),
          outlineColor: color.withAlpha(0.9),
          outlineWidth: 4,
          disableDepthTestDistance: Number.POSITIVE_INFINITY,
        },
      })
      const guideMaterial = new PolylineGlowMaterialProperty({
        glowPower: 0.12,
        taperPower: 0.8,
        color: color.withAlpha(0.4),
      })
      const beamGuides = [30, 90, 150, 210].map((rimIndex, guideIndex) => viewer.entities.add({
        id: `beam-guide-${id}-${guideIndex}`,
        polyline: {
          positions: [entry.position, coveragePositions[rimIndex]],
          width: 0.9,
          material: guideMaterial,
          depthFailMaterial: guideMaterial,
        },
      }))
      const coverageEntities = [
        coverageHalo,
        coverage,
        coverageCore,
        coverageCone,
        coverageLabel,
        coverageRing,
        coverageInnerRing,
        targetMarker,
        ...beamGuides,
      ]
      coverageEntities.forEach((entity) => { entity.show = layersVisible })
      beamEntitiesRef.current.push(...coverageEntities)
    })
    if (newlySelectedId) {
      focusSelectedCoverages(viewer, selectedIds, satelliteEntitiesRef.current)
    } else if (hadSatelliteSelection && !selectedIds.length && modeRef.current !== 'city' && !selectedCellRef.current) {
      flyCesiumCamera(viewer, 'global')
    }
    previousSelectedIdsRef.current = selectedIds
    viewer.scene.requestRender()
  }, [selectedIds, layersVisible, loading])

  useEffect(() => {
    const viewer = viewerRef.current
    if (!viewer || viewer.isDestroyed()) return
    if (cellEntityRef.current) viewer.entities.remove(cellEntityRef.current)
    cellEntityRef.current = null
    if (selectedCell) {
      const metrics = getCesiumVisualMetrics(mountRef.current?.clientWidth)
      const [latitude, longitude] = selectedCell.location.split(',').map(Number)
      const hexagonCoordinates = createHexagonCoordinates(longitude, latitude)
      cellEntityRef.current = viewer.entities.add({
        id: `cell-${selectedCell.id}`,
        position: Cartesian3.fromDegrees(longitude, latitude, CELL_HIGHLIGHT_HEIGHT),
        polygon: {
          hierarchy: new PolygonHierarchy(createHexagonPositions(hexagonCoordinates)),
          material: Color.fromCssColorString('#2DA8FF').withAlpha(0.2),
          perPositionHeight: true,
          outline: false,
        },
        polyline: {
          positions: createHexagonPositions(hexagonCoordinates, CELL_HIGHLIGHT_HEIGHT, true),
          width: 4,
          material: new PolylineGlowMaterialProperty({
            glowPower: 0.2,
            color: Color.fromCssColorString('#2DA8FF').withAlpha(0.98),
          }),
        },
        label: {
          text: `${selectedCell.id}  小区`,
          font: cesiumLabelFont(metrics.auxiliaryLabel),
          fillColor: Color.fromCssColorString('#D4EEFF'),
          outlineColor: Color.BLACK,
          outlineWidth: 3,
          style: LabelStyle.FILL_AND_OUTLINE,
          pixelOffset: new Cartesian2(0, -20),
          distanceDisplayCondition: new DistanceDisplayCondition(0, 1800000),
        },
      })
      focusCellPolygon(viewer, longitude, latitude)
    }
    viewer.scene.requestRender()
  }, [selectedCell, mode, loading])

  useEffect(() => {
    if (resetSignal > 0) flyCesiumCamera(viewerRef.current, modeRef.current)
  }, [resetSignal])

  return (
    <div className="cesium-map-shell">
      <div ref={mountRef} className="cesium-map" role="application" aria-label="三维地球、城市地图、卫星轨迹及波束覆盖交互视图；点击空白区域显示或隐藏卡片栏" />
      {loading ? <div className="cesium-loading"><span /><small>正在加载三维地球与空间对象…</small></div> : null}
    </div>
  )
}

function MapPanel({ selectedIds, selectedCell, onClear, onBlankToggle }) {
  const [layersVisible, setLayersVisible] = useState(true)
  const [resetSignal, setResetSignal] = useState(0)
  const [mapMode, setMapMode] = useState('global')
  const [camera, setCamera] = useState({ height: 20_000_000, latitude: 30, longitude: 105 })
  const cesiumApiRef = useRef(null)
  const mapStageRef = useRef(null)
  const focusedSatellite = satellites.find((satellite) => satellite.id === selectedIds.at(-1))
  const focusedSatelliteIndex = focusedSatellite ? selectedIds.indexOf(focusedSatellite.id) : -1
  const focusedOrbitIndex = focusedSatellite ? satellites.findIndex((satellite) => satellite.id === focusedSatellite.id) : -1
  const focusedOrbit = focusedSatellite ? getOrbitDefinition(focusedSatellite, focusedOrbitIndex) : null
  const focusedPassStart = focusedSatellite ? -15 + focusedSatellite.start * 0.3 : 0
  const focusedPassEnd = focusedSatellite ? focusedPassStart + focusedSatellite.width * 0.3 : 0
  const focusedPassState = focusedSatellite
    ? focusedSatellite.active
      ? '过顶中'
      : focusedPassStart > 0
        ? `${Math.ceil(focusedPassStart)} 分钟后`
        : '已过顶'
    : ''

  const toggleFullscreen = async () => {
    if (document.fullscreenElement) await document.exitFullscreen?.()
    else await mapStageRef.current?.requestFullscreen?.()
  }

  return (
    <Panel
      className="map-panel"
      title={mapMode === 'city' ? '上海城市监测地图' : '空间态势感知'}
      icon={MapIcon}
      action={
        <div className="segmented-control" aria-label="地图模式">
          <button aria-pressed={mapMode === 'global'} className={mapMode === 'global' ? 'is-active' : ''} onClick={() => setMapMode('global')}>三维地球</button>
          <button aria-pressed={mapMode === 'city'} className={mapMode === 'city' ? 'is-active' : ''} onClick={() => setMapMode('city')}>城市地图</button>
        </div>
      }
    >
      <div ref={mapStageRef} className={`map-stage ${mapMode === 'city' ? 'is-city' : ''} ${focusedSatellite ? 'has-satellite-detail' : ''}`}>
        <CesiumGlobe
          selectedIds={selectedIds}
          selectedCell={selectedCell}
          layersVisible={layersVisible}
          resetSignal={resetSignal}
          mode={mapMode}
          onReady={(api) => { cesiumApiRef.current = api }}
          onCameraChange={setCamera}
          onBlankClick={onBlankToggle}
        />
        <div className="map-grid-overlay" aria-hidden="true" />
        <div className="map-coordinate north">{Math.abs(camera.latitude).toFixed(4)}° {camera.latitude >= 0 ? 'N' : 'S'}</div>
        <div className="map-coordinate east">{Math.abs(camera.longitude).toFixed(4)}° {camera.longitude >= 0 ? 'E' : 'W'}</div>
        {focusedSatellite ? (
          <aside
            className="satellite-detail-popover"
            aria-live="polite"
            aria-label={`${focusedSatellite.id} 卫星详细信息`}
            style={{ '--beam-color': beamColors[focusedSatelliteIndex % beamColors.length] }}
          >
            <div className="satellite-detail-head">
              <div><small>已选卫星</small><strong>{focusedSatellite.id}</strong></div>
              <span className="satellite-detail-beam">{focusedSatellite.beam}</span>
            </div>
            <div className="satellite-orbit-meta">
              <span>{focusedOrbit.layer}</span>
              <strong>轨道高度 {Math.round(focusedOrbit.altitude / 1000)} km</strong>
            </div>
            <div className="satellite-detail-metrics">
              <span><small>距离</small><strong>{focusedSatellite.distance}<em> km</em></strong></span>
              <span><small>覆盖半径</small><strong>{focusedSatellite.radiusKm}<em> km</em></strong></span>
              <span><small>运行状态</small><strong className={focusedSatellite.active ? 'is-active' : ''}>{focusedPassState}</strong></span>
            </div>
            <div className="satellite-detail-center">
              <small>波束中心位置</small>
              <strong>{focusedSatellite.center}</strong>
            </div>
            <div className="satellite-detail-pass">
              <span><small>过顶窗口</small><strong>{focusedPassStart.toFixed(1)}m</strong></span>
              <i><b style={{ left: `${focusedSatellite.start}%`, width: `${focusedSatellite.width}%` }} /></i>
              <span><strong>{focusedPassEnd.toFixed(1)}m</strong></span>
            </div>
            {selectedIds.length > 1 ? <div className="satellite-detail-count">已选择 {selectedIds.length} 颗 · 当前显示最近点击项</div> : null}
          </aside>
        ) : null}
        {selectedCell ? <div className="selected-cell-overlay"><span className="large-hex" />{selectedCell.id} 六边形小区已锁定</div> : null}
        <div className="map-toolbar">
          <IconButton label="放大地图" icon={Plus} onClick={() => cesiumApiRef.current?.zoomIn()} />
          <IconButton label="缩小地图" icon={Minus} onClick={() => cesiumApiRef.current?.zoomOut()} />
          <IconButton label="复位 Cesium 相机" icon={RotateCcw} onClick={() => setResetSignal((value) => value + 1)} />
          <IconButton label="显示轨迹与波束图层" icon={Layers3} active={layersVisible} onClick={() => setLayersVisible((value) => !value)} />
          <IconButton label="全屏地图" icon={Maximize2} onClick={toggleFullscreen} />
        </div>
        <div className="selection-strip">
          <div><small>当前选择</small><strong>{selectedIds.length + (selectedCell ? 1 : 0)} 个联动对象</strong></div>
          {(selectedIds.length || selectedCell) ? <button onClick={onClear}>清除选择</button> : <span>点击左侧卫星或小区开始联动</span>}
        </div>
      </div>
    </Panel>
  )
}

const SPECTRUM_MIN = 10.7
const SPECTRUM_MAX = 12.7
const SPECTRUM_BANDWIDTH = 0.25
const SPECTRUM_POINTS = 720
const BUSINESS_BANDS = [
  { id: 'DL-01', start: 10.92, end: 10.98, center: 10.95, level: 48 },
  { id: 'DL-02', start: 11.10, end: 11.18, center: 11.14, level: 66 },
  { id: 'DL-03', start: 11.38, end: 11.45, center: 11.415, level: 54 },
  { id: 'DL-04', start: 11.66, end: 11.75, center: 11.705, level: 59 },
  { id: 'DL-05', start: 11.94, end: 12.01, center: 11.975, level: 44 },
  { id: 'DL-06', start: 12.18, end: 12.28, center: 12.23, level: 63 },
  { id: 'DL-07', start: 12.48, end: 12.56, center: 12.52, level: 52 },
]
const NARROW_CARRIERS = [10.82, 11.29, 11.56, 11.86, 12.10, 12.39, 12.63]

function getSpectrumWindow(frame = 0) {
  const slots = Math.round((SPECTRUM_MAX - SPECTRUM_MIN) / SPECTRUM_BANDWIDTH)
  const slot = Math.abs(frame) % slots
  const start = SPECTRUM_MIN + slot * SPECTRUM_BANDWIDTH
  const end = Math.min(SPECTRUM_MAX, start + SPECTRUM_BANDWIDTH)
  return { slot, slots, start, end, center: (start + end) / 2 }
}

function createSpectrum(frame = 0, previous = null, updateWindow = null) {
  const points = previous ? previous.map((point) => [...point]) : []
  for (let i = 0; i <= SPECTRUM_POINTS; i += 1) {
    const freq = SPECTRUM_MIN + (i / SPECTRUM_POINTS) * (SPECTRUM_MAX - SPECTRUM_MIN)
    const shouldUpdate = !previous || !updateWindow || (freq >= updateWindow.start && freq <= updateWindow.end)
    if (!shouldUpdate) continue
    points[i] = [Number(freq.toFixed(4)), Number(simulateSpectrumPower(freq, i, frame).toFixed(2))]
  }
  return points
}

function simulateSpectrumPower(freq, index, frame) {
  const hash = Math.sin((index + 1) * 12.9898 + (frame + 2048) * 78.233) * 43758.5453
  const random = hash - Math.floor(hash)
  const baseline = 5 + random * 21 + (Math.sin(index * 0.83 + frame * 0.35) + 1) * 1.8
  const business = BUSINESS_BANDS.find((band) => freq >= band.start && freq <= band.end)
  const carrier = NARROW_CARRIERS.reduce((power, center, carrierIndex) => (
    power + (8 + (carrierIndex % 3) * 3) * Math.exp(-((freq - center) ** 2) / 0.000035)
  ), 0)
  if (!business) return Math.max(0, Math.min(42, baseline + carrier))
  const plateauNoise = (random - 0.5) * 7 + Math.sin(frame * 0.31 + index * 0.27) * 1.6
  return Math.max(0, Math.min(75, business.level + plateauNoise))
}

function SpectrumChart({ paused, frame, updateWindow, onWindowChange, resetSignal }) {
  const ref = useRef(null)
  const chartRef = useRef(null)
  const spectrumDataRef = useRef(createSpectrum())
  useEffect(() => {
    const chart = echarts.init(ref.current, null, { renderer: 'canvas' })
    chartRef.current = chart
    const initialWindow = getSpectrumWindow(0)
    chart.setOption({
      animation: false,
      backgroundColor: 'transparent',
      grid: { left: 48, right: 14, top: 10, bottom: 29 },
      tooltip: {
        trigger: 'axis',
        backgroundColor: 'rgba(4,14,39,.96)',
        borderColor: 'rgba(50,156,255,.72)',
        textStyle: { color: '#EAF6FF', fontSize: 12, fontFamily: 'Consolas, monospace' },
        valueFormatter: (value) => `${Number(value).toFixed(2)} dB`,
      },
      xAxis: {
        type: 'value', min: 10.7, max: 12.7, interval: SPECTRUM_BANDWIDTH,
        name: '频率 (GHz)', nameGap: 20,
        nameTextStyle: { color: '#8FAFD2', fontSize: 10, fontFamily: 'Arial, Microsoft YaHei, sans-serif' },
        axisLine: { lineStyle: { color: 'rgba(72,145,224,.66)' } }, axisTick: { show: false },
        axisLabel: { color: '#B8CDE7', fontFamily: 'Consolas, monospace', fontSize: 10, formatter: (v) => v.toFixed(2) },
        splitLine: { show: true, lineStyle: { color: 'rgba(46,102,174,.24)', width: 1, type: 'solid' } },
      },
      yAxis: {
        type: 'value', min: 0, max: 75, interval: 25,
        axisLine: { show: true, lineStyle: { color: 'rgba(72,145,224,.66)' } }, axisTick: { show: false },
        axisLabel: { color: '#B8CDE7', fontFamily: 'Consolas, monospace', fontSize: 10 },
        splitLine: { show: true, lineStyle: { color: 'rgba(46,102,174,.24)', width: 1, type: 'solid' } },
      },
      dataZoom: [{ type: 'inside', xAxisIndex: 0, start: 0, end: 100, zoomOnMouseWheel: true, moveOnMouseMove: true }],
      series: [{
        type: 'line', showSymbol: false, smooth: false, sampling: 'lttb', data: spectrumDataRef.current,
        lineStyle: { width: 1.1, color: '#2DA8FF', shadowBlur: 4, shadowColor: 'rgba(45,168,255,.28)' },
        markArea: {
          silent: true,
          itemStyle: { color: 'rgba(28,105,224,.13)', borderColor: 'rgba(79,174,255,.56)', borderWidth: 1 },
          label: { color: '#B9DEFF', fontSize: 10, fontFamily: 'Consolas, monospace', formatter: '250 MHz 局部刷新' },
          data: [[{ xAxis: initialWindow.start }, { xAxis: initialWindow.end }]],
        },
      }, {
        type: 'line', data: [], silent: true,
        markArea: {
          silent: true,
            label: { show: true, position: 'insideTop', color: '#F1F7FF', fontSize: 10, fontFamily: 'Arial, Microsoft YaHei, sans-serif' },
          data: BUSINESS_BANDS.map((band) => ([
            { name: band.id, xAxis: band.start, itemStyle: { color: 'rgba(235,245,255,.11)', borderColor: 'rgba(240,248,255,.28)', borderWidth: 1 } },
            { xAxis: band.end },
          ])),
        },
        markLine: {
          silent: true,
          symbol: 'none',
          label: { show: false },
          lineStyle: { color: 'rgba(242,248,255,.78)', width: 1, type: 'dashed' },
          data: BUSINESS_BANDS.map((band) => ({ xAxis: band.center })),
        },
      }],
    })
    const observer = new ResizeObserver(() => chart.resize())
    observer.observe(ref.current)
    return () => { observer.disconnect(); chart.dispose() }
  }, [])

  useEffect(() => {
    if (paused) return
    const currentWindow = getSpectrumWindow(frame)
    spectrumDataRef.current = createSpectrum(frame, spectrumDataRef.current, currentWindow)
    chartRef.current?.setOption({
      series: [{
        data: spectrumDataRef.current,
        markArea: {
          label: { formatter: `250 MHz · FRAME ${currentWindow.slot + 1}/${currentWindow.slots}` },
          data: [[{ xAxis: currentWindow.start }, { xAxis: currentWindow.end }]],
        },
      }],
    })
    onWindowChange(currentWindow)
  }, [frame, paused, onWindowChange])

  useEffect(() => {
    if (resetSignal > 0) chartRef.current?.dispatchAction({ type: 'dataZoom', dataZoomIndex: 0, start: 0, end: 100 })
  }, [resetSignal])

  return <div ref={ref} className="spectrum-chart" aria-label={`10.7 到 12.7 GHz 实时下行频谱；当前仅刷新 ${updateWindow.start.toFixed(3)} 到 ${updateWindow.end.toFixed(3)} GHz；可使用滚轮缩放和拖拽平移`} />
}

const WATERFALL_COLOR_STOPS = [
  [0, [1, 6, 26]],
  [0.18, [2, 18, 68]],
  [0.38, [3, 48, 140]],
  [0.58, [8, 91, 221]],
  [0.74, [40, 142, 255]],
  [0.88, [135, 204, 255]],
  [1, [236, 248, 255]],
]

function waterfallRgb(power) {
  const normalized = Math.max(0, Math.min(1, power / 75))
  let lower = WATERFALL_COLOR_STOPS[0]
  let upper = WATERFALL_COLOR_STOPS[WATERFALL_COLOR_STOPS.length - 1]
  for (let index = 1; index < WATERFALL_COLOR_STOPS.length; index += 1) {
    if (normalized <= WATERFALL_COLOR_STOPS[index][0]) {
      lower = WATERFALL_COLOR_STOPS[index - 1]
      upper = WATERFALL_COLOR_STOPS[index]
      break
    }
  }
  const ratio = (normalized - lower[0]) / Math.max(upper[0] - lower[0], 0.0001)
  return lower[1].map((value, index) => Math.round(value + (upper[1][index] - value) * ratio))
}

function WaterfallCanvas({ paused, frame, updateWindow }) {
  const ref = useRef(null)
  const rowRef = useRef(new Float32Array(SPECTRUM_POINTS + 1))

  const paintRow = (ctx, canvas, y, values) => {
    const image = ctx.createImageData(canvas.width, 1)
    for (let x = 0; x < canvas.width; x += 1) {
      const index = Math.min(SPECTRUM_POINTS, Math.floor((x / Math.max(canvas.width - 1, 1)) * SPECTRUM_POINTS))
      const [red, green, blue] = waterfallRgb(values[index])
      const offset = x * 4
      image.data[offset] = red
      image.data[offset + 1] = green
      image.data[offset + 2] = blue
      image.data[offset + 3] = 255
    }
    ctx.putImageData(image, 0, y)
  }

  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas.getContext('2d', { alpha: false })
    const resize = () => {
      canvas.width = Math.max(1, Math.floor(canvas.clientWidth))
      canvas.height = Math.max(1, Math.floor(canvas.clientHeight))
      ctx.fillStyle = '#01071B'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      const values = rowRef.current
      for (let y = canvas.height - 1; y >= 0; y -= 1) {
        const seedFrame = frame - y
        for (let index = 0; index <= SPECTRUM_POINTS; index += 1) {
          const freq = SPECTRUM_MIN + (index / SPECTRUM_POINTS) * (SPECTRUM_MAX - SPECTRUM_MIN)
          values[index] = simulateSpectrumPower(freq, index, seedFrame)
        }
        paintRow(ctx, canvas, canvas.height - 1 - y, values)
      }
    }
    const observer = new ResizeObserver(resize)
    observer.observe(canvas)
    resize()
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (paused) return
    const canvas = ref.current
    const ctx = canvas.getContext('2d', { alpha: false })
    if (!canvas.width || !canvas.height) return
    ctx.drawImage(canvas, 0, 0, canvas.width, canvas.height - 1, 0, 1, canvas.width, canvas.height - 1)
    const values = rowRef.current
    for (let index = 0; index <= SPECTRUM_POINTS; index += 1) {
      const freq = SPECTRUM_MIN + (index / SPECTRUM_POINTS) * (SPECTRUM_MAX - SPECTRUM_MIN)
      if (freq >= updateWindow.start && freq <= updateWindow.end) {
        values[index] = simulateSpectrumPower(freq, index, frame)
      }
    }
    paintRow(ctx, canvas, 0, values)
  }, [frame, paused, updateWindow.start, updateWindow.end])

  return <canvas ref={ref} className="waterfall-canvas" aria-label="10.7 到 12.7 GHz 历史频谱瀑布图，每帧新增一行" />
}

function SpectrumPanel({ realtime }) {
  const [paused, setPaused] = useState(false)
  const [updateWindow, setUpdateWindow] = useState(getSpectrumWindow(0))
  const [zoomResetSignal, setZoomResetSignal] = useState(0)
  return (
    <Panel
      className="spectrum-panel"
      title="下行实时频谱"
      titleMeta="10.700–12.700 GHz / RBW 100 kHz"
      icon={Signal}
      action={
        <div className="spectrum-actions">
          <span className="frame-rate"><StatusDot tone={paused ? 'amber' : 'cyan'} pulse={!paused} />{paused ? '已暂停' : '4.0 FPS'}</span>
          <IconButton label="复位频谱缩放" icon={RotateCcw} onClick={() => setZoomResetSignal((value) => value + 1)} />
          <IconButton label={paused ? '继续' : '暂停'} icon={paused ? Play : Pause} active={paused} onClick={() => setPaused((value) => !value)} />
        </div>
      }
    >
      <div className="spectrum-layout">
        <div className="spectrum-trace">
          <div className="chart-readouts chart-readouts-top"><span>REF <strong>75 dB</strong></span><span>PEAK <strong>68.4</strong></span><span>NOISE <strong>18.6</strong></span><span>OCC <strong>27.5%</strong></span><span>CH <strong>{BUSINESS_BANDS.length}</strong></span><span>UPDATE <strong>{updateWindow.start.toFixed(3)}–{updateWindow.end.toFixed(3)} GHz</strong></span></div>
          <SpectrumChart paused={paused} frame={realtime.frames} updateWindow={updateWindow} onWindowChange={setUpdateWindow} resetSignal={zoomResetSignal} />
          <div className="chart-readouts chart-readouts-bottom"><span>Center <strong>11.700 GHz</strong></span><span>Span <strong>2.000 GHz</strong></span><span>RBW <strong>100 kHz</strong></span><span>VBW <strong>100 kHz</strong></span><span>SWT <strong>67.5 ms</strong></span></div>
          <div className="chart-zoom-hint">滚轮缩放 · 拖拽平移</div>
        </div>
        <div className="waterfall-wrap">
            <div className="waterfall-title"><span><b>频谱检测</b><em>10.700–12.700 GHz</em></span><strong>{paused ? '已暂停' : '实时 · 每帧新增 1 行'}</strong></div>
          <span className="waterfall-time-label is-latest">最新</span>
          <span className="waterfall-time-label is-earliest">早期</span>
          <WaterfallCanvas paused={paused} frame={realtime.frames} updateWindow={updateWindow} />
          <div className="heat-scale" aria-label="信号强度色标"><span>0 dB</span><i /><span>75 dB</span></div>
        </div>
      </div>
    </Panel>
  )
}

function SelectedObjects({ selectedIds }) {
  return (
    <Panel
      className="selected-panel"
      title="卫星联动对象"
      icon={Focus}
      action={<span className="count-badge">{selectedIds.length || 0}</span>}
    >
      {!selectedIds.length ? (
        <div className="empty-selection"><ScanLine size={30} strokeWidth={1.2} /><strong>等待选择卫星</strong><span>可从左侧列表多选，地图波束将同步高亮</span></div>
      ) : (
        <div className="selected-list">
          {selectedIds.map((id, index) => {
            const sat = satellites.find((item) => item.id === id)
            return (
              <article key={id} className="selected-card" style={{ '--beam-color': beamColors[index % beamColors.length] }}>
                <div className="selected-card-top"><strong>{id}</strong><span>{sat.beam}</span></div>
                <div className="selected-metrics"><span><small>斜距</small>{sat.distance} km</span><span><small>仰角</small>{(42.8 - index * 3.7).toFixed(1)}°</span><span><small>SNR</small>{(19.2 - index * 1.4).toFixed(1)} dB</span></div>
                <div className="selected-beam-meta"><span>{sat.center}</span><strong>R {sat.radiusKm} km</strong></div>
                <div className="mini-signal"><i style={{ width: `${82 - index * 11}%` }} /></div>
              </article>
            )
          })}
        </div>
      )}
      <div className="receiver-status">
        <div><Radio size={16} /><span className="receiver-name"><small>接收机</small><strong>RX-SH-01</strong></span></div>
        <div className="receiver-metrics"><span><small>中心频率</small><strong>11.575 GHz</strong></span><span><small>采样率</small><strong>250 MS/s</strong></span></div>
      </div>
    </Panel>
  )
}

function TerminalsPanel({ onLocate }) {
  const [query, setQuery] = useState('')
  const retainedTerminals = terminals
    .filter((terminal) => terminal.ageMinutes <= 24 * 60)
    .map((terminal) => ({ ...terminal, isActive: terminal.ageMinutes <= 10 }))
    .sort((a, b) => Number(b.isActive) - Number(a.isActive) || a.ageMinutes - b.ageMinutes)
  const filtered = retainedTerminals.filter((terminal) => terminal.id.toLowerCase().includes(query.toLowerCase()))
  const activeCount = retainedTerminals.filter((terminal) => terminal.isActive).length
  const formatAge = (minutes) => minutes < 60 ? `${minutes} 分钟前` : `${Math.floor(minutes / 60)} 小时 ${minutes % 60} 分钟前`
  return (
    <Panel
      className="terminals-panel"
      title="检测终端"
      icon={Wifi}
      action={<div className="terminal-count"><strong>{activeCount}</strong><span>活跃</span><em>{retainedTerminals.length} / 24h</em></div>}
    >
      <div className="terminal-policy" aria-label="终端保留规则"><span><StatusDot tone="cyan" />10 分钟内活跃</span><span><StatusDot tone="slate" />24 小时历史留存</span></div>
      <label className="search-field">
        <Search size={14} aria-hidden="true" />
        <span className="sr-only">搜索终端 ID</span>
        <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="搜索终端 ID" />
      </label>
      <div className="terminal-table" role="table" aria-label="终端检测结果">
        <div className="terminal-table-head" role="row"><span>ID</span><span>上下行</span><span>出现时间</span><span /></div>
        {filtered.map((terminal) => (
          <div className={`terminal-row ${terminal.isActive ? 'is-active' : 'is-history'}`} role="row" key={terminal.id}>
            <span className="terminal-identity"><strong><StatusDot tone={terminal.isActive ? 'cyan' : 'slate'} pulse={terminal.isActive} />{terminal.id}</strong><small>{terminal.satellite} · {terminal.snr} dB</small></span>
            <span className="terminal-link"><strong>{terminal.down}</strong><small>{terminal.up}</small></span>
            <span className="terminal-time"><strong>{terminal.time}</strong><small>{formatAge(terminal.ageMinutes)} · {terminal.isActive ? '活跃' : '历史'}</small></span>
            <button aria-label={`定位分析 ${terminal.id}`} title="定位分析" onClick={() => onLocate(terminal)}><LocateFixed size={15} /></button>
          </div>
        ))}
        {!filtered.length ? <div className="terminal-empty">未发现匹配的 24 小时留存终端</div> : null}
      </div>
    </Panel>
  )
}

function DownlinkDashboard({ realtime, onLocate }) {
  const [selectedIds, setSelectedIds] = useState([])
  const [selectedCellId, setSelectedCellId] = useState(null)
  const [panelsVisible, setPanelsVisible] = useState(true)
  const toggleSatellite = (id) => {
    setSelectedIds((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id])
  }
  const selectedCell = cells.find((cell) => cell.id === selectedCellId)
  return (
    <div className={`downlink-grid dashboard-page ${panelsVisible ? 'are-panels-visible' : 'are-panels-hidden'}`}>
      <div className="dashboard-column dashboard-column-left" aria-hidden={!panelsVisible}>
        <Panel
          className="satellites-panel"
          title="近邻星链卫星"
          icon={Satellite}
        action={<span className="live-label"><StatusDot tone="cyan" pulse />8 颗跟踪中</span>}
        >
          <div className="timeline-labels"><span>卫星</span><span>-15分钟</span><strong>当前</strong><span>+15分钟</span></div>
          <div className="satellite-list">
            {satellites.map((satellite) => {
              const colorIndex = Math.max(0, selectedIds.indexOf(satellite.id))
              return <SatelliteRow key={satellite.id} satellite={satellite} selected={selectedIds.includes(satellite.id)} color={beamColors[colorIndex % beamColors.length]} onToggle={() => toggleSatellite(satellite.id)} />
            })}
          </div>
        </Panel>

      <Panel className="cells-panel" title="解析小区" icon={Box} action={<span className="live-label"><StatusDot tone="cyan" pulse />4 个小区</span>}>
          <div className="cell-list">
            {cells.map((cell) => <CellRow key={cell.id} cell={cell} selected={selectedCellId === cell.id} onSelect={() => setSelectedCellId((current) => current === cell.id ? null : cell.id)} />)}
          </div>
        </Panel>
      </div>

      <div className="dashboard-column dashboard-column-center">
        <MapPanel
          selectedIds={selectedIds}
          selectedCell={selectedCell}
          onClear={() => { setSelectedIds([]); setSelectedCellId(null) }}
          onBlankToggle={() => setPanelsVisible((visible) => !visible)}
        />
        <SpectrumPanel realtime={realtime} />
      </div>

      <div className="dashboard-column dashboard-column-right" aria-hidden={!panelsVisible}>
        <SelectedObjects selectedIds={selectedIds} />
        <TerminalsPanel onLocate={onLocate} />
      </div>
      <span className="sr-only" aria-live="polite">{panelsVisible ? '卡片栏已显示，点击地球空白区域可隐藏' : '卡片栏已隐藏，点击地球空白区域可显示'}</span>
    </div>
  )
}

function MiniLineChart({ values, color = '#2DA8FF', area = true, max, min }) {
  const ref = useRef(null)
  useEffect(() => {
    const chart = echarts.init(ref.current, null, { renderer: 'canvas' })
    chart.setOption({
      animationDuration: 350,
      grid: { left: 40, right: 12, top: 14, bottom: 28 },
      tooltip: { trigger: 'axis', backgroundColor: 'rgba(2,14,24,.95)', borderColor: color, textStyle: { color: '#dffcff', fontSize: 11 } },
      xAxis: { type: 'category', boundaryGap: false, data: values.map((_, i) => i + 1), axisLine: { lineStyle: { color: '#294553' } }, axisTick: { show: false }, axisLabel: { color: '#718e9b', fontSize: 10 } },
      yAxis: { type: 'value', min, max, axisLine: { show: false }, axisTick: { show: false }, axisLabel: { color: '#718e9b', fontSize: 10 }, splitLine: { lineStyle: { color: 'rgba(81,133,151,.12)' } } },
      series: [{ type: 'line', data: values, showSymbol: false, smooth: true, lineStyle: { color, width: 2, shadowBlur: 7, shadowColor: color }, areaStyle: area ? { color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [{ offset: 0, color: `${color}38` }, { offset: 1, color: `${color}00` }]) } : undefined }],
    })
    const observer = new ResizeObserver(() => chart.resize())
    observer.observe(ref.current)
    return () => { observer.disconnect(); chart.dispose() }
  }, [values, color, area, max, min])
  return <div ref={ref} className="mini-line-chart" />
}

function DirectionMap({ assets, selectedAsset }) {
  return (
    <div className="direction-map" aria-label="上海城区测向结果叠加地图">
      <div className="street-grid" aria-hidden="true" />
      <div className="radar-ring ring-1" /><div className="radar-ring ring-2" /><div className="radar-ring ring-3" />
      <div className="suspect-heat"><span /><span /><strong>疑似终端区域<br /><em>CEP 86 m</em></strong></div>
      {assets.map((asset, index) => (
        <div key={asset.id} className={`asset-marker asset-${index + 1} ${selectedAsset === asset.id ? 'is-selected' : ''}`}>
          <span className="direction-ray" style={{ transform: `rotate(${asset.azimuth}deg)` }} />
          <i>{asset.type.includes('无人机') ? <Plane size={15} /> : <TowerControl size={15} />}</i>
          <strong>{asset.id}</strong><small>{asset.strength} dBm</small>
        </div>
      ))}
      <div className="map-toolbar">
        <IconButton label="放大" icon={Plus} /><IconButton label="缩小" icon={Minus} /><IconButton label="叠加图层" icon={Layers3} active />
      </div>
      <div className="city-caption"><MapIcon size={14} /><span>上海市 · 浦东新区</span></div>
    </div>
  )
}

function UplinkDashboard({ terminal }) {
  const [selectedAsset, setSelectedAsset] = useState('ST-01')
  const signalSeries = useMemo(() => [-78, -75, -71, -72, -68, -64, -61, -59, -62, -58, -57, -60, -55, -58, -56], [selectedAsset])
  return (
    <div className="uplink-layout dashboard-page">
      <div className="uplink-context-bar">
        <div><Target size={18} /><span><small>定位分析目标</small><strong>{terminal?.id || 'UT-9C31A7'}</strong></span></div>
        <span>通信卫星 <strong>{terminal?.satellite || 'SL-4821'}</strong></span>
        <span>上行号 <strong>{terminal?.up || 'UL-221'}</strong></span>
        <span>融合置信度 <strong className="cyan-text">92.6%</strong></span>
        <LiquidButton icon={RefreshCcw}>重新测向</LiquidButton>
      </div>
      <Panel className="asset-panel" title="测向节点" eyebrow="监测站与无人机资源" icon={TowerControl} action={<span className="live-label"><StatusDot tone="cyan" pulse />3 个在线</span>}>
        <div className="asset-list">
          {directionAssets.map((asset) => (
            <button key={asset.id} className={`asset-card ${selectedAsset === asset.id ? 'is-selected' : ''}`} onClick={() => setSelectedAsset(asset.id)}>
              <span className="asset-card-icon">{asset.type.includes('无人机') ? <Plane size={18} /> : <TowerControl size={18} />}</span>
              <div className="asset-card-title"><strong>{asset.id}</strong><small>{asset.type}</small></div>
              <div className="asset-card-grid"><span><small>经纬度</small>{asset.location}</span><span><small>海拔</small>{asset.altitude} m</span><span><small>方位角</small>{asset.azimuth}°</span><span><small>俯仰角</small>{asset.pitch}°</span></div>
              {asset.battery ? <div className="battery"><i style={{ width: `${asset.battery}%` }} /><span>{asset.battery}%</span></div> : <div className="mains-power"><Zap size={13} />市电供电</div>}
            </button>
          ))}
        </div>
      </Panel>
      <Panel className="direction-map-panel" title="多源交汇定位" eyebrow="多源到达角融合" icon={Crosshair} action={<span className="mode-chip">3 源叠加</span>}>
        <DirectionMap assets={directionAssets} selectedAsset={selectedAsset} />
      </Panel>
      <Panel className="strength-panel" title="15 秒接收强度" eyebrow="最大幅度 / 1 Hz" icon={Activity} action={<span className="peak-value">峰值 <strong>-55 dBm</strong></span>}>
        <MiniLineChart values={signalSeries} min={-90} max={-45} />
        <div className="strength-summary"><span><small>当前节点</small>{selectedAsset}</span><span><small>平均值</small>-63.1 dBm</span><span><small>SNR</small>18.7 dB</span></div>
      </Panel>
      <Panel className="solution-panel" title="融合解算结果" eyebrow="位置解算" icon={LocateFixed}>
      <div className="solution-target"><span className="target-reticle"><span /></span><div><small>估计位置</small><strong>31.23182° N</strong><strong>121.49561° E</strong></div></div>
        <div className="solution-grid"><span><small>水平精度</small><strong>± 86 m</strong></span><span><small>高度估计</small><strong>32 m</strong></span><span><small>融合源</small><strong>3 / 3</strong></span><span><small>更新时间</small><strong>14:57:12</strong></span></div>
        <LiquidButton className="wide-button" icon={LocateFixed}>下发持续跟踪</LiquidButton>
      </Panel>
    </div>
  )
}

function BarChart({ values }) {
  const ref = useRef(null)
  useEffect(() => {
    const chart = echarts.init(ref.current, null, { renderer: 'canvas' })
    chart.setOption({
      animationDuration: 450,
      grid: { left: 38, right: 12, top: 22, bottom: 30 },
      tooltip: { trigger: 'axis', backgroundColor: 'rgba(11,19,43,.95)', borderColor: '#2DA8FF', textStyle: { color: '#E7FCFF', fontSize: 11 } },
      xAxis: { type: 'category', data: values.map((_, i) => `${String(i).padStart(2, '0')}:00`), axisLine: { lineStyle: { color: '#294553' } }, axisTick: { show: false }, axisLabel: { color: '#718e9b', fontSize: 10, interval: 2 } },
      yAxis: { type: 'value', axisLine: { show: false }, axisTick: { show: false }, axisLabel: { color: '#718e9b', fontSize: 10 }, splitLine: { lineStyle: { color: 'rgba(81,133,151,.12)' } } },
      series: [{ type: 'bar', data: values, barMaxWidth: 14, itemStyle: { borderRadius: [2, 2, 0, 0], color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [{ offset: 0, color: '#2DA8FF' }, { offset: 1, color: 'rgba(28,37,65,.42)' }]) }, emphasis: { itemStyle: { color: '#D9F1FF' } } }],
    })
    const observer = new ResizeObserver(() => chart.resize())
    observer.observe(ref.current)
    return () => { observer.disconnect(); chart.dispose() }
  }, [values])
  return <div ref={ref} className="bar-chart" aria-label="过去 24 小时每小时检测终端数量柱状图" />
}

function HexSituationMap() {
  const counts = [0, 2, 7, 14, 4, 0, 3, 22, 31, 18, 6, 0, 1, 11, 27, 39, 16, 5, 0, 4, 8, 12, 3, 0]
  return (
    <div className="hex-map" aria-label="过去 24 小时小区检测次数蜂窝地图">
      <div className="street-grid" />
      <div className="hex-field">
        {counts.map((count, index) => <button key={index} className={`hex-cell ${count === 0 ? 'is-zero' : ''} ${count > 25 ? 'is-hot' : ''}`}><span>{count}</span></button>)}
      </div>
      <div className="hex-map-legend"><span><i className="cool" />0</span><span><i className="warm" />1–20</span><span><i className="hot" />20+</span><strong>检测次数 / 24 h</strong></div>
    </div>
  )
}

function SituationDashboard() {
  const events = terminals.concat(terminals.slice(0, 3).map((item, index) => ({ ...item, id: `UT-A${index}F72${index}`, time: `0${9 - index}:2${index}:18`, active: false })))
  return (
    <div className="situation-layout dashboard-page">
      <div className="kpi-strip">
        <article><span className="kpi-icon"><Wifi size={18} /></span><div><small>24H 检测终端</small><strong>286</strong><em>+18.4%</em></div></article>
        <article><span className="kpi-icon"><Box size={18} /></span><div><small>解析小区</small><strong>42</strong><em>+6 今日新增</em></div></article>
        <article><span className="kpi-icon"><Satellite size={18} /></span><div><small>有效卫星过顶</small><strong>118</strong><em>覆盖率 96.8%</em></div></article>
        <article><span className="kpi-icon warning"><Bell size={18} /></span><div><small>异常告警</small><strong>07</strong><em className="amber-text">2 待确认</em></div></article>
      </div>
      <Panel className="trend-panel" title="终端检测趋势" eyebrow="最近 24 小时" icon={ChartNoAxesCombined} action={<LiquidButton icon={SlidersHorizontal}>过去 24 小时</LiquidButton>}>
        <BarChart values={hourlyDetections} />
      </Panel>
      <Panel className="events-panel" title="终端时间序列" eyebrow="检测事件" icon={Activity} action={<span className="count-badge">286</span>}>
        <div className="event-list">
          {events.map((event, index) => <div className="event-row" key={`${event.id}-${index}`}><span className="event-time">{event.time}</span><i className={index < 3 ? 'is-live' : ''} /><div><strong>{event.id}</strong><small>{event.satellite} · {event.down} / {event.up}</small></div><ChevronRight size={14} /></div>)}
        </div>
      </Panel>
      <Panel className="hex-panel" title="小区热度态势" eyebrow="六边形小区活动" icon={MapIcon} action={<span className="mode-chip">上海 · 24 小时</span>}>
        <HexSituationMap />
      </Panel>
      <Panel className="cell-rank-panel" title="小区检测排行" eyebrow="活跃小区" icon={Box}>
        <div className="rank-list">
          {[['CELL-3107', 92, 39], ['CELL-1842', 78, 31], ['CELL-5096', 65, 27], ['CELL-2714', 44, 18], ['CELL-6639', 31, 12]].map(([id, percent, count], index) => <div className="rank-row" key={id}><span>{String(index + 1).padStart(2, '0')}</span><div><strong>{id}</strong><i><b style={{ width: `${percent}%` }} /></i></div><em>{count} 次</em></div>)}
        </div>
      </Panel>
    </div>
  )
}

function AppHeader({ current, onAlert }) {
  const currentItem = NAV_ITEMS.find((item) => item.id === current)
  return (
    <header className="app-header">
      <div className="brand-lockup"><BrandMark /><div><h1>星链监测预警系统</h1></div></div>
      <div className="header-context"><span className="context-index">0{NAV_ITEMS.findIndex((item) => item.id === current) + 1}</span><div><small>当前任务域</small><strong>{currentItem.label}</strong></div></div>
      <Clock />
      <IconButton label="告警中心" icon={Bell} className="alert-button" onClick={onAlert} />
    </header>
  )
}

function App() {
  const realtime = useRealtimeFeed()
  const [current, setCurrent] = useState('downlink')
  const [navExpanded, setNavExpanded] = useState(false)
  const [targetTerminal, setTargetTerminal] = useState(null)
  const [toast, setToast] = useState('')

  const navigate = (view) => {
    setCurrent(view)
    setNavExpanded(false)
    window.requestAnimationFrame(() => document.getElementById('main-content')?.focus())
  }

  const locateTerminal = (terminal) => {
    setTargetTerminal(terminal)
    navigate('uplink')
    setToast(`已将 ${terminal.id} 加入上行测向任务`)
  }

  useEffect(() => {
    if (!toast) return undefined
    const timer = window.setTimeout(() => setToast(''), 3600)
    return () => window.clearTimeout(timer)
  }, [toast])

  return (
    <div className="app-shell">
      <div className="space-backdrop" aria-hidden="true"><span /><span /><span /></div>
      <AppHeader current={current} onAlert={() => setToast('当前共有 2 条未确认异常告警')} />
      <NavRail current={current} onChange={navigate} expanded={navExpanded} onToggle={() => setNavExpanded((value) => !value)} />
      <main id="main-content" className="main-content" tabIndex="-1">
        <div className="page-topline">
          <div className="breadcrumb"><span>控制中心</span><ChevronRight size={13} /><strong>{NAV_ITEMS.find((item) => item.id === current)?.label}</strong></div>
          <div className="topline-actions"><span>GPS <strong>三维定位</strong></span><span>北京时间</span><LiquidButton icon={Expand}>工作区</LiquidButton></div>
        </div>
        {current === 'downlink' ? <DownlinkDashboard realtime={realtime} onLocate={locateTerminal} /> : null}
        {current === 'uplink' ? <UplinkDashboard terminal={targetTerminal} /> : null}
        {current === 'situation' ? <SituationDashboard /> : null}
      </main>
      <footer className="status-bar">
        <span><StatusDot tone="cyan" pulse />MSS-SH-01 在线</span>
        <span>接收 3.84 Gbps</span><span>帧 #{String(184920 + realtime.frames).padStart(8, '0')}</span>
        <span className="status-spacer" />
        <span><CircleGauge size={13} />处理器 38%</span><span>内存 61%</span><span>存储 72%</span>
      </footer>
      {navExpanded ? <button className="nav-scrim" aria-label="关闭导航" onClick={() => setNavExpanded(false)} /> : null}
      <div className={`toast ${toast ? 'is-visible' : ''}`} role="status" aria-live="polite"><ShieldCheck size={16} />{toast}</div>
    </div>
  )
}

export default App
