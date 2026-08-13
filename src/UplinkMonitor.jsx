import { useEffect, useMemo, useRef, useState } from 'react'
import * as echarts from 'echarts'
import {
  BoundingSphere,
  CallbackProperty,
  Cartesian2,
  Cartesian3,
  Color,
  ColorMaterialProperty,
  DistanceDisplayCondition,
  DirectionalLight,
  DynamicAtmosphereLightingType,
  HeadingPitchRange,
  HeightReference,
  HorizontalOrigin,
  ImageryLayer,
  Ion,
  IonWorldImageryStyle,
  LabelStyle,
  Matrix3,
  Math as CesiumMath,
  NearFarScalar,
  OpenStreetMapImageryProvider,
  PolygonHierarchy,
  PolylineDashMaterialProperty,
  PolylineGlowMaterialProperty,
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
  ChevronDown,
  ChevronRight,
  ChevronUp,
  CircleGauge,
  Crosshair,
  Database,
  Plane,
  Layers3,
  LocateFixed,
  Map as MapIcon,
  Maximize2,
  Menu,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Satellite,
  Search,
  Settings,
  ShieldCheck,
  Signal,
  SlidersHorizontal,
  TowerControl,
  Wifi,
  X,
} from 'lucide-react'
import { useRealtimeFeed } from './hooks/useRealtimeFeed.js'
import {
  beamColors,
  cells,
  hourlyDetections,
  monitoringStations,
  satellites,
  terminals,
} from './data/mockData.js'
import {
  activeUplinkTerminals,
  uplinkDirectionUnits,
} from './data/uplinkMockData.js'

const MONITORING_STATION_MARKER = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128"><circle cx="64" cy="64" r="50" fill="#06172c" fill-opacity="0.96" stroke="#dff8ff" stroke-width="8"/><circle cx="64" cy="64" r="34" fill="#35b8ff" stroke="#078bd6" stroke-width="4"/></svg>',
)}`
const svgMarker = (markup) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(markup)}`
const createUplinkStationMarker = (muted = false) => svgMarker(`
  <svg xmlns="http://www.w3.org/2000/svg" width="160" height="160" viewBox="0 0 160 160">
    <defs>
      <linearGradient id="tower-metal" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="${muted ? '#c0c5ca' : '#f4fbff'}"/>
        <stop offset=".48" stop-color="${muted ? '#777e85' : '#7f9fb3'}"/>
        <stop offset="1" stop-color="${muted ? '#41464b' : '#27465b'}"/>
      </linearGradient>
      <radialGradient id="tower-dish" cx=".36" cy=".28" r=".78">
        <stop offset="0" stop-color="${muted ? '#d8dadd' : '#eafaff'}"/>
        <stop offset=".65" stop-color="${muted ? '#858a8f' : '#51badf'}"/>
        <stop offset="1" stop-color="${muted ? '#4f5459' : '#17678e'}"/>
      </radialGradient>
      <filter id="tower-shadow" x="-40%" y="-40%" width="180%" height="190%">
        <feDropShadow dx="0" dy="5" stdDeviation="4" flood-color="#02070d" flood-opacity=".72"/>
        <feDropShadow dx="0" dy="0" stdDeviation="${muted ? '1' : '3'}" flood-color="${muted ? '#8e949a' : '#43c9ff'}" flood-opacity="${muted ? '.18' : '.72'}"/>
      </filter>
    </defs>
    <g filter="url(#tower-shadow)" stroke-linecap="round" stroke-linejoin="round">
      <path d="M45 137h70M55 137L76 58h8l21 79M62 112h36M67 91h26M71 72h18M59 137l39-45M101 137L62 92"
        fill="none" stroke="url(#tower-metal)" stroke-width="7"/>
      <path d="M80 58V39" stroke="${muted ? '#747a80' : '#bfeeff'}" stroke-width="5"/>
      <path d="M80 43c20-2 32-13 36-31-19 0-34 9-40 25z"
        fill="url(#tower-dish)" stroke="${muted ? '#d1d4d7' : '#d9f7ff'}" stroke-width="4"/>
      <path d="M80 43l20-17" stroke="${muted ? '#555b61' : '#194e6a'}" stroke-width="4"/>
      <circle cx="102" cy="24" r="4" fill="${muted ? '#8d9297' : '#e7fbff'}"/>
      <path d="M69 137h22" stroke="${muted ? '#dadcdf' : '#eafaff'}" stroke-width="9"/>
    </g>
  </svg>
`)
const createUplinkUavMarker = (muted = false) => svgMarker(`
  <svg xmlns="http://www.w3.org/2000/svg" width="160" height="160" viewBox="0 0 160 160">
    <defs>
      <linearGradient id="uav-metal" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="${muted ? '#d0d3d6' : '#eefcff'}"/>
        <stop offset=".42" stop-color="${muted ? '#777d83' : '#668b9b'}"/>
        <stop offset="1" stop-color="${muted ? '#353a3f' : '#172e39'}"/>
      </linearGradient>
      <filter id="uav-shadow" x="-35%" y="-45%" width="170%" height="200%">
        <feDropShadow dx="0" dy="7" stdDeviation="5" flood-color="#02070d" flood-opacity=".76"/>
        <feDropShadow dx="0" dy="0" stdDeviation="${muted ? '1' : '3'}" flood-color="${muted ? '#8e949a' : '#58e2b8'}" flood-opacity="${muted ? '.16' : '.7'}"/>
      </filter>
    </defs>
    <g transform="rotate(-10 80 80)" filter="url(#uav-shadow)">
      <g fill="none" stroke="${muted ? '#777d82' : '#b9f5e2'}" stroke-width="7">
        <path d="M64 72L31 43M96 72l33-29M64 88l-33 29M96 88l33 29"/>
      </g>
      <g fill="none" stroke="${muted ? '#a7acb0' : '#d9fff3'}" stroke-width="5">
        <ellipse cx="25" cy="38" rx="22" ry="8"/><ellipse cx="135" cy="38" rx="22" ry="8"/>
        <ellipse cx="25" cy="122" rx="22" ry="8"/><ellipse cx="135" cy="122" rx="22" ry="8"/>
      </g>
      <g fill="${muted ? '#5b6166' : '#274f58'}" stroke="${muted ? '#c5c8cb' : '#9df1d4'}" stroke-width="4">
        <circle cx="25" cy="38" r="7"/><circle cx="135" cy="38" r="7"/>
        <circle cx="25" cy="122" r="7"/><circle cx="135" cy="122" r="7"/>
      </g>
      <path d="M57 67Q80 52 103 67L99 94Q80 107 61 94z"
        fill="url(#uav-metal)" stroke="${muted ? '#d3d5d7' : '#d9fff4'}" stroke-width="5"/>
      <path d="M71 94l4 15h10l4-15" fill="${muted ? '#3f4449' : '#15333d'}" stroke="${muted ? '#9a9fa4' : '#76d8bc'}" stroke-width="4"/>
      <circle cx="80" cy="76" r="7" fill="${muted ? '#969ba0' : '#58e2b8'}"/>
      <circle cx="80" cy="76" r="3" fill="${muted ? '#e0e1e2' : '#eafff8'}"/>
    </g>
  </svg>
`)
const UPLINK_STATION_MARKER = createUplinkStationMarker()
const UPLINK_STATION_MARKER_MUTED = createUplinkStationMarker(true)
const UPLINK_UAV_MARKER = createUplinkUavMarker()
const UPLINK_UAV_MARKER_MUTED = createUplinkUavMarker(true)
const EMPTY_ID_LIST = Object.freeze([])
const UPLINK_STRENGTH_CHART_GRID = Object.freeze({
  left: 12,
  right: 12,
  top: 18,
  bottom: 10,
  containLabel: true,
})
const UPLINK_VIEW_FAR_HEIGHT = 90_000
const UPLINK_VIEW_NEAR_HEIGHT = 28_000
const UPLINK_SECTOR_MAX_RADIUS = 4_200
const UPLINK_DEFAULT_RANGE_3D = 22_000
const UPLINK_DEFAULT_RANGE_TOP = 28_000
const UPLINK_LABEL_SAFE_AREA = Object.freeze({
  left: 12,
  top: 12,
  right: 78,
  bottom: 96,
})

const NAV_ITEMS = [
  { id: 'downlink', label: '下行监测', icon: Satellite },
  { id: 'uplink', label: '上行监测', icon: Crosshair },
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

function Panel({ id, title, titleMeta, eyebrow, action, className = '', children }) {
  return (
    <section id={id} className={`panel ${className}`}>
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

// Earth-only rendering profile mirrored from the local reference project.
const EARTH_EXPOSURE = 1.38
const EARTH_SURFACE_CONTRAST = 1.22
const EARTH_SURFACE_SATURATION = 1.46
const EARTH_SHADOW_GAMMA = 0.72
const EARTH_LIGHT_INTENSITY = 1.42
const EARTH_SHADOW_FILL = 0.74
const EARTH_NEAR_DETAIL_START = 7_500_000
const EARTH_NEAR_DETAIL_END = 1_500_000
const EARTH_NEAR_EXPOSURE = 1.3
const EARTH_NEAR_CONTRAST = 1.08
const EARTH_NEAR_SATURATION = 1.3
const EARTH_NEAR_SHADOW_GAMMA = 0.9
const ATMOSPHERE_INTENSITY = 15.8
const ATMOSPHERE_WIDTH = 1.08

function applyEarthRenderingProfile(viewer, enhanced) {
  const globe = viewer.scene.globe
  const atmosphere = viewer.scene.skyAtmosphere

  globe.baseColor = Color.fromCssColorString(enhanced ? '#035B92' : '#050608')
  globe.maximumScreenSpaceError = enhanced ? 0.7 : 1.7
  globe.enableLighting = enhanced
  globe.lambertDiffuseMultiplier = enhanced ? 1.18 : 0.9
  globe.vertexShadowDarkness = enhanced ? EARTH_SHADOW_FILL : 0.3
  globe.showGroundAtmosphere = enhanced
  globe.dynamicAtmosphereLighting = false
  globe.dynamicAtmosphereLightingFromSun = false

  if (!atmosphere) return
  atmosphere.show = enhanced
  atmosphere.perFragmentAtmosphere = enhanced
  atmosphere.atmosphereLightIntensity = enhanced ? ATMOSPHERE_INTENSITY : 0
  atmosphere.atmosphereRayleighScaleHeight = 10_000 * ATMOSPHERE_WIDTH
  atmosphere.atmosphereMieScaleHeight = 3_200 * ATMOSPHERE_WIDTH
  atmosphere.hueShift = enhanced ? -0.035 : 0
  atmosphere.saturationShift = enhanced ? 0.28 : -1
  atmosphere.brightnessShift = enhanced ? 0.16 : -1
}

function applyEarthDetailProfile(viewer, imageryLayer, isOfflineFallback, enhanced) {
  if (!viewer || viewer.isDestroyed() || !enhanced || !imageryLayer) return

  const farProfile = isOfflineFallback
    ? { brightness: EARTH_EXPOSURE + 0.04, contrast: 1.14, saturation: 1.22, gamma: 0.78 }
    : {
        brightness: EARTH_EXPOSURE,
        contrast: EARTH_SURFACE_CONTRAST,
        saturation: EARTH_SURFACE_SATURATION,
        gamma: EARTH_SHADOW_GAMMA,
      }
  const nearProfile = isOfflineFallback
    ? { brightness: 1.34, contrast: 1.06, saturation: 1.14, gamma: 0.92 }
    : {
        brightness: EARTH_NEAR_EXPOSURE,
        contrast: EARTH_NEAR_CONTRAST,
        saturation: EARTH_NEAR_SATURATION,
        gamma: EARTH_NEAR_SHADOW_GAMMA,
      }
  const cameraHeight = viewer.camera.positionCartographic?.height ?? Number.POSITIVE_INFINITY
  const nearBlend = CesiumMath.clamp(
    (EARTH_NEAR_DETAIL_START - cameraHeight) / (EARTH_NEAR_DETAIL_START - EARTH_NEAR_DETAIL_END),
    0,
    1,
  )
  const interpolate = (farValue, nearValue) => farValue + (nearValue - farValue) * nearBlend

  imageryLayer.alpha = 1
  imageryLayer.brightness = interpolate(farProfile.brightness, nearProfile.brightness)
  imageryLayer.contrast = interpolate(farProfile.contrast, nearProfile.contrast)
  imageryLayer.saturation = interpolate(farProfile.saturation, nearProfile.saturation)
  imageryLayer.gamma = interpolate(farProfile.gamma, nearProfile.gamma)
  viewer.scene.globe.enableLighting = true
  viewer.scene.requestRender()
}

const ORBIT_CONFIGS = [
  { altitude: 380000, inclination: 35, offset: [-0.48, 0.28], descending: false, layer: 'L1 低轨', color: '#32D6FF' },
  { altitude: 455000, inclination: 41, offset: [0.56, 0.2], descending: true, layer: 'L1 低轨', color: '#25B8FF' },
  { altitude: 560000, inclination: 48, offset: [-0.42, -0.36], descending: false, layer: 'L2 中低轨', color: '#2A91FF' },
  { altitude: 690000, inclination: 54, offset: [0.38, -0.42], descending: true, layer: 'L2 中低轨', color: '#407DFF' },
  { altitude: 840000, inclination: 61, offset: [-0.62, 0.14], descending: false, layer: 'L3 中轨', color: '#3EC9F5' },
  { altitude: 1010000, inclination: 69, offset: [0.5, 0.34], descending: true, layer: 'L3 中轨', color: '#3077E8' },
  { altitude: 1220000, inclination: 78, offset: [-0.32, -0.5], descending: false, layer: 'L4 高轨', color: '#53E1E5' },
  { altitude: 1480000, inclination: 87, offset: [0.44, -0.22], descending: true, layer: 'L4 高轨', color: '#3569D8' },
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

function getSatelliteVisualPosition(satellite, index) {
  const definition = getOrbitDefinition(satellite, index)
  const position = orbitGeodeticPosition(definition, definition.phase)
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

function flyUplinkCamera(viewer, terminal, viewMode = 'uplink-3d', immediate = false) {
  if (!viewer || viewer.isDestroyed() || !terminal?.solution) return
  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  const target = Cartesian3.fromDegrees(terminal.solution.longitude, terminal.solution.latitude, 120)
  const range = viewMode === 'uplink-top' ? UPLINK_DEFAULT_RANGE_TOP : UPLINK_DEFAULT_RANGE_3D
  viewer.camera.flyToBoundingSphere(new BoundingSphere(target, Math.max(terminal.solution.errorRadius, 120)), {
    duration: immediate || reducedMotion ? 0 : 1.15,
    offset: new HeadingPitchRange(
      CesiumMath.toRadians(viewMode === 'uplink-top' ? 0 : 18),
      CesiumMath.toRadians(viewMode === 'uplink-top' ? -89.6 : -54),
      range,
    ),
  })
}

function focusUplinkUnit(viewer, unit, viewMode = 'uplink-3d') {
  if (!viewer || viewer.isDestroyed() || !unit) return
  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  const altitude = unit.type === '无人机' ? unit.flightAltitude : unit.altitude
  const target = Cartesian3.fromDegrees(unit.longitude, unit.latitude, altitude)
  viewer.camera.flyToBoundingSphere(new BoundingSphere(target, 120), {
    duration: reducedMotion ? 0 : 0.9,
    offset: new HeadingPitchRange(
      CesiumMath.toRadians(viewMode === 'uplink-top' ? 0 : 26),
      CesiumMath.toRadians(viewMode === 'uplink-top' ? -89.6 : -48),
      unit.type === '无人机' ? 24_000 : 18_000,
    ),
  })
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

function createBeamConeTransform(satellitePosition, longitude, latitude, targetHeight = BEAM_COVERAGE_HEIGHT) {
  const groundPosition = Cartesian3.fromDegrees(longitude, latitude, targetHeight)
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

function CesiumGlobe({
  selectedIds,
  selectedCell,
  visibleSatelliteIds,
  monitoringStation,
  layersVisible,
  resetSignal,
  mode,
  onReady,
  onCameraChange,
  onBlankClick,
  mapVariant = 'downlink',
  uplinkUnits = [],
  uplinkTerminal = null,
  selectedUplinkUnitId = null,
  fusionSelectedIds = EMPTY_ID_LIST,
  onSelectUplinkUnit,
}) {
  const mountRef = useRef(null)
  const viewerRef = useRef(null)
  const naturalLayerRef = useRef(null)
  const osmLayerRef = useRef(null)
  const offlineFallbackRef = useRef(false)
  const satelliteEntitiesRef = useRef(new globalThis.Map())
  const beamEntitiesRef = useRef([])
  const uplinkEntitiesRef = useRef([])
  const uplinkUnitEntitiesRef = useRef(new globalThis.Map())
  const uplinkTargetEntitiesRef = useRef(null)
  const uplinkPulseStopRef = useRef(null)
  const uplinkVisualFrameRef = useRef(null)
  const uplinkVisualUpdateRef = useRef(() => {})
  const hoveredUplinkUnitIdRef = useRef(null)
  const cellEntityRef = useRef(null)
  const previousSelectedIdsRef = useRef(selectedIds)
  const selectedIdsRef = useRef(selectedIds)
  const selectedCellRef = useRef(selectedCell)
  const visibleSatelliteIdsRef = useRef(visibleSatelliteIds)
  const monitoringStationRef = useRef(monitoringStation)
  const modeRef = useRef(mode)
  const readyRef = useRef(onReady)
  const cameraChangeRef = useRef(onCameraChange)
  const blankClickRef = useRef(onBlankClick)
  const mapVariantRef = useRef(mapVariant)
  const uplinkUnitsRef = useRef(uplinkUnits)
  const uplinkTerminalRef = useRef(uplinkTerminal)
  const selectedUplinkUnitIdRef = useRef(selectedUplinkUnitId)
  const fusionSelectedIdsRef = useRef(fusionSelectedIds)
  const layersVisibleRef = useRef(layersVisible)
  const selectUplinkUnitRef = useRef(onSelectUplinkUnit)
  const uplinkSelectionReadyRef = useRef(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => { modeRef.current = mode }, [mode])
  useEffect(() => { selectedIdsRef.current = selectedIds }, [selectedIds])
  useEffect(() => { selectedCellRef.current = selectedCell }, [selectedCell])
  useEffect(() => { visibleSatelliteIdsRef.current = visibleSatelliteIds }, [visibleSatelliteIds])
  useEffect(() => { monitoringStationRef.current = monitoringStation }, [monitoringStation])
  useEffect(() => { readyRef.current = onReady }, [onReady])
  useEffect(() => { cameraChangeRef.current = onCameraChange }, [onCameraChange])
  useEffect(() => { blankClickRef.current = onBlankClick }, [onBlankClick])
  useEffect(() => { mapVariantRef.current = mapVariant }, [mapVariant])
  useEffect(() => { uplinkUnitsRef.current = uplinkUnits }, [uplinkUnits])
  useEffect(() => { uplinkTerminalRef.current = uplinkTerminal }, [uplinkTerminal])
  useEffect(() => { selectedUplinkUnitIdRef.current = selectedUplinkUnitId }, [selectedUplinkUnitId])
  useEffect(() => { fusionSelectedIdsRef.current = fusionSelectedIds }, [fusionSelectedIds])
  useEffect(() => { layersVisibleRef.current = layersVisible }, [layersVisible])
  useEffect(() => { selectUplinkUnitRef.current = onSelectUplinkUnit }, [onSelectUplinkUnit])
  useEffect(() => { uplinkSelectionReadyRef.current = false }, [mapVariant, uplinkTerminal?.id])

  useEffect(() => {
    const mount = mountRef.current
    if (!mount) return undefined
    let disposed = false
    let removeCameraListener = null
    let removeCameraChangedListener = null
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
      const scheduleUplinkVisualUpdate = () => {
        if (uplinkVisualFrameRef.current !== null) return
        uplinkVisualFrameRef.current = window.requestAnimationFrame(() => {
          uplinkVisualFrameRef.current = null
          uplinkVisualUpdateRef.current?.()
        })
      }
      viewer.useBrowserRecommendedResolution = false
      viewer.resolutionScale = Math.min(Math.max(window.devicePixelRatio || 1, 1.2), 1.5)
      viewer.scene.highDynamicRange = false
      viewer.scene.postProcessStages.fxaa.enabled = true
      viewer.scene.msaaSamples = 2
      viewer.scene.shadowMap.enabled = false
      const lightOrigin = Cartesian3.normalize(
        Cartesian3.fromDegrees(58, 48, 1),
        new Cartesian3(),
      )
      viewer.scene.light = new DirectionalLight({
        direction: Cartesian3.negate(lightOrigin, new Cartesian3()),
        color: Color.fromCssColorString('#D8ECFF'),
        intensity: EARTH_LIGHT_INTENSITY,
      })
      viewer.scene.atmosphere.dynamicLighting = DynamicAtmosphereLightingType.SCENE_LIGHT
      viewer.scene.globe.dynamicAtmosphereLighting = false
      viewer.scene.globe.dynamicAtmosphereLightingFromSun = false
      viewer.scene.globe.showGroundAtmosphere = true
      viewer.scene.globe.depthTestAgainstTerrain = true
      viewer.scene.fog.enabled = false
      viewer.scene.skyAtmosphere.show = true
      applyEarthRenderingProfile(viewer, modeRef.current !== 'city')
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
        const pickedId = typeof picked?.id === 'string' ? picked.id : picked?.id?.id
        if (pickedId?.startsWith('uplink-unit-')) {
          const pickedUnitId = pickedId.slice('uplink-unit-'.length)
          if (uplinkUnitEntitiesRef.current.has(pickedUnitId)) {
            selectUplinkUnitRef.current?.(pickedUnitId)
            return
          }
        }
        if (!picked?.id) blankClickRef.current?.()
      }, ScreenSpaceEventType.LEFT_CLICK)
      viewer.cesiumWidget.screenSpaceEventHandler.setInputAction((movement) => {
        if (mapVariantRef.current !== 'uplink') return
        const picked = viewer.scene.pick(movement.endPosition)
        const pickedId = typeof picked?.id === 'string' ? picked.id : picked?.id?.id
        const hoveredId = pickedId?.startsWith('uplink-unit-')
          ? pickedId.slice('uplink-unit-'.length)
          : null
        if (hoveredUplinkUnitIdRef.current === hoveredId) return
        hoveredUplinkUnitIdRef.current = hoveredId
        scheduleUplinkVisualUpdate()
      }, ScreenSpaceEventType.MOUSE_MOVE)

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
        console.warn('Cesium 高清地球影像加载失败，已切换到内置离线底图。', error)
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
      applyEarthDetailProfile(
        viewer,
        globalLayer,
        isOfflineFallback,
        modeRef.current !== 'city',
      )
      naturalLayerRef.current = globalLayer
      offlineFallbackRef.current = isOfflineFallback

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
        const isReportedByStation = mapVariantRef.current !== 'uplink'
          && visibleSatelliteIdsRef.current.includes(satellite.id)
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
        track.show = modeRef.current !== 'city' && isPrimaryOrbitTrack && isReportedByStation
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
          node.show = modeRef.current !== 'city' && isPrimaryOrbitTrack && isReportedByStation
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
        groundTrack.show = modeRef.current === 'city' && isPrimaryOrbitTrack && isReportedByStation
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
            text: `${satellite.id}  ${satellite.beam}`,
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
        marker.show = isReportedByStation
        satelliteEntitiesRef.current.set(satellite.id, {
          marker,
          track,
          groundTrack,
          orbitNodes,
          position,
          isPrimaryOrbitTrack,
        })
      })

      const initialStation = monitoringStationRef.current
      const stationSeed = initialStation ?? monitoringStations[0]
      viewer.entities.add({
        id: 'monitoring-station',
        position: Cartesian3.fromDegrees(stationSeed.longitude, stationSeed.latitude, 80),
        show: Boolean(initialStation),
        billboard: {
          image: MONITORING_STATION_MARKER,
          width: 16,
          height: 16,
          verticalOrigin: VerticalOrigin.CENTER,
          heightReference: HeightReference.RELATIVE_TO_GROUND,
          scaleByDistance: new NearFarScalar(120_000, 1, 9_000_000, 0.5),
          translucencyByDistance: new NearFarScalar(120_000, 1, 9_000_000, 0.82),
          distanceDisplayCondition: new DistanceDisplayCondition(0, 18_000_000),
          disableDepthTestDistance: 0,
        },
        label: {
          text: `${stationSeed.id}  ${stationSeed.shortName}`,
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
      const updateEarthImageryForCamera = () => {
        applyEarthDetailProfile(
          viewer,
          naturalLayerRef.current,
          offlineFallbackRef.current,
          modeRef.current !== 'city',
        )
      }
      const updateCameraReadout = () => {
        const position = viewer.camera.positionCartographic
        updateEarthImageryForCamera()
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
        const station = viewer.entities.getById('monitoring-station')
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
      removeCameraChangedListener = viewer.camera.changed.addEventListener(() => {
        updateEarthImageryForCamera()
        if (mapVariantRef.current === 'uplink') scheduleUplinkVisualUpdate()
        viewer.scene.requestRender()
      })
      removeCameraListener = viewer.camera.moveEnd.addEventListener(updateCameraReadout)
      resizeObserver = new ResizeObserver(() => {
        viewer.resize()
        applyResponsiveCesiumVisuals()
        if (mapVariantRef.current === 'uplink') {
          scheduleUplinkVisualUpdate()
          window.clearTimeout(resizeRecenterTimer)
          resizeRecenterTimer = window.setTimeout(() => {
            if (viewer.isDestroyed() || mapVariantRef.current !== 'uplink') return
            viewer.resize()
            flyUplinkCamera(viewer, uplinkTerminalRef.current, modeRef.current, true)
            viewer.scene.requestRender()
          }, 260)
        } else if (modeRef.current !== 'city' && !selectedIdsRef.current.length && !selectedCellRef.current) {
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
        reset: () => {
          if (mapVariantRef.current === 'uplink') flyUplinkCamera(viewer, uplinkTerminalRef.current, modeRef.current)
          else flyCesiumCamera(viewer, modeRef.current)
        },
      }
      readyRef.current?.(api)
      if (mapVariantRef.current === 'uplink') flyUplinkCamera(viewer, uplinkTerminalRef.current, modeRef.current, true)
      else flyCesiumCamera(viewer, modeRef.current, true)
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
      removeCameraChangedListener?.()
      if (viewerRef.current && !viewerRef.current.isDestroyed()) viewerRef.current.destroy()
      viewerRef.current = null
      offlineFallbackRef.current = false
      satelliteEntitiesRef.current.clear()
      beamEntitiesRef.current = []
      uplinkEntitiesRef.current = []
      uplinkUnitEntitiesRef.current.clear()
      uplinkTargetEntitiesRef.current = null
      uplinkVisualUpdateRef.current = () => {}
      hoveredUplinkUnitIdRef.current = null
      if (uplinkVisualFrameRef.current !== null) {
        window.cancelAnimationFrame(uplinkVisualFrameRef.current)
        uplinkVisualFrameRef.current = null
      }
      uplinkPulseStopRef.current?.()
      uplinkPulseStopRef.current = null
    }
  }, [])

  useEffect(() => {
    const viewer = viewerRef.current
    if (!viewer || viewer.isDestroyed()) return
    const isUplink = mapVariant === 'uplink'
    if (osmLayerRef.current) osmLayerRef.current.show = !isUplink && mode === 'city'
    if (naturalLayerRef.current) naturalLayerRef.current.show = isUplink || mode !== 'city'
    if (viewer.scene.postProcessStages.bloom) viewer.scene.postProcessStages.bloom.enabled = false
    applyEarthRenderingProfile(viewer, mode !== 'city')
    applyEarthDetailProfile(
      viewer,
      naturalLayerRef.current,
      offlineFallbackRef.current,
      mode !== 'city',
    )
    const hasSelection = selectedIdsRef.current.length > 0
    const visibleIds = visibleSatelliteIdsRef.current
    satelliteEntitiesRef.current.forEach(({ marker, track, groundTrack, orbitNodes = [], isPrimaryOrbitTrack }, id) => {
      const isReportedByStation = !isUplink && visibleIds.includes(id)
      const showOrbit = isReportedByStation && layersVisible && (selectedIdsRef.current.includes(id) || (!hasSelection && isPrimaryOrbitTrack))
      marker.show = isReportedByStation
      track.show = mode !== 'city' && showOrbit
      groundTrack.show = mode === 'city' && showOrbit
      orbitNodes.forEach((node) => { node.show = mode !== 'city' && showOrbit })
    })
    beamEntitiesRef.current.forEach((entity) => {
      entity.show = layersVisible
    })
    if (isUplink) flyUplinkCamera(viewer, uplinkTerminalRef.current, mode)
    else flyCesiumCamera(viewer, mode)
    viewer.scene.requestRender()
  }, [mapVariant, mode])

  useEffect(() => {
    const viewer = viewerRef.current
    if (!viewer || viewer.isDestroyed()) return
    const isUplink = mapVariant === 'uplink'
    const hasSelection = selectedIdsRef.current.length > 0
    const visibleIds = visibleSatelliteIdsRef.current
    satelliteEntitiesRef.current.forEach(({ marker, track, groundTrack, orbitNodes = [], isPrimaryOrbitTrack }, id) => {
      const isReportedByStation = !isUplink && visibleIds.includes(id)
      const showOrbit = isReportedByStation && layersVisible && (selectedIdsRef.current.includes(id) || (!hasSelection && isPrimaryOrbitTrack))
      marker.show = isReportedByStation
      track.show = modeRef.current !== 'city' && showOrbit
      groundTrack.show = modeRef.current === 'city' && showOrbit
      orbitNodes.forEach((node) => { node.show = modeRef.current !== 'city' && showOrbit })
    })
    beamEntitiesRef.current.forEach((entity) => {
      entity.show = layersVisible
    })
    viewer.scene.requestRender()
  }, [layersVisible, mapVariant])

  useEffect(() => {
    const viewer = viewerRef.current
    if (!viewer || viewer.isDestroyed()) return
    uplinkEntitiesRef.current.forEach((entity) => viewer.entities.remove(entity))
    uplinkEntitiesRef.current = []
    uplinkUnitEntitiesRef.current.clear()
    uplinkTargetEntitiesRef.current = null
    uplinkPulseStopRef.current?.()
    uplinkPulseStopRef.current = null
    if (mapVariant !== 'uplink' || !uplinkTerminal?.solution) {
      viewer.scene.requestRender()
      return
    }

    const primaryCandidate = uplinkTerminal.solution.candidates[0]
    const fusionIdSet = new Set(fusionSelectedIds)
    const hasHeatResult = fusionIdSet.size >= 1
    const hasFusionLocation = fusionIdSet.size >= 2 && uplinkTerminal.solution.canLocate !== false
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
    const targetHeight = 80
    const targetPosition = Cartesian3.fromDegrees(
      primaryCandidate.longitude,
      primaryCandidate.latitude,
      targetHeight,
    )
    const heatPalette = [
      { color: '#3ED9A0', alpha: 0.11, radiusScale: 3.4 },
      { color: '#B7E75B', alpha: 0.14, radiusScale: 2.6 },
      { color: '#F1D84B', alpha: 0.18, radiusScale: 1.9 },
      { color: '#FF9B35', alpha: 0.23, radiusScale: 1.25 },
      { color: '#FF4934', alpha: 0.34, radiusScale: 0.68 },
    ]
    const heatContributionEntities = []
    const selectedHeatUnits = uplinkUnits.filter((unit) => fusionIdSet.has(unit.id))
    selectedHeatUnits.forEach((unit, unitIndex) => {
      const supportingCandidates = uplinkTerminal.solution.candidates.filter(
        (candidate) => candidate.unitIds?.includes(unit.id),
      )
      const unitCandidates = supportingCandidates.length ? supportingCandidates : [primaryCandidate]
      const totalCandidateWeight = unitCandidates.reduce(
        (total, candidate) => total + Math.max(candidate.confidence || 40, 20),
        0,
      )
      const weightedCenter = unitCandidates.reduce((center, candidate) => {
        const weight = Math.max(candidate.confidence || 40, 20) / totalCandidateWeight
        return {
          latitude: center.latitude + candidate.latitude * weight,
          longitude: center.longitude + candidate.longitude * weight,
          errorRadius: center.errorRadius
            + (candidate.errorRadius || uplinkTerminal.solution.errorRadius || 160) * weight,
          confidence: center.confidence + (candidate.confidence || 40) * weight,
        }
      }, { latitude: 0, longitude: 0, errorRadius: 0, confidence: 0 })
      const bearingRadians = CesiumMath.toRadians(unit.azimuth || unitIndex * 72)
      const residualMeters = Math.min(620, Math.max(260, weightedCenter.errorRadius * 2.4))
      const latitudeOffset = Math.cos(bearingRadians) * residualMeters / 111_320
      const longitudeOffset = Math.sin(bearingRadians) * residualMeters
        / (111_320 * Math.cos(CesiumMath.toRadians(weightedCenter.latitude)))
      const contributionPosition = Cartesian3.fromDegrees(
        weightedCenter.longitude + longitudeOffset,
        weightedCenter.latitude + latitudeOffset,
        38 + unitIndex * 0.5,
      )
      const confidenceWeight = Math.max(0.65, weightedCenter.confidence / 100)
      const baseRadius = Math.min(1_100, Math.max(460, weightedCenter.errorRadius * 4))
      const sourceOutlineColor = Color.fromCssColorString(
        unit.type === '无人机' ? '#58E2B8' : '#43C9FF',
      ).withAlpha(0.34)

      heatPalette.forEach((layer, layerIndex) => {
        const heatEntity = viewer.entities.add({
          id: `uplink-heat-${unit.id}-${layerIndex}`,
          position: contributionPosition,
          ellipse: {
            semiMajorAxis: baseRadius * layer.radiusScale,
            semiMinorAxis: baseRadius * layer.radiusScale,
            height: 38 + unitIndex * 0.5 + layerIndex * 0.08,
            material: Color.fromCssColorString(layer.color).withAlpha(
              layer.alpha * confidenceWeight,
            ),
            outline: layerIndex === 0,
            outlineColor: sourceOutlineColor,
          },
        })
        heatEntity.show = layersVisible && hasHeatResult
        heatContributionEntities.push(heatEntity)
        uplinkEntitiesRef.current.push(heatEntity)
      })
    })

    const targetMarker = viewer.entities.add({
      id: 'uplink-primary-target',
      position: Cartesian3.fromDegrees(primaryCandidate.longitude, primaryCandidate.latitude, 84),
      point: {
        pixelSize: 12,
        color: Color.fromCssColorString('#FF4E35'),
        outlineColor: Color.fromCssColorString('#FFF2D2'),
        outlineWidth: 4,
        disableDepthTestDistance: Number.POSITIVE_INFINITY,
      },
    })
    targetMarker.show = layersVisible && hasFusionLocation
    uplinkEntitiesRef.current.push(targetMarker)

    const targetPulseColor = new CallbackProperty(() => {
      const phase = reduceMotion ? 0.5 : (Math.sin(performance.now() / 780) + 1) / 2
      return Color.fromCssColorString('#FF5A35').withAlpha(0.04 + phase * 0.07)
    }, false)
    const targetPulse = viewer.entities.add({
      id: 'uplink-primary-target-pulse',
      position: Cartesian3.fromDegrees(primaryCandidate.longitude, primaryCandidate.latitude, 60),
      ellipse: {
        semiMajorAxis: 1080,
        semiMinorAxis: 1080,
        height: 60,
        material: new ColorMaterialProperty(targetPulseColor),
        outline: true,
        outlineColor: Color.fromCssColorString('#FF9A54').withAlpha(0.72),
      },
    })
    const targetLeader = viewer.entities.add({
      id: 'uplink-primary-target-leader',
      polyline: {
        positions: [targetPosition, targetPosition],
        width: 1.5,
        material: Color.fromCssColorString('#FFB063').withAlpha(0.8),
      },
    })
    const targetLabel = viewer.entities.add({
      id: 'uplink-primary-target-label',
      position: targetPosition,
      label: {
        text: `可疑位置\n置信度 ${primaryCandidate.confidence}%\n${primaryCandidate.latitude.toFixed(5)}°N / ${primaryCandidate.longitude.toFixed(5)}°E\n误差半径 ${uplinkTerminal.solution.errorRadius} m`,
        font: cesiumLabelFont(12),
        fillColor: Color.fromCssColorString('#FFF2E6'),
         outlineColor: Color.BLACK,
         outlineWidth: 4,
         style: LabelStyle.FILL_AND_OUTLINE,
         showBackground: false,
         backgroundPadding: new Cartesian2(9, 6),
        horizontalOrigin: HorizontalOrigin.CENTER,
        verticalOrigin: VerticalOrigin.BOTTOM,
        distanceDisplayCondition: new DistanceDisplayCondition(0, 260_000),
        disableDepthTestDistance: Number.POSITIVE_INFINITY,
      },
    })
    targetPulse.show = layersVisible && hasFusionLocation
    targetLeader.show = layersVisible && hasFusionLocation
    targetLabel.show = layersVisible && hasFusionLocation
    uplinkEntitiesRef.current.push(targetPulse, targetLeader, targetLabel)
    uplinkTargetEntitiesRef.current = {
      marker: targetMarker,
      pulse: targetPulse,
      leader: targetLeader,
      label: targetLabel,
      position: targetPosition,
      candidate: primaryCandidate,
      errorRadius: uplinkTerminal.solution.errorRadius,
      hasHeatResult,
      hasFusionLocation,
      heatLayers: heatContributionEntities,
    }

    uplinkUnits.forEach((unit) => {
      const isUav = unit.type === '无人机'
      const sourceHeight = isUav ? unit.flightAltitude : Math.max(unit.altitude, 24)
      const sourcePosition = Cartesian3.fromDegrees(unit.longitude, unit.latitude, sourceHeight)
      const transform = createBeamConeTransform(
        sourcePosition,
        primaryCandidate.longitude,
        primaryCandidate.latitude,
        targetHeight,
      )
      const beamRadius = Math.min(
        UPLINK_SECTOR_MAX_RADIUS,
        Math.max(
          150,
          Math.tan(CesiumMath.toRadians((unit.beamWidth || 14) / 2)) * transform.length,
        ),
      )
      const baseColor = Color.fromCssColorString(isUav ? '#58E2B8' : '#43C9FF')
      const marker = viewer.entities.add({
        id: `uplink-unit-${unit.id}`,
         position: sourcePosition,
         billboard: {
           image: isUav ? UPLINK_UAV_MARKER : UPLINK_STATION_MARKER,
           width: isUav ? 48 : 45,
           height: isUav ? 48 : 45,
          verticalOrigin: VerticalOrigin.CENTER,
          scaleByDistance: new NearFarScalar(2_000, 1.15, 180_000, 0.72),
          distanceDisplayCondition: new DistanceDisplayCondition(0, 280_000),
          disableDepthTestDistance: Number.POSITIVE_INFINITY,
        },
        label: {
          text: `${unit.name}\n${unit.code || unit.id} · ${isUav ? `航高 ${unit.flightAltitude} m` : `海拔 ${unit.altitude} m`}`,
          font: cesiumLabelFont(12),
          fillColor: Color.fromCssColorString(isUav ? '#CFFFF0' : '#D8F5FF'),
         outlineColor: Color.BLACK,
         outlineWidth: 4,
         style: LabelStyle.FILL_AND_OUTLINE,
         showBackground: false,
         backgroundPadding: new Cartesian2(8, 5),
          pixelOffset: new Cartesian2(21, -5),
          horizontalOrigin: HorizontalOrigin.LEFT,
          verticalOrigin: VerticalOrigin.CENTER,
          distanceDisplayCondition: new DistanceDisplayCondition(0, 240_000),
          disableDepthTestDistance: Number.POSITIVE_INFINITY,
        },
      })
      const labelLeader = viewer.entities.add({
        id: `uplink-unit-label-leader-${unit.id}`,
        polyline: {
          positions: [sourcePosition, sourcePosition],
          width: 1,
          material: baseColor.withAlpha(0.36),
        },
      })
      const haloState = { selected: false, dimmed: false }
      const haloColor = new CallbackProperty(() => {
        const phase = reduceMotion ? 0.5 : (Math.sin(performance.now() / 920 + (isUav ? 0.8 : 0)) + 1) / 2
        const alpha = haloState.selected
          ? 0.045 + phase * 0.055
          : haloState.dimmed
            ? 0.012
            : 0.025
        return baseColor.withAlpha(alpha)
      }, false)
      const haloSize = new CallbackProperty(() => {
        if (!haloState.selected) return haloState.dimmed ? 18 : 22
        const phase = reduceMotion ? 0.5 : (Math.sin(performance.now() / 920 + (isUav ? 0.8 : 0)) + 1) / 2
        return 44 + phase * 14
      }, false)
      const groundHalo = viewer.entities.add({
        id: `uplink-unit-halo-${unit.id}`,
        position: sourcePosition,
        point: {
          pixelSize: haloSize,
          color: haloColor,
          outlineColor: baseColor.withAlpha(0.62),
          outlineWidth: 1.5,
          distanceDisplayCondition: new DistanceDisplayCondition(0, 280_000),
          disableDepthTestDistance: Number.POSITIVE_INFINITY,
        },
      })
      const cone = viewer.entities.add({
        id: `uplink-beam-${unit.id}`,
        position: transform.position,
        orientation: transform.orientation,
        cylinder: {
          length: transform.length,
          topRadius: 0,
          bottomRadius: beamRadius,
          material: baseColor.withAlpha(0.085),
          outline: true,
          outlineColor: baseColor.withAlpha(0.55),
          numberOfVerticalLines: 0,
          slices: 48,
        },
      })
      const centerLine = viewer.entities.add({
        id: `uplink-beam-line-${unit.id}`,
        polyline: {
          positions: [sourcePosition, targetPosition],
          width: 2.6,
          material: new PolylineGlowMaterialProperty({
            glowPower: 0.2,
            taperPower: 1,
            color: baseColor.withAlpha(0.82),
          }),
        },
      })
      const dashedLine = viewer.entities.add({
        id: `uplink-beam-dash-${unit.id}`,
        polyline: {
          positions: [sourcePosition, targetPosition],
          width: 1.6,
          material: new PolylineDashMaterialProperty({
            color: baseColor.withAlpha(0.95),
            dashLength: 18,
          }),
        },
      })
      let altitudeLine = null
      if (isUav) {
        altitudeLine = viewer.entities.add({
          id: `uplink-altitude-${unit.id}`,
          polyline: {
            positions: [
              Cartesian3.fromDegrees(unit.longitude, unit.latitude, 8),
              sourcePosition,
            ],
            width: 1,
            material: new PolylineGlowMaterialProperty({
              glowPower: 0.08,
              color: baseColor.withAlpha(0.52),
            }),
          },
        })
      }
      const participatesInFusion = fusionIdSet.has(unit.id)
      groundHalo.show = layersVisible
      cone.show = layersVisible && participatesInFusion
      centerLine.show = layersVisible && participatesInFusion
      dashedLine.show = layersVisible && participatesInFusion
      if (altitudeLine) altitudeLine.show = layersVisible && participatesInFusion
      labelLeader.show = false
      const entities = [marker, labelLeader, groundHalo, cone, centerLine, dashedLine, ...(altitudeLine ? [altitudeLine] : [])]
      uplinkEntitiesRef.current.push(...entities)
      uplinkUnitEntitiesRef.current.set(unit.id, {
        unit,
        position: sourcePosition,
        marker,
        labelLeader,
        groundHalo,
        cone,
        centerLine,
        dashedLine,
        altitudeLine,
        baseColor,
        haloState,
      })
    })

    uplinkVisualUpdateRef.current = () => {
      const activeViewer = viewerRef.current
      if (!activeViewer || activeViewer.isDestroyed() || mapVariantRef.current !== 'uplink') return
      updateUplinkMapVisuals({
        viewer: activeViewer,
        units: uplinkUnitEntitiesRef.current,
        target: uplinkTargetEntitiesRef.current,
        focusedId: selectedUplinkUnitIdRef.current,
        hoveredId: hoveredUplinkUnitIdRef.current,
        fusionIds: new Set(fusionSelectedIdsRef.current),
        layersVisible: layersVisibleRef.current,
      })
    }
    uplinkVisualUpdateRef.current()

    if (!reduceMotion) {
      let lastPulseRender = 0
      uplinkPulseStopRef.current = viewer.clock.onTick.addEventListener(() => {
        const now = performance.now()
        if (now - lastPulseRender < 80 || document.hidden) return
        lastPulseRender = now
        viewer.scene.requestRender()
      })
    }
    if (!uplinkSelectionReadyRef.current) flyUplinkCamera(viewer, uplinkTerminal, modeRef.current, true)
    viewer.scene.requestRender()
  }, [fusionSelectedIds, layersVisible, loading, mapVariant, uplinkTerminal, uplinkUnits])

  useEffect(() => {
    const viewer = viewerRef.current
    if (!viewer || viewer.isDestroyed() || mapVariant !== 'uplink') return
    uplinkVisualUpdateRef.current?.()
    const selectedUnit = uplinkUnits.find((unit) => unit.id === selectedUplinkUnitId)
    if (!uplinkSelectionReadyRef.current) {
      uplinkSelectionReadyRef.current = true
      flyUplinkCamera(viewer, uplinkTerminalRef.current, modeRef.current, true)
    } else if (selectedUnit) {
      focusUplinkUnit(viewer, selectedUnit, modeRef.current)
    } else {
      flyUplinkCamera(viewer, uplinkTerminalRef.current, modeRef.current)
    }
    viewer.scene.requestRender()
  }, [loading, mapVariant, selectedUplinkUnitId, uplinkTerminal?.id, uplinkUnits])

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
      const isReportedByStation = visibleSatelliteIds.includes(id)
      const satelliteIndex = satellites.findIndex((item) => item.id === id)
      const satellite = satellites[satelliteIndex]
      const visual = getSatelliteVisualPosition(satellite, satelliteIndex)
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
      marker.label.text = `${satellite.id}  ${satellite.beam}`
      const orbitConfig = ORBIT_CONFIGS[satelliteIndex % ORBIT_CONFIGS.length]
      const defaultLabelOffset = SATELLITE_LABEL_OFFSETS[satelliteIndex] ?? [14, 0]
      const labelOffsetX = selected ? (orbitConfig.offset[0] >= 0 ? 20 : -20) : defaultLabelOffset[0]
      const labelOffsetY = selected ? (orbitConfig.offset[1] >= 0 ? -23 : 23) : defaultLabelOffset[1]
      marker.label.pixelOffset = new Cartesian2(labelOffsetX, labelOffsetY)
      marker.label.horizontalOrigin = labelOffsetX < 0 ? HorizontalOrigin.RIGHT : HorizontalOrigin.LEFT
      marker.show = isReportedByStation
      marker.label.show = isReportedByStation && (selected || !hasSelection)
      marker.label.fillColor = selected ? Color.fromCssColorString('#FFFFFF') : Color.fromCssColorString('#DDE2E7')
      marker.label.backgroundColor = selected ? Color.fromCssColorString('#111720').withAlpha(0.82) : Color.fromCssColorString('#10151D').withAlpha(0.68)
      const showOrbit = isReportedByStation && layersVisible && (selected || (!hasSelection && isPrimaryOrbitTrack))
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
          disableDepthTestDistance: 0,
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
          disableDepthTestDistance: 0,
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
        },
      }))
      const coverageEntities = [
        coverage,
        coverageCone,
        coverageLabel,
        coverageRing,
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
  }, [selectedIds, visibleSatelliteIds, layersVisible, loading])

  useEffect(() => {
    const viewer = viewerRef.current
    if (!viewer || viewer.isDestroyed()) return
    const stationEntity = viewer.entities.getById('monitoring-station')
    if (!monitoringStation) {
      if (stationEntity) stationEntity.show = false
      viewer.scene.requestRender()
      return
    }
    const stationPosition = Cartesian3.fromDegrees(monitoringStation.longitude, monitoringStation.latitude, 80)
    if (stationEntity) {
      stationEntity.show = true
      stationEntity.position = stationPosition
      stationEntity.label.text = `${monitoringStation.id}  ${monitoringStation.shortName}`
    }
    viewer.scene.requestRender()
  }, [monitoringStation, loading])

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
    if (resetSignal <= 0) return
    if (mapVariant === 'uplink') flyUplinkCamera(viewerRef.current, uplinkTerminalRef.current, modeRef.current)
    else flyCesiumCamera(viewerRef.current, modeRef.current)
  }, [mapVariant, resetSignal])

  return (
    <div className="cesium-map-shell">
      <div
        ref={mountRef}
        className="cesium-map"
        role="application"
        aria-label={mapVariant === 'uplink'
          ? '高清三维上行测向地图；使用热力渐变圆展示各监测站与无人机的测向结果，多源结果叠加形成可疑位置与融合定位'
          : '三维地球、城市地图、卫星轨迹及波束覆盖交互视图；点击空白区域显示或隐藏卡片栏'}
      />
      {loading ? <div className="cesium-loading"><span /><small>{mapVariant === 'uplink' ? '正在加载三维测向态势…' : '正在加载三维地球与空间对象…'}</small></div> : null}
    </div>
  )
}

function MapPanel({
  selectedIds,
  selectedCell,
  visibleSatelliteIds,
  monitoringStation,
  onBlankToggle,
  panelTitle,
  panelTitleMeta,
  className = '',
  mapVariant = 'downlink',
  uplinkUnits = [],
  uplinkTerminal = null,
  selectedUplinkUnitId = null,
  fusionSelectedIds = EMPTY_ID_LIST,
  onSelectUplinkUnit,
}) {
  const [layersVisible, setLayersVisible] = useState(true)
  const [resetSignal, setResetSignal] = useState(0)
  const [mapMode, setMapMode] = useState(mapVariant === 'uplink' ? 'uplink-3d' : 'global')
  const cesiumApiRef = useRef(null)
  const mapStageRef = useRef(null)
  const focusedSatellite = satellites.find((satellite) => satellite.id === selectedIds.at(-1))
  const focusedSatelliteIndex = focusedSatellite ? selectedIds.indexOf(focusedSatellite.id) : -1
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
      className={`map-panel ${className}`.trim()}
      title={panelTitle || (mapMode === 'city' ? '上海城市监测地图' : '空间态势感知')}
      titleMeta={panelTitleMeta}
      icon={MapIcon}
      action={
        <div className="segmented-control" aria-label="地图模式">
          {mapVariant === 'uplink' ? (
            <>
              <button aria-pressed={mapMode === 'uplink-3d'} className={mapMode === 'uplink-3d' ? 'is-active' : ''} onClick={() => setMapMode('uplink-3d')}>三维测向</button>
              <button aria-pressed={mapMode === 'uplink-top'} className={mapMode === 'uplink-top' ? 'is-active' : ''} onClick={() => setMapMode('uplink-top')}>俯视地图</button>
            </>
          ) : (
            <>
              <button aria-pressed={mapMode === 'global'} className={mapMode === 'global' ? 'is-active' : ''} onClick={() => setMapMode('global')}>三维地球</button>
              <button aria-pressed={mapMode === 'city'} className={mapMode === 'city' ? 'is-active' : ''} onClick={() => setMapMode('city')}>城市地图</button>
            </>
          )}
        </div>
      }
    >
      <div ref={mapStageRef} className={`map-stage ${mapMode === 'city' ? 'is-city' : ''} ${focusedSatellite ? 'has-satellite-detail' : ''}`}>
        <CesiumGlobe
          selectedIds={selectedIds}
          selectedCell={selectedCell}
          visibleSatelliteIds={visibleSatelliteIds}
          monitoringStation={monitoringStation}
          layersVisible={layersVisible}
          resetSignal={resetSignal}
          mode={mapMode}
          mapVariant={mapVariant}
          uplinkUnits={uplinkUnits}
          uplinkTerminal={uplinkTerminal}
          selectedUplinkUnitId={selectedUplinkUnitId}
          fusionSelectedIds={fusionSelectedIds}
          onSelectUplinkUnit={onSelectUplinkUnit}
          onReady={(api) => { cesiumApiRef.current = api }}
          onBlankClick={onBlankToggle}
        />
        <div className="map-grid-overlay" aria-hidden="true" />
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
        {mapVariant === 'uplink' ? (
          <div className="uplink-map-legend is-cesium" aria-label="上行测向图例">
            <span><img className="uplink-legend-unit-symbol" src={UPLINK_STATION_MARKER} alt="" aria-hidden="true" />监测站</span>
            <span><img className="uplink-legend-unit-symbol" src={UPLINK_UAV_MARKER} alt="" aria-hidden="true" />无人机</span>
            <span><i className="station-line-symbol" />监测站测向线</span>
            <span><i className="uav-line-symbol" />无人机测向线</span>
            <span><i className="sector-symbol" />测向扇区</span>
            <span><i className="heat-symbol" />测向结果叠加区</span>
            <span><i className="primary-symbol" />可疑位置</span>
          </div>
        ) : null}
      </div>
    </Panel>
  )
}

const SPECTRUM_MIN = 10.7
const SPECTRUM_MAX = 12.7
const SPECTRUM_BANDWIDTH = 0.25
const SPECTRUM_POINTS = 720
const SPECTRUM_SIGNAL_COLOR = '#FFD60A'
const WATERFALL_DETECTION_THRESHOLD = 34
const WATERFALL_MIN_SIGNAL_RUN_POINTS = 8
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
      grid: { left: 48, right: 14, top: 30, bottom: 29 },
      tooltip: {
        trigger: 'axis',
        backgroundColor: 'rgba(4,14,39,.96)',
        borderColor: 'rgba(255,214,10,.72)',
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
        lineStyle: { width: 1.35, color: SPECTRUM_SIGNAL_COLOR, shadowBlur: 5, shadowColor: 'rgba(255,214,10,.42)' },
        markArea: {
          silent: true,
          itemStyle: { color: 'rgba(28,105,224,.13)', borderColor: 'rgba(79,174,255,.56)', borderWidth: 1 },
          label: { show: false },
          data: [[{ xAxis: initialWindow.start }, { xAxis: initialWindow.end }]],
        },
      }, {
        type: 'line', data: [], silent: true,
        markArea: {
          silent: true,
          label: { show: true, position: 'top', distance: 7, color: '#F1F7FF', fontSize: 11, fontFamily: 'Arial, Microsoft YaHei, sans-serif' },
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
          label: { show: false },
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
  [0, [255, 247, 125]],
  [0.5, [255, 186, 0]],
  [1, [239, 155, 15]],
]

function waterfallRgba(power) {
  if (power < WATERFALL_DETECTION_THRESHOLD) return [0, 0, 0, 0]
  const normalized = Math.max(0, Math.min(1, (power - WATERFALL_DETECTION_THRESHOLD) / (75 - WATERFALL_DETECTION_THRESHOLD)))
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
  const rgb = lower[1].map((value, index) => Math.round(value + (upper[1][index] - value) * ratio))
  return [...rgb, 250]
}

function getWaterfallSignalMask(values) {
  const mask = new Uint8Array(values.length)
  let runStart = -1
  for (let index = 0; index <= values.length; index += 1) {
    const aboveThreshold = index < values.length && values[index] >= WATERFALL_DETECTION_THRESHOLD
    if (aboveThreshold && runStart < 0) runStart = index
    if (!aboveThreshold && runStart >= 0) {
      if (index - runStart >= WATERFALL_MIN_SIGNAL_RUN_POINTS) mask.fill(1, runStart, index)
      runStart = -1
    }
  }
  return mask
}

function WaterfallCanvas({ paused, frame, updateWindow }) {
  const ref = useRef(null)
  const rowRef = useRef(new Float32Array(SPECTRUM_POINTS + 1))

  const paintRow = (ctx, canvas, y, values) => {
    const image = ctx.createImageData(canvas.width, 1)
    const signalMask = getWaterfallSignalMask(values)
    for (let x = 0; x < canvas.width; x += 1) {
      const index = Math.min(SPECTRUM_POINTS, Math.floor((x / Math.max(canvas.width - 1, 1)) * SPECTRUM_POINTS))
      const [red, green, blue, alpha] = signalMask[index]
        ? waterfallRgba(values[index])
        : [0, 0, 0, 0]
      const offset = x * 4
      image.data[offset] = red
      image.data[offset + 1] = green
      image.data[offset + 2] = blue
      image.data[offset + 3] = alpha
    }
    ctx.putImageData(image, 0, y)
  }

  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas.getContext('2d')
    const resize = () => {
      canvas.width = Math.max(1, Math.floor(canvas.clientWidth))
      canvas.height = Math.max(1, Math.floor(canvas.clientHeight))
      ctx.clearRect(0, 0, canvas.width, canvas.height)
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
    const ctx = canvas.getContext('2d')
    if (!canvas.width || !canvas.height) return
    const history = ctx.getImageData(0, 0, canvas.width, Math.max(1, canvas.height - 1))
    ctx.putImageData(history, 0, 1)
    const values = rowRef.current
    for (let index = 0; index <= SPECTRUM_POINTS; index += 1) {
      const freq = SPECTRUM_MIN + (index / SPECTRUM_POINTS) * (SPECTRUM_MAX - SPECTRUM_MIN)
      if (freq >= updateWindow.start && freq <= updateWindow.end) {
        values[index] = simulateSpectrumPower(freq, index, frame)
      }
    }
    paintRow(ctx, canvas, 0, values)
  }, [frame, paused, updateWindow.start, updateWindow.end])

  return <canvas ref={ref} className="waterfall-canvas" aria-label={`10.7 到 12.7 GHz 历史频谱瀑布图；低于 ${WATERFALL_DETECTION_THRESHOLD} dB 或窄于 ${WATERFALL_MIN_SIGNAL_RUN_POINTS} 个采样点的零散结果透明，有效信号按浅黄到深橙黄连续显示`} />
}

function SpectrumPanel({ realtime }) {
  const [paused, setPaused] = useState(false)
  const [updateWindow, setUpdateWindow] = useState(getSpectrumWindow(0))
  const [zoomResetSignal, setZoomResetSignal] = useState(0)
  return (
    <Panel
      id="downlink-spectrum-panel"
      className="spectrum-panel"
      title="下行实时频谱"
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
          <SpectrumChart paused={paused} frame={realtime.frames} updateWindow={updateWindow} onWindowChange={setUpdateWindow} resetSignal={zoomResetSignal} />
          <div className="chart-readouts chart-readouts-bottom"><span>Center <strong>11.700 GHz</strong></span><span>Span <strong>2.000 GHz</strong></span><span>RBW <strong>100 kHz</strong></span><span>VBW <strong>100 kHz</strong></span><span>SWT <strong>67.5 ms</strong></span></div>
        </div>
        <div className="waterfall-wrap">
          <div className="waterfall-title"><span><b>频谱检测</b><em>10.700–12.700 GHz</em></span>{paused ? <strong>已暂停</strong> : null}</div>
          <span className="waterfall-time-label is-latest">最新</span>
          <span className="waterfall-time-label is-earliest">早期</span>
          <WaterfallCanvas paused={paused} frame={realtime.frames} updateWindow={updateWindow} />
          <div className="heat-scale" aria-label="信号强度色标"><span>阈值 {WATERFALL_DETECTION_THRESHOLD} dB</span><i /><span>75 dB</span></div>
        </div>
      </div>
    </Panel>
  )
}

function MonitoringStationSelector({ stations, selectedStationId, reportCounts, onSelect }) {
  return (
    <Panel
      className="selected-panel station-panel"
      title="监测站点选择"
      icon={TowerControl}
      action={<span className="live-label"><StatusDot tone="cyan" pulse />{stations.length} 个站点</span>}
    >
      <fieldset className="station-list">
        <legend className="sr-only">选择监测站点</legend>
        {stations.map((station) => {
          const selected = station.id === selectedStationId
          const counts = reportCounts[station.id]
          return (
            <label key={station.id} className={`station-card ${selected ? 'is-selected' : ''}`}>
              <input
                className="station-radio-input"
                type="checkbox"
                value={station.id}
                checked={selected}
                aria-label={`${selected ? '取消选择' : '选择'}${station.name}`}
                onChange={() => onSelect(selected ? null : station.id)}
              />
              <span className="station-radio-mark" aria-hidden="true"><i /></span>
              <span className="station-card-content">
                <span className="station-card-head"><strong>{station.name}</strong><em><StatusDot tone="cyan" pulse={selected} />{station.status}</em></span>
                <span className="station-card-meta"><b>{station.id}</b><span>{station.receiver}</span></span>
                <small>{station.location}</small>
                <span className="station-report-counts" aria-label={`${counts.satellites} 颗卫星，${counts.cells} 个小区，${counts.terminals} 个终端`}>
                  <span><strong>{counts.satellites}</strong> 卫星</span>
                  <span><strong>{counts.cells}</strong> 小区</span>
                  <span><strong>{counts.terminals}</strong> 终端</span>
                </span>
              </span>
            </label>
          )
        })}
      </fieldset>
    </Panel>
  )
}

function TerminalsPanel({ results, onLocate }) {
  const [query, setQuery] = useState('')
  const retainedTerminals = results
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
  const [selectedStationId, setSelectedStationId] = useState(null)
  const [panelsVisible, setPanelsVisible] = useState(true)
  const [spectrumExpanded, setSpectrumExpanded] = useState(true)
  const toggleSatellite = (id) => {
    setSelectedIds((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id])
  }
  const selectedStation = useMemo(
    () => monitoringStations.find((station) => station.id === selectedStationId) ?? null,
    [selectedStationId],
  )
  const stationSatellites = useMemo(
    () => selectedStationId ? satellites.filter((satellite) => satellite.stationIds.includes(selectedStationId)) : satellites,
    [selectedStationId],
  )
  const stationSatelliteIds = useMemo(
    () => stationSatellites.map((satellite) => satellite.id),
    [stationSatellites],
  )
  const stationCells = useMemo(
    () => selectedStationId ? cells.filter((cell) => cell.stationId === selectedStationId) : cells,
    [selectedStationId],
  )
  const stationTerminals = useMemo(
    () => selectedStationId ? terminals.filter((terminal) => terminal.stationIds.includes(selectedStationId)) : terminals,
    [selectedStationId],
  )
  const stationReportCounts = useMemo(() => Object.fromEntries(monitoringStations.map((station) => [
    station.id,
    {
      satellites: satellites.filter((satellite) => satellite.stationIds.includes(station.id)).length,
      cells: cells.filter((cell) => cell.stationId === station.id).length,
      terminals: terminals.filter((terminal) => terminal.stationIds.includes(station.id)).length,
    },
  ])), [])
  const selectedCell = stationCells.find((cell) => cell.id === selectedCellId)
  const selectStation = (stationId) => {
    setSelectedStationId(stationId)
    setSelectedIds([])
    setSelectedCellId(null)
  }
  return (
    <div className={`downlink-grid dashboard-page ${panelsVisible ? 'are-panels-visible' : 'are-panels-hidden'} ${spectrumExpanded ? 'is-spectrum-expanded' : 'is-spectrum-collapsed'}`}>
      <div className="dashboard-column dashboard-column-left" aria-hidden={!panelsVisible}>
        <MonitoringStationSelector stations={monitoringStations} selectedStationId={selectedStationId} reportCounts={stationReportCounts} onSelect={selectStation} />
        <TerminalsPanel key={selectedStationId ?? 'all-stations'} results={stationTerminals} onLocate={onLocate} />
      </div>

      <div className="dashboard-column dashboard-column-center">
        <MapPanel
          selectedIds={selectedIds}
          selectedCell={selectedCell}
          visibleSatelliteIds={stationSatelliteIds}
          monitoringStation={selectedStation}
          onBlankToggle={() => setPanelsVisible((visible) => !visible)}
        />
        <button
          type="button"
          className="spectrum-drawer-toggle"
          aria-controls="downlink-spectrum-panel"
          aria-expanded={spectrumExpanded}
          aria-label={spectrumExpanded ? '收起下行实时频谱' : '展开下行实时频谱'}
          title={spectrumExpanded ? '收起下行实时频谱' : '展开下行实时频谱'}
          onClick={() => setSpectrumExpanded((expanded) => !expanded)}
        >
          {spectrumExpanded
            ? <ChevronDown size={20} strokeWidth={2} aria-hidden="true" />
            : <ChevronUp size={20} strokeWidth={2} aria-hidden="true" />}
        </button>
        <SpectrumPanel realtime={realtime} />
      </div>

      <div className="dashboard-column dashboard-column-right" aria-hidden={!panelsVisible}>
        <Panel
          className="satellites-panel"
          title="近邻星链卫星"
          icon={Satellite}
          action={<span className="live-label"><StatusDot tone="cyan" pulse />{stationSatellites.length} 颗跟踪中</span>}
        >
          <div className="timeline-labels"><span>卫星</span><span>-15分钟</span><strong>当前</strong><span>+15分钟</span></div>
          <div className="satellite-list">
            {stationSatellites.map((satellite) => {
              const colorIndex = Math.max(0, selectedIds.indexOf(satellite.id))
              return <SatelliteRow key={satellite.id} satellite={satellite} selected={selectedIds.includes(satellite.id)} color={beamColors[colorIndex % beamColors.length]} onToggle={() => toggleSatellite(satellite.id)} />
            })}
          </div>
        </Panel>

        <Panel className="cells-panel" title="解析小区" icon={Box} action={<span className="live-label"><StatusDot tone="cyan" pulse />{stationCells.length} 个小区</span>}>
          <div className="cell-list">
            {stationCells.map((cell) => <CellRow key={cell.id} cell={cell} selected={selectedCellId === cell.id} onSelect={() => setSelectedCellId((current) => current === cell.id ? null : cell.id)} />)}
          </div>
        </Panel>
      </div>
      <span className="sr-only" aria-live="polite">{panelsVisible ? '卡片栏已显示，点击地球空白区域可隐藏' : '卡片栏已隐藏，点击地球空白区域可显示'}</span>
      <span className="sr-only" aria-live="polite">下行实时频谱已{spectrumExpanded ? '展开' : '收起'}</span>
      <span className="sr-only" aria-live="polite">{selectedStation ? `已选择${selectedStation.name}` : '未选择监测站点，当前展示全部站点数据'}，当前展示 {stationSatellites.length} 颗卫星、{stationCells.length} 个小区和 {stationTerminals.length} 个终端</span>
    </div>
  )
}

function MiniLineChart({
  values,
  labels,
  color = '#2DA8FF',
  area = true,
  max,
  min,
  unit = '',
  highlightLast = false,
  chartGrid,
  axisFontSize = 10,
  labelStep = 1,
  lineWidth = 2,
  averageValue = null,
}) {
  const ref = useRef(null)
  const chartRef = useRef(null)

  useEffect(() => {
    const chart = echarts.init(ref.current, null, { renderer: 'canvas' })
    chartRef.current = chart
    const observer = new ResizeObserver(() => chart.resize())
    observer.observe(ref.current)
    return () => {
      observer.disconnect()
      chart.dispose()
      chartRef.current = null
    }
  }, [])

  useEffect(() => {
    const chart = chartRef.current
    if (!chart) return
    const axisLabels = labels || values.map((_, i) => i + 1)
    chart.setOption({
      animation: false,
      animationDuration: 0,
      animationDurationUpdate: 0,
      grid: chartGrid || { left: unit ? 64 : 40, right: 12, top: 14, bottom: 28 },
      tooltip: {
        trigger: 'axis',
        backgroundColor: 'rgba(2,14,24,.95)',
        borderColor: color,
        textStyle: { color: '#dffcff', fontFamily: 'Microsoft YaHei, sans-serif', fontSize: 13 },
        valueFormatter: (value) => `${value}${unit ? ` ${unit}` : ''}`,
      },
      xAxis: {
        type: 'category',
        boundaryGap: false,
        data: axisLabels,
        axisLine: { lineStyle: { color: '#294553' } },
        axisTick: { show: false },
        axisLabel: {
          color: '#718e9b',
          fontFamily: 'Microsoft YaHei, sans-serif',
          fontSize: axisFontSize,
          interval: 0,
          formatter: (value, index) => index === axisLabels.length - 1 || index % labelStep === 0 ? value : '',
        },
      },
      yAxis: {
        type: 'value',
        min,
        max,
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: { color: '#718e9b', fontFamily: 'Microsoft YaHei, sans-serif', fontSize: axisFontSize, formatter: unit ? `{value} ${unit}` : '{value}' },
        splitLine: { lineStyle: { color: 'rgba(81,133,151,.12)' } },
      },
      series: [{
        type: 'line',
        data: values,
        showSymbol: false,
        smooth: true,
        lineStyle: { color, width: lineWidth, shadowBlur: 6, shadowColor: `${color}AA` },
        areaStyle: area ? { color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [{ offset: 0, color: `${color}38` }, { offset: 1, color: `${color}00` }]) } : undefined,
        markPoint: highlightLast ? {
          symbol: 'circle',
          symbolSize: 10,
          label: { show: false },
          itemStyle: { color: '#FFF6CF', borderColor: color, borderWidth: 3, shadowBlur: 10, shadowColor: color },
          data: [{ coord: [axisLabels.at(-1), values.at(-1)], value: values.at(-1) }],
        } : undefined,
        markLine: Number.isFinite(averageValue) ? {
          silent: true,
          symbol: 'none',
          lineStyle: { color: 'rgba(214, 232, 245, .78)', width: 1.5, type: 'dashed' },
          label: {
            show: true,
            position: 'insideEndTop',
            color: '#d6e8f5',
            backgroundColor: 'rgba(8, 21, 40, .88)',
            borderColor: 'rgba(214, 232, 245, .24)',
            borderWidth: 1,
            borderRadius: 3,
            padding: [3, 6],
            fontFamily: 'Microsoft YaHei, sans-serif',
            fontSize: 12,
            formatter: `均值 ${averageValue.toFixed(1)}${unit ? ` ${unit}` : ''}`,
          },
          data: [{ yAxis: averageValue }],
        } : undefined,
      }],
    }, { notMerge: true, lazyUpdate: false })
  }, [values, labels, color, area, highlightLast, max, min, unit, chartGrid, axisFontSize, labelStep, lineWidth, averageValue])
  return <div ref={ref} className="mini-line-chart" />
}

function getDirectionAngle(origin, target) {
  return Math.atan2(target.y - origin.y, target.x - origin.x) * (180 / Math.PI)
}

function getDirectionDistance(origin, target) {
  return Math.hypot(target.x - origin.x, target.y - origin.y)
}

function UplinkDirectionMap({ units, terminal, selectedUnitId, onSelectUnit, viewMode }) {
  const mapRef = useRef(null)
  const [zoom, setZoom] = useState(1)
  const [layersVisible, setLayersVisible] = useState(true)
  const primaryCandidate = terminal.solution.candidates[0]
  const participatingIds = new Set(primaryCandidate.unitIds)
  const toggleFullscreen = async () => {
    if (document.fullscreenElement) await document.exitFullscreen?.()
    else await mapRef.current?.requestFullscreen?.()
  }

  return (
    <div ref={mapRef} className={`uplink-direction-map is-${viewMode}-mode`} role="application" aria-label={`${terminal.id} 上行测向态势地图`}>
      <div className="uplink-map-canvas" style={{ transform: `scale(${zoom})` }}>
        <div className="uplink-city-grid" aria-hidden="true" />
        <div className="uplink-road road-a" aria-hidden="true" />
        <div className="uplink-road road-b" aria-hidden="true" />
        <div className="uplink-road road-c" aria-hidden="true" />

        {layersVisible ? terminal.solution.candidates.map((candidate, index) => (
          <button
            type="button"
            key={candidate.id}
            className={`uplink-heat-zone heat-${index + 1} ${index === 0 ? 'is-primary' : ''}`}
            style={{
              left: `${candidate.mapPosition.x}%`,
              top: `${candidate.mapPosition.y}%`,
              '--heat-confidence': candidate.confidence / 100,
              '--heat-size': `${Math.max(64, (candidate.errorRadius || terminal.solution.errorRadius) * 0.72)}px`,
            }}
            aria-label={`候选位置${index + 1}，${candidate.latitude.toFixed(5)}，${candidate.longitude.toFixed(5)}，置信度${candidate.confidence}%`}
          >
            {index === 0 ? <span className="uplink-confidence-marker"><LocateFixed size={16} /></span> : null}
            <span className="uplink-heat-tooltip">
              <strong>{index === 0 ? '主融合位置' : `候选位置 ${index + 1}`} · {candidate.confidence}%</strong>
              <small>{candidate.latitude.toFixed(5)}° N</small>
              <small>{candidate.longitude.toFixed(5)}° E</small>
              <small>误差半径 {candidate.errorRadius || terminal.solution.errorRadius} m</small>
              <small>{candidate.unitIds.length} 个测向单元叠加</small>
            </span>
          </button>
        )) : null}

        {units.map((unit) => {
          const isParticipating = participatingIds.has(unit.id)
          const angle = getDirectionAngle(unit.mapPosition, primaryCandidate.mapPosition)
          const distance = getDirectionDistance(unit.mapPosition, primaryCandidate.mapPosition)
          return (
            <button
              type="button"
              key={unit.id}
              className={`uplink-map-unit ${unit.type === '无人机' ? 'is-uav' : 'is-station'} ${selectedUnitId === unit.id ? 'is-selected' : ''} ${isParticipating ? 'is-participating' : ''}`}
              style={{ left: `${unit.mapPosition.x}%`, top: `${unit.mapPosition.y}%` }}
              aria-pressed={selectedUnitId === unit.id}
              aria-label={`选择${unit.name}，当前接收强度${unit.strength} dBm`}
              onClick={() => onSelectUnit(unit.id)}
            >
              {layersVisible && isParticipating ? (
                <span
                  className="uplink-bearing"
                  style={{ '--bearing-angle': `${angle}deg`, '--bearing-length': `${Math.max(170, distance * 7.8)}px` }}
                  aria-hidden="true"
                >
                  <i />
                </span>
              ) : null}
              <span className="uplink-map-unit-icon">{unit.type === '无人机' ? <Plane size={15} /> : <TowerControl size={15} />}</span>
              <span className="uplink-map-unit-copy"><strong>{unit.id}</strong><small>{unit.strength} dBm</small></span>
              <span className="uplink-map-unit-tooltip">
                <strong>{unit.name}</strong>
                <small>方向角 {unit.azimuth}° · 俯仰角 {unit.elevation}°</small>
                <small>{unit.type === '无人机' ? `航高 ${unit.flightAltitude} m · 电量 ${unit.battery}%` : `海拔 ${unit.altitude} m`}</small>
              </span>
            </button>
          )
        })}
      </div>

      <div className="map-toolbar uplink-map-toolbar">
        <IconButton label="放大" icon={Plus} onClick={() => setZoom((value) => Math.min(1.2, Number((value + 0.08).toFixed(2))))} />
        <IconButton label="缩小" icon={Minus} onClick={() => setZoom((value) => Math.max(0.84, Number((value - 0.08).toFixed(2))))} />
        <IconButton label="复位" icon={RotateCcw} onClick={() => setZoom(1)} />
        <IconButton label="图层" icon={Layers3} active={layersVisible} onClick={() => setLayersVisible((value) => !value)} />
        <IconButton label="全屏" icon={Maximize2} onClick={toggleFullscreen} />
      </div>
      <div className="uplink-map-legend" aria-label="测向图例">
        <span><img className="uplink-legend-unit-symbol" src={UPLINK_STATION_MARKER} alt="" aria-hidden="true" />监测站</span>
        <span><img className="uplink-legend-unit-symbol" src={UPLINK_UAV_MARKER} alt="" aria-hidden="true" />无人机</span>
        <span><i className="bearing-symbol" />测向方向</span>
        <span><i className="heat-symbol" />疑似区域</span>
      </div>
      <div className="city-caption"><MapIcon size={14} /><span>上海市测向态势 · {terminal.id}</span></div>
    </div>
  )
}

function buildUplinkFusionResult(terminal, selectedIds) {
  const baseSolution = terminal.solution
  const baseCandidate = baseSolution.candidates[0]
  const orderedIds = uplinkDirectionUnits
    .map((unit) => unit.id)
    .filter((id) => selectedIds.includes(id))
  const selectedUnits = uplinkDirectionUnits.filter((unit) => orderedIds.includes(unit.id))
  const selectedCount = selectedUnits.length
  const defaultIds = baseCandidate.unitIds
  const isDefaultCombination = orderedIds.length === defaultIds.length
    && defaultIds.every((id) => orderedIds.includes(id))
  const combinationSeed = orderedIds.join('').split('').reduce((total, char, index) => (
    total + char.charCodeAt(0) * (index + 3)
  ), 17)
  const angle = CesiumMath.toRadians(combinationSeed % 360)
  const offsetMagnitude = selectedCount <= 1
    ? 0.0042
    : selectedCount === 2
      ? 0.003
      : selectedCount === 3
        ? 0.0017
        : selectedCount === 4
          ? 0.0008
          : 0
  const latitude = isDefaultCombination
    ? baseSolution.latitude
    : baseSolution.latitude + Math.sin(angle) * offsetMagnitude
  const longitude = isDefaultCombination
    ? baseSolution.longitude
    : baseSolution.longitude + Math.cos(angle) * offsetMagnitude
  const confidencePenalty = selectedCount === 2 ? 17 : selectedCount === 3 ? 9 : selectedCount === 4 ? 4 : 0
  const confidence = selectedCount >= 2
    ? Number(Math.max(42, baseSolution.confidence - confidencePenalty + (isDefaultCombination ? 0 : (combinationSeed % 7) * 0.35)).toFixed(1))
    : null
  const errorScale = selectedCount === 2 ? 2.7 : selectedCount === 3 ? 1.75 : selectedCount === 4 ? 1.28 : 1
  const errorRadius = selectedCount >= 2
    ? Math.round(baseSolution.errorRadius * errorScale + (isDefaultCombination ? 0 : combinationSeed % 19))
    : null
  const method = selectedCount === 0
    ? '等待选择测向单元'
    : selectedCount === 1
      ? '单源方向测向'
      : selectedCount === 2
        ? '双站交汇测向'
        : '多站联合测向'
  const latitudeShift = latitude - baseSolution.latitude
  const longitudeShift = longitude - baseSolution.longitude
  const candidates = baseSolution.candidates.map((candidate, index) => {
    const confidenceDrop = index * (selectedCount === 2 ? 15 : 12)
    const retainedSupportIds = candidate.unitIds.filter((id) => orderedIds.includes(id))
    const candidateSupportIds = index === 0 || retainedSupportIds.length < 2
      ? orderedIds
      : retainedSupportIds
    return {
      ...candidate,
      latitude: candidate.latitude + latitudeShift * (1 + index * 0.14),
      longitude: candidate.longitude + longitudeShift * (1 + index * 0.14),
      confidence: confidence === null ? null : Number(Math.max(24, confidence - confidenceDrop).toFixed(1)),
      errorRadius: errorRadius === null ? null : Math.round(errorRadius * (1 + index * 0.58)),
      unitIds: candidateSupportIds,
    }
  })

  return {
    ...terminal,
    solution: {
      ...baseSolution,
      latitude,
      longitude,
      confidence,
      errorRadius,
      unitCount: selectedCount,
      method,
      canLocate: selectedCount >= 2,
      selectedUnitIds: orderedIds,
      candidates,
    },
  }
}

function getUplinkViewLevel(height) {
  if (height >= UPLINK_VIEW_FAR_HEIGHT) return 'far'
  if (height <= UPLINK_VIEW_NEAR_HEIGHT) return 'near'
  return 'mid'
}

function estimateCesiumLabelSize(text, level = 'mid') {
  const lines = `${text}`.split('\n')
  const longestLine = Math.max(...lines.map((line) => Array.from(line).length), 1)
  const characterWidth = level === 'far' ? 6.5 : 7
  return {
    width: Math.min(Math.max(longestLine * characterWidth + 22, level === 'far' ? 60 : 88), 250),
    height: lines.length * (level === 'far' ? 16 : 17) + 12,
  }
}

function labelRect(screenPosition, placement, size) {
  const anchorX = screenPosition.x + placement.x
  const anchorY = screenPosition.y + placement.y
  const left = placement.horizontalOrigin === HorizontalOrigin.RIGHT
    ? anchorX - size.width
    : placement.horizontalOrigin === HorizontalOrigin.CENTER
      ? anchorX - size.width / 2
      : anchorX
  const top = placement.verticalOrigin === VerticalOrigin.BOTTOM
    ? anchorY - size.height
    : anchorY
  return {
    left,
    top,
    right: left + size.width,
    bottom: top + size.height,
  }
}

function rectsOverlap(first, second, gap = 7) {
  return !(
    first.right + gap <= second.left
    || first.left >= second.right + gap
    || first.bottom + gap <= second.top
    || first.top >= second.bottom + gap
  )
}

const UPLINK_LABEL_PLACEMENTS = Object.freeze([
  { x: 22, y: -12, horizontalOrigin: HorizontalOrigin.LEFT, verticalOrigin: VerticalOrigin.BOTTOM },
  { x: -22, y: -12, horizontalOrigin: HorizontalOrigin.RIGHT, verticalOrigin: VerticalOrigin.BOTTOM },
  { x: 22, y: 14, horizontalOrigin: HorizontalOrigin.LEFT, verticalOrigin: VerticalOrigin.TOP },
  { x: -22, y: 14, horizontalOrigin: HorizontalOrigin.RIGHT, verticalOrigin: VerticalOrigin.TOP },
])

function findUplinkLabelPlacement(screenPosition, size, viewport, occupiedRects, required = false) {
  const safeRight = viewport.width - UPLINK_LABEL_SAFE_AREA.right
  const safeBottom = viewport.height - UPLINK_LABEL_SAFE_AREA.bottom
  const centeredPlacements = UPLINK_LABEL_PLACEMENTS.map((placement) => ({
    ...placement,
    x: placement.horizontalOrigin === HorizontalOrigin.RIGHT
      ? placement.x - size.width / 2
      : placement.x + size.width / 2,
    horizontalOrigin: HorizontalOrigin.CENTER,
  }))
  for (const placement of centeredPlacements) {
    const rect = labelRect(screenPosition, placement, size)
    const inside = rect.left >= UPLINK_LABEL_SAFE_AREA.left
      && rect.top >= UPLINK_LABEL_SAFE_AREA.top
      && rect.right <= safeRight
      && rect.bottom <= safeBottom
    if (inside && !occupiedRects.some((occupied) => rectsOverlap(rect, occupied))) {
      return { ...placement, rect }
    }
  }
  if (!required) return null
  const preferLeft = screenPosition.x > viewport.width * 0.62
  const preferBottom = screenPosition.y < viewport.height * 0.3
  const horizontalOrigin = HorizontalOrigin.CENTER
  const verticalOrigin = preferBottom ? VerticalOrigin.TOP : VerticalOrigin.BOTTOM
  const unclamped = {
    x: preferLeft ? -(22 + size.width / 2) : 22 + size.width / 2,
    y: preferBottom ? 14 : -12,
    horizontalOrigin,
    verticalOrigin,
  }
  const initialRect = labelRect(screenPosition, unclamped, size)
  const shiftX = initialRect.left < UPLINK_LABEL_SAFE_AREA.left
    ? UPLINK_LABEL_SAFE_AREA.left - initialRect.left
    : initialRect.right > safeRight
      ? safeRight - initialRect.right
      : 0
  const shiftY = initialRect.top < UPLINK_LABEL_SAFE_AREA.top
    ? UPLINK_LABEL_SAFE_AREA.top - initialRect.top
    : initialRect.bottom > safeBottom
      ? safeBottom - initialRect.bottom
      : 0
  const placement = {
    ...unclamped,
    x: unclamped.x + shiftX,
    y: unclamped.y + shiftY,
  }
  return { ...placement, rect: labelRect(screenPosition, placement, size) }
}

function updateUplinkMapVisuals({
  viewer,
  units,
  target,
  focusedId,
  hoveredId,
  fusionIds,
  layersVisible,
}) {
  if (!viewer || viewer.isDestroyed() || !target) return
  const cameraHeight = viewer.camera.positionCartographic.height
  const viewLevel = getUplinkViewLevel(cameraHeight)
  const viewport = {
    width: viewer.canvas.clientWidth,
    height: viewer.canvas.clientHeight,
  }
  if (!viewport.width || !viewport.height) return

  const occupiedRects = []
  const heatVisible = layersVisible && target.hasHeatResult
  const targetVisible = layersVisible && target.hasFusionLocation
  const targetScreen = viewer.scene.cartesianToCanvasCoordinates(
    target.position,
    new Cartesian2(),
  )
  target.marker.show = targetVisible
  target.pulse.show = targetVisible
  target.heatLayers?.forEach((heatLayer) => { heatLayer.show = heatVisible })
  target.label.show = targetVisible && Boolean(targetScreen)
  target.leader.show = false
  target.label.label.showBackground = false
  target.label.label.backgroundColor = Color.TRANSPARENT
  if (targetVisible && targetScreen) {
    const targetText = viewLevel === 'far'
      ? `可疑位置 · ${target.candidate.confidence}%`
      : `可疑位置\n置信度 ${target.candidate.confidence}%\n${target.candidate.latitude.toFixed(5)}°N / ${target.candidate.longitude.toFixed(5)}°E\n误差半径 ${target.errorRadius} m`
    const targetSize = estimateCesiumLabelSize(targetText, viewLevel)
    const placement = findUplinkLabelPlacement(
      targetScreen,
      targetSize,
      viewport,
      occupiedRects,
      true,
    )
    target.label.label.text = targetText
    target.label.label.font = cesiumLabelFont(viewLevel === 'far' ? 11 : 12)
    target.label.label.pixelOffset = new Cartesian2(placement.x, placement.y)
    target.label.label.horizontalOrigin = placement.horizontalOrigin
    target.label.label.verticalOrigin = placement.verticalOrigin
    target.label.label.backgroundPadding = new Cartesian2(viewLevel === 'far' ? 7 : 9, viewLevel === 'far' ? 4 : 6)
    occupiedRects.push(placement.rect)
    const leaderCanvasPosition = new Cartesian2(
      targetScreen.x + placement.x * 0.72,
      targetScreen.y + placement.y * 0.72,
    )
    const leaderEnd = viewer.camera.pickEllipsoid(leaderCanvasPosition, viewer.scene.globe.ellipsoid)
    if (leaderEnd) {
      target.leader.polyline.positions = [target.position, leaderEnd]
      target.leader.show = true
    }
  }

  const orderedUnits = [...units.entries()].sort(([firstId], [secondId]) => {
    const priority = (id) => {
      if (id === focusedId) return 0
      if (fusionIds.has(id)) return 1
      return 2
    }
    return priority(firstId) - priority(secondId)
  })

  orderedUnits.forEach(([id, entry]) => {
    const focused = id === focusedId
    const hovered = id === hoveredId
    const participates = fusionIds.has(id)
    const highlighted = focused || hovered || participates
    const isUav = entry.unit.type === '无人机'
    const code = entry.unit.code || entry.unit.id
    const altitude = isUav
      ? `航高 ${entry.unit.flightAltitude} m`
      : `海拔 ${entry.unit.altitude} m`
    const shortText = viewLevel === 'far'
      ? code
      : `${entry.unit.name}\n${code}${isUav ? ` · ${altitude}` : ''}`
    const detailText = `${entry.unit.name}\n${code} · ${altitude}\n${entry.unit.latitude.toFixed(4)}°N / ${entry.unit.longitude.toFixed(4)}°E\n方向角 ${entry.unit.azimuth}° · 俯仰角 ${entry.unit.elevation}°\n接收强度 ${entry.unit.strength} dBm`
    const showDetails = viewLevel === 'near' && (focused || hovered)
    const labelText = showDetails ? detailText : shortText

    entry.marker.billboard.image = isUav
      ? (highlighted ? UPLINK_UAV_MARKER : UPLINK_UAV_MARKER_MUTED)
      : (highlighted ? UPLINK_STATION_MARKER : UPLINK_STATION_MARKER_MUTED)
    entry.marker.billboard.color = Color.WHITE.withAlpha(focused || hovered ? 1 : participates ? 0.94 : 0.66)
    entry.marker.billboard.scale = focused ? 1.14 : hovered ? 1.08 : participates ? 1.02 : 0.9
    entry.marker.label.text = labelText
    entry.marker.label.font = cesiumLabelFont(viewLevel === 'far' ? 11 : 12)
    entry.marker.label.fillColor = Color.fromCssColorString(
      highlighted ? (isUav ? '#DFFFF5' : '#E4F8FF') : '#A1A7AD',
    ).withAlpha(focused || hovered ? 1 : participates ? 0.9 : 0.62)
    entry.marker.label.outlineColor = Color.fromCssColorString(highlighted ? '#03111D' : '#161A1E')
      .withAlpha(highlighted ? 0.94 : 0.72)
    entry.marker.label.outlineWidth = focused || hovered ? 4 : participates ? 3 : 2
    entry.marker.label.scale = focused ? 1.08 : hovered ? 1.05 : participates ? 1 : 0.94
    entry.marker.label.showBackground = false
    entry.marker.label.backgroundColor = Color.TRANSPARENT
    entry.marker.label.backgroundPadding = new Cartesian2(0, 0)

    entry.haloState.selected = focused || hovered
    entry.haloState.dimmed = !highlighted
    entry.groundHalo.show = layersVisible
    entry.groundHalo.point.outlineColor = highlighted
      ? entry.baseColor.withAlpha(focused || hovered ? 0.86 : 0.48)
      : Color.fromCssColorString('#8A9096').withAlpha(0.22)

    const sectorVisible = layersVisible && participates && viewLevel !== 'far'
    const selectedSectorAlpha = viewLevel === 'near' ? 0.16 : 0.115
    const secondarySectorAlpha = viewLevel === 'near' ? 0.034 : 0.024
    entry.cone.show = sectorVisible
    entry.cone.cylinder.material = entry.baseColor.withAlpha(focused ? selectedSectorAlpha : secondarySectorAlpha)
    entry.cone.cylinder.outlineColor = entry.baseColor.withAlpha(focused ? 0.82 : 0.28)

    entry.centerLine.show = layersVisible && participates && focused
    entry.centerLine.polyline.width = focused ? 2.4 : 1
    entry.centerLine.polyline.material = new PolylineGlowMaterialProperty({
      glowPower: focused ? 0.28 : 0.08,
      taperPower: 1,
      color: entry.baseColor.withAlpha(focused ? 0.88 : 0.42),
    })
    entry.dashedLine.show = layersVisible && participates
    entry.dashedLine.polyline.width = focused ? 2.1 : 1.15
    entry.dashedLine.polyline.material = new PolylineDashMaterialProperty({
      color: entry.baseColor.withAlpha(focused ? 1 : 0.68),
      dashLength: focused ? 14 : 20,
    })
    if (entry.altitudeLine) entry.altitudeLine.show = layersVisible && participates && viewLevel !== 'far'

    const screenPosition = viewer.scene.cartesianToCanvasCoordinates(
      entry.position,
      new Cartesian2(),
    )
    if (!screenPosition) {
      entry.marker.label.show = false
      entry.labelLeader.show = false
      return
    }
    const labelSize = estimateCesiumLabelSize(labelText, viewLevel)
    const placement = findUplinkLabelPlacement(
      screenPosition,
      labelSize,
      viewport,
      occupiedRects,
      focused || hovered,
    )
    if (!placement) {
      entry.marker.label.show = false
      entry.labelLeader.show = false
      return
    }
    entry.marker.label.show = true
    entry.marker.label.pixelOffset = new Cartesian2(placement.x, placement.y)
    entry.marker.label.horizontalOrigin = placement.horizontalOrigin
    entry.marker.label.verticalOrigin = placement.verticalOrigin
    occupiedRects.push(placement.rect)

    const leaderCanvasPosition = new Cartesian2(
      screenPosition.x + placement.x * 0.7,
      screenPosition.y + placement.y * 0.7,
    )
    const leaderEnd = viewer.camera.pickEllipsoid(leaderCanvasPosition, viewer.scene.globe.ellipsoid)
    if (leaderEnd) {
      entry.labelLeader.polyline.positions = [entry.position, leaderEnd]
      entry.labelLeader.polyline.material = highlighted
        ? entry.baseColor.withAlpha(focused || hovered ? 0.74 : 0.38)
        : Color.fromCssColorString('#8A9096').withAlpha(0.18)
      entry.labelLeader.show = viewLevel !== 'far' || focused
    } else {
      entry.labelLeader.show = false
    }
  })

  viewer.scene.requestRender()
}

function FusionSelectionActions({ units, selectedIds, onChange }) {
  const groupIds = units.map((unit) => unit.id)
  const selectedCount = groupIds.filter((id) => selectedIds.includes(id)).length
  const selectAll = () => onChange(Array.from(new Set([...selectedIds, ...groupIds])))
  const clearGroup = () => onChange(selectedIds.filter((id) => !groupIds.includes(id)))

  return (
    <div className="uplink-fusion-actions" aria-label={`${units[0]?.type || '设备'}融合选择`}>
      <span>已选 <strong>{selectedCount}</strong>/{units.length}</span>
      <button type="button" onClick={selectAll} disabled={selectedCount === units.length}>全选</button>
      <button type="button" onClick={clearGroup} disabled={selectedCount === 0}>清空</button>
    </div>
  )
}

function UplinkUnitCard({
  unit,
  focused,
  fusionSelected,
  onFocus,
  onToggleFusion,
  displayOnly = false,
}) {
  const isUav = unit.type === '无人机'
  return (
    <article className={`uplink-unit-card ${displayOnly ? 'is-display-only' : ''} ${focused && !displayOnly ? 'is-selected' : ''} ${fusionSelected ? 'is-fusion-selected' : ''}`}>
      {!displayOnly ? (
        <button
          type="button"
          className="uplink-unit-focus-button"
          aria-label={`聚焦查看${unit.name}`}
          aria-pressed={focused}
          onClick={onFocus}
        />
      ) : null}
      <span className="uplink-unit-head">
        <span className="uplink-unit-icon">{isUav ? <Plane size={20} /> : <TowerControl size={20} />}</span>
        <span className="uplink-unit-name">
          <strong title={unit.name}>{unit.name}</strong>
        </span>
        <span className="uplink-unit-head-actions">
          <button
            type="button"
            className="uplink-fusion-checkbox"
            role="checkbox"
            aria-checked={fusionSelected}
            aria-label={`${fusionSelected ? '取消' : '加入'}${unit.name}参与融合`}
            onClick={onToggleFusion}
          >
            <i aria-hidden="true" />
            <span>参与融合</span>
          </button>
        </span>
      </span>
      <span className="uplink-unit-metrics">
        <span><small>经纬度</small><strong>{unit.latitude.toFixed(4)}, {unit.longitude.toFixed(4)}</strong></span>
        <span><small>{isUav ? '航高' : '海拔'}</small><strong>{isUav ? unit.flightAltitude : unit.altitude} m</strong></span>
        <span><small title="最强波束方向角">波束方向角</small><strong>{unit.azimuth}°</strong></span>
        <span><small>俯仰角</small><strong>{unit.elevation}°</strong></span>
      </span>
      {isUav ? (
        <span className="uplink-battery-row">
          <small>电量</small>
          <i><b style={{ width: `${unit.battery}%` }} /></i>
          <strong>{unit.battery}%</strong>
        </span>
      ) : null}
    </article>
  )
}

function UplinkDashboard({ terminal: requestedTerminal }) {
  const stationUnits = uplinkDirectionUnits.filter((unit) => unit.type === '监测站')
  const droneUnits = uplinkDirectionUnits.filter((unit) => unit.type === '无人机')
  const sourceTerminal = activeUplinkTerminals.find((item) => item.id === requestedTerminal?.id) || activeUplinkTerminals[0]
  const defaultFusionIds = sourceTerminal.solution.candidates[0].unitIds
  const [fusionSelectedIds, setFusionSelectedIds] = useState(() => [...defaultFusionIds])
  const [focusedDeviceId, setFocusedDeviceId] = useState(() => defaultFusionIds[0] || uplinkDirectionUnits[0].id)
  const [reportUnitId, setReportUnitId] = useState(() => defaultFusionIds[0] || '')
  useEffect(() => {
    const nextFusionIds = [...sourceTerminal.solution.candidates[0].unitIds]
    setFusionSelectedIds(nextFusionIds)
    setFocusedDeviceId(nextFusionIds[0] || uplinkDirectionUnits[0].id)
    setReportUnitId(nextFusionIds[0] || '')
  }, [sourceTerminal.id])
  useEffect(() => {
    setFocusedDeviceId((currentId) => (
      currentId && !fusionSelectedIds.includes(currentId) ? null : currentId
    ))
  }, [fusionSelectedIds])

  const selectedTerminal = useMemo(
    () => buildUplinkFusionResult(sourceTerminal, fusionSelectedIds),
    [fusionSelectedIds, sourceTerminal],
  )
  const participatingUnitIds = new Set(fusionSelectedIds)
  const reportUnits = uplinkDirectionUnits
  const reportUnit = reportUnits.find((unit) => unit.id === reportUnitId) || reportUnits[0] || null
  useEffect(() => {
    if (reportUnits.some((unit) => unit.id === reportUnitId)) return
    setReportUnitId(reportUnits[0]?.id || '')
  }, [reportUnitId, reportUnits])
  const participatingStations = stationUnits.filter((unit) => participatingUnitIds.has(unit.id)).length
  const participatingDrones = droneUnits.filter((unit) => participatingUnitIds.has(unit.id)).length
  const canLocate = selectedTerminal.solution.canLocate
  const fusionStatus = fusionSelectedIds.length === 0
    ? '等待选择'
    : fusionSelectedIds.length === 1
      ? '单源测向'
      : fusionSelectedIds.length === 2
        ? '双源交汇'
        : '融合定位中'
  const signalSeries = reportUnit?.signalHistory || []
  const currentValue = signalSeries.at(-1) ?? null
  const peakValue = signalSeries.length ? Math.max(...signalSeries) : null
  const minimumValue = signalSeries.length ? Math.min(...signalSeries) : null
  const averageValue = signalSeries.length
    ? signalSeries.reduce((total, value) => total + value, 0) / signalSeries.length
    : null
  const signalRange = peakValue === null || minimumValue === null ? null : peakValue - minimumValue
  const signalLabels = useMemo(
    () => signalSeries.map((_, index) => (
      index === signalSeries.length - 1 ? '当前' : `${index - (signalSeries.length - 1)}s`
    )),
    [signalSeries],
  )
  const toggleFusionUnit = (unitId) => {
    setFusionSelectedIds((current) => (
      current.includes(unitId)
        ? current.filter((id) => id !== unitId)
        : [...current, unitId]
    ))
  }

  return (
    <div className="uplink-monitor-grid dashboard-page">
      <div className="dashboard-column uplink-column-left">
        <Panel
          className="uplink-stations-panel"
          title="监测站信息"
          action={(
            <FusionSelectionActions
              units={stationUnits}
              selectedIds={fusionSelectedIds}
              onChange={setFusionSelectedIds}
            />
          )}
        >
          <div className="uplink-unit-list" role="region" aria-label="地面监测站列表，可滚动查看" tabIndex="0">
            {stationUnits.map((unit) => (
              <UplinkUnitCard
                key={unit.id}
                unit={unit}
                focused={focusedDeviceId === unit.id}
                fusionSelected={fusionSelectedIds.includes(unit.id)}
                onFocus={() => setFocusedDeviceId(unit.id)}
                onToggleFusion={() => toggleFusionUnit(unit.id)}
                displayOnly
              />
            ))}
          </div>
        </Panel>

        <Panel
          className="uplink-drones-panel"
          title="无人机信息"
          action={(
            <FusionSelectionActions
              units={droneUnits}
              selectedIds={fusionSelectedIds}
              onChange={setFusionSelectedIds}
            />
          )}
        >
          <div className="uplink-unit-list" role="region" aria-label="巡测无人机列表，可滚动查看" tabIndex="0">
            {droneUnits.map((unit) => (
              <UplinkUnitCard
                key={unit.id}
                unit={unit}
                focused={focusedDeviceId === unit.id}
                fusionSelected={fusionSelectedIds.includes(unit.id)}
                onFocus={() => setFocusedDeviceId(unit.id)}
                onToggleFusion={() => toggleFusionUnit(unit.id)}
              />
            ))}
          </div>
        </Panel>
      </div>

      <div className="dashboard-column uplink-column-center">
        <MapPanel
          className="uplink-map-panel uplink-terminal-map-panel"
          panelTitle="上行测向态势"
          selectedIds={[]}
          selectedCell={null}
          visibleSatelliteIds={[]}
          monitoringStation={null}
          onBlankToggle={() => setFocusedDeviceId(null)}
          mapVariant="uplink"
          uplinkUnits={uplinkDirectionUnits}
          uplinkTerminal={selectedTerminal}
          selectedUplinkUnitId={focusedDeviceId}
          fusionSelectedIds={fusionSelectedIds}
          onSelectUplinkUnit={setFocusedDeviceId}
        />
      </div>

      <div className="dashboard-column uplink-column-right">
        <Panel
          className="uplink-fusion-panel"
          title="测向融合结果"
          action={<span className="live-label"><StatusDot tone={canLocate ? 'cyan' : 'slate'} pulse={canLocate} />{fusionStatus}</span>}
        >
          <div className="uplink-primary-result-card">
            <div className="uplink-fusion-overview">
              <div className="uplink-fusion-target">
                <span className="target-reticle"><span /></span>
                <span><small>当前目标终端</small><strong>{selectedTerminal.id}</strong></span>
              </div>
              <span
                className={`uplink-confidence-ring ${canLocate ? '' : 'is-empty'}`}
                style={{ '--confidence': `${canLocate ? selectedTerminal.solution.confidence * 3.6 : 0}deg` }}
              >
                <strong>{canLocate ? `${selectedTerminal.solution.confidence}%` : '—'}</strong>
                <small>{canLocate ? '置信度' : '未融合'}</small>
              </span>
            </div>
            <div className="uplink-fusion-grid">
              {!canLocate ? (
                <span className="is-wide uplink-fusion-notice">
                  <small>融合定位提示</small>
                  <strong>{fusionSelectedIds.length === 1 ? '单源测向，暂无法形成融合定位' : '请选择至少一个设备参与测向融合'}</strong>
                </span>
              ) : (
                <>
                  <span className="is-wide"><small>可疑位置</small><strong>{selectedTerminal.solution.latitude.toFixed(5)}°N / {selectedTerminal.solution.longitude.toFixed(5)}°E</strong></span>
                  <span><small>定位误差半径</small><strong>{selectedTerminal.solution.errorRadius} m</strong></span>
                </>
              )}
              <span><small>参与测向单元</small><strong>{participatingUnitIds.size} 个</strong></span>
              <span><small>监测站</small><strong>{participatingStations} 站</strong></span>
              <span><small>无人机</small><strong>{participatingDrones} 架</strong></span>
              <span><small>最近更新时间</small><strong>{selectedTerminal.solution.updatedAt}</strong></span>
              <span className="is-wide uplink-fusion-method" title={selectedTerminal.solution.method}>
                <small>定位方式</small>
                <strong>{selectedTerminal.solution.method}</strong>
              </span>
            </div>
          </div>
          {canLocate && selectedTerminal.solution.candidates.length > 1 ? (
            <section className="uplink-candidate-results" aria-label="其他候选测向结果">
              <header>
                <strong>其他候选结果</strong>
                <small>{selectedTerminal.solution.candidates.length - 1} 组</small>
              </header>
              <div className="uplink-candidate-list">
                {selectedTerminal.solution.candidates.slice(1).map((candidate, index) => (
                  <article className="uplink-candidate-card" key={candidate.id}>
                    <div className="uplink-candidate-head">
                      <strong>候选 {String(index + 2).padStart(2, '0')}</strong>
                      <em>{candidate.confidence}%</em>
                    </div>
                    <p>
                      <small>可疑位置</small>
                      <strong>{candidate.latitude.toFixed(5)}°N / {candidate.longitude.toFixed(5)}°E</strong>
                    </p>
                    <div className="uplink-candidate-meta">
                      <span><small>误差半径</small><strong>{candidate.errorRadius} m</strong></span>
                      <span><small>支持单元</small><strong>{candidate.unitIds.length} 个</strong></span>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          ) : null}
        </Panel>

        <Panel
          className="uplink-strength-panel uplink-strength-right-panel"
          title="接收强度"
          action={<span className="peak-value">当前 <strong>{currentValue === null ? '—' : `${currentValue} dBm`}</strong></span>}
        >
          <div className={`uplink-signal-unit uplink-signal-unit-selector ${reportUnit ? '' : 'is-empty'}`}>
            {reportUnit ? (
              <>
                <span className="uplink-unit-icon">{reportUnit.type === '无人机' ? <Plane size={19} /> : <TowerControl size={19} />}</span>
                <label className="uplink-signal-name">
                  <select
                    className="uplink-signal-unit-select"
                    value={reportUnit.id}
                    onChange={(event) => setReportUnitId(event.target.value)}
                    aria-label="选择要查看接收强度的监测站或无人机"
                  >
                    <optgroup label="监测站">
                      {stationUnits.map((unit) => (
                        <option key={unit.id} value={unit.id}>{unit.name} · {unit.id}</option>
                      ))}
                    </optgroup>
                    <optgroup label="无人机">
                      {droneUnits.map((unit) => (
                        <option key={unit.id} value={unit.id}>{unit.name} · {unit.id}</option>
                      ))}
                    </optgroup>
                  </select>
                </label>
              </>
            ) : (
              <span className="uplink-signal-empty">暂无可查看的监测站或无人机</span>
            )}
          </div>
          <div className="uplink-strength-summary uplink-strength-summary-right">
            <span><small>当前值</small><strong>{currentValue === null ? '—' : `${currentValue} dBm`}</strong></span>
            <span><small>峰值</small><strong>{peakValue === null ? '—' : `${peakValue} dBm`}</strong></span>
            <span><small>最小值</small><strong>{minimumValue === null ? '—' : `${minimumValue} dBm`}</strong></span>
            <span><small>波动范围</small><strong>{signalRange === null ? '—' : `${signalRange} dB`}</strong></span>
          </div>
          <div className="uplink-strength-chart">
            {reportUnit ? (
              <MiniLineChart
                values={signalSeries}
                labels={signalLabels}
                min={-90}
                max={-45}
                unit="dBm"
                area
                color="#4CC9FF"
                highlightLast
                chartGrid={UPLINK_STRENGTH_CHART_GRID}
                axisFontSize={14}
                labelStep={2}
                lineWidth={2.5}
                averageValue={averageValue}
              />
            ) : <div className="uplink-strength-empty">暂无接收强度报告</div>}
          </div>
        </Panel>
      </div>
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
      <div className="header-context"><span className="context-index">0{NAV_ITEMS.findIndex((item) => item.id === current) + 1}</span><strong>{currentItem.label}</strong></div>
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
      <main id="main-content" className={`main-content ${current === 'uplink' ? 'is-uplink' : ''}`} tabIndex="-1">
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

export default function UplinkMonitor({ requestedTerminal }) {
  return <UplinkDashboard terminal={requestedTerminal} />
}
