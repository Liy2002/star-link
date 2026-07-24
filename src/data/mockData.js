export const beamColors = ['#2DA8FF', '#4CB8FF', '#6C9CFF', '#1F87FF', '#78BFFF', '#397BFF', '#8CCBFF', '#5EA4FF']

export const monitoringStations = [
  { id: 'SH-MSS-01', name: '上海浦东监测站', shortName: '浦东站', location: '31.2304°N / 121.4737°E', latitude: 31.2304, longitude: 121.4737, receiver: 'RX-SH-01', status: '在线' },
  { id: 'SH-MSS-02', name: '上海崇明监测站', shortName: '崇明站', location: '31.6229°N / 121.3975°E', latitude: 31.6229, longitude: 121.3975, receiver: 'RX-SH-02', status: '在线' },
  { id: 'SH-MSS-03', name: '上海临港监测站', shortName: '临港站', location: '30.8943°N / 121.9296°E', latitude: 30.8943, longitude: 121.9296, receiver: 'RX-SH-03', status: '在线' },
]

export const satellites = [
  { id: 'SL-4821', distance: 562, beam: 'B-07A', center: '31.230°N / 121.474°E', radiusKm: 135, start: 28, width: 31, active: true, orbit: 0, stationIds: ['SH-MSS-01', 'SH-MSS-03'] },
  { id: 'SL-1744', distance: 617, beam: 'B-12C', center: '32.650°N / 120.150°E', radiusKm: 148, start: 42, width: 24, active: true, orbit: 1, stationIds: ['SH-MSS-01', 'SH-MSS-02'] },
  { id: 'SL-3906', distance: 684, beam: 'B-03F', center: '29.950°N / 120.300°E', radiusKm: 126, start: 57, width: 27, active: false, orbit: 2, stationIds: ['SH-MSS-01', 'SH-MSS-02', 'SH-MSS-03'] },
  { id: 'SL-5502', distance: 721, beam: 'B-15B', center: '32.350°N / 122.350°E', radiusKm: 142, start: 17, width: 21, active: false, orbit: 3, stationIds: ['SH-MSS-02'] },
  { id: 'SL-2289', distance: 795, beam: 'B-09D', center: '30.200°N / 122.450°E', radiusKm: 119, start: 68, width: 20, active: false, orbit: 4, stationIds: ['SH-MSS-01', 'SH-MSS-02', 'SH-MSS-03'] },
  { id: 'SL-6917', distance: 846, beam: 'B-02E', center: '33.200°N / 121.650°E', radiusKm: 151, start: 7, width: 26, active: false, orbit: 5, stationIds: ['SH-MSS-02', 'SH-MSS-03'] },
  { id: 'SL-4138', distance: 912, beam: 'B-11A', center: '30.650°N / 119.250°E', radiusKm: 132, start: 35, width: 18, active: true, orbit: 6, stationIds: ['SH-MSS-01', 'SH-MSS-03'] },
  { id: 'SL-8055', distance: 988, beam: 'B-06C', center: '31.100°N / 123.650°E', radiusKm: 124, start: 77, width: 16, active: false, orbit: 7, stationIds: ['SH-MSS-01'] },
]

export const cells = [
  { id: 'CELL-3107', location: '31.2271, 121.4922', time: '14:56:42', quality: 92, stationId: 'SH-MSS-01' },
  { id: 'CELL-1842', location: '31.1968, 121.5410', time: '14:54:19', quality: 86, stationId: 'SH-MSS-01' },
  { id: 'CELL-5096', location: '31.2812, 121.4326', time: '14:49:07', quality: 78, stationId: 'SH-MSS-01' },
  { id: 'CELL-2714', location: '31.1454, 121.6188', time: '14:41:35', quality: 71, stationId: 'SH-MSS-01' },
  { id: 'CELL-6203', location: '31.6298, 121.4051', time: '14:55:26', quality: 90, stationId: 'SH-MSS-02' },
  { id: 'CELL-4478', location: '31.6042, 121.3526', time: '14:52:11', quality: 84, stationId: 'SH-MSS-02' },
  { id: 'CELL-8061', location: '31.6587, 121.4382', time: '14:47:38', quality: 76, stationId: 'SH-MSS-02' },
  { id: 'CELL-1935', location: '31.5751, 121.4264', time: '14:39:52', quality: 69, stationId: 'SH-MSS-02' },
  { id: 'CELL-7324', location: '30.8992, 121.9421', time: '14:56:05', quality: 94, stationId: 'SH-MSS-03' },
  { id: 'CELL-5680', location: '30.8627, 121.8874', time: '14:53:47', quality: 87, stationId: 'SH-MSS-03' },
  { id: 'CELL-4219', location: '30.9325, 121.9758', time: '14:48:23', quality: 80, stationId: 'SH-MSS-03' },
  { id: 'CELL-9056', location: '30.8416, 121.9635', time: '14:42:16', quality: 73, stationId: 'SH-MSS-03' },
]

export const terminals = [
  { id: 'UT-9C31A7', satellite: 'SL-4821', down: 'DL-074', up: 'UL-221', time: '14:57:08', ageMinutes: 2, active: true, snr: 18.7, stationIds: ['SH-MSS-01', 'SH-MSS-03'] },
  { id: 'UT-4F920D', satellite: 'SL-1744', down: 'DL-118', up: 'UL-046', time: '14:55:43', ageMinutes: 4, active: true, snr: 15.2, stationIds: ['SH-MSS-01', 'SH-MSS-02'] },
  { id: 'UT-B7A610', satellite: 'SL-4138', down: 'DL-033', up: 'UL-193', time: '14:51:26', ageMinutes: 9, active: true, snr: 13.8, stationIds: ['SH-MSS-01', 'SH-MSS-03'] },
  { id: 'UT-18D44E', satellite: 'SL-3906', down: 'DL-209', up: 'UL-087', time: '14:40:11', ageMinutes: 18, active: false, snr: 8.4, stationIds: ['SH-MSS-01', 'SH-MSS-02'] },
  { id: 'UT-6A0FC3', satellite: 'SL-2289', down: 'DL-142', up: 'UL-305', time: '13:22:54', ageMinutes: 96, active: false, snr: 6.9, stationIds: ['SH-MSS-02', 'SH-MSS-03'] },
  { id: 'UT-D2358B', satellite: 'SL-6917', down: 'DL-061', up: 'UL-157', time: '10:08:33', ageMinutes: 289, active: false, snr: 5.7, stationIds: ['SH-MSS-02', 'SH-MSS-03'] },
]

export const directionAssets = [
  { id: 'ST-01', type: '固定监测站', location: '31.2304, 121.4737', altitude: 18, azimuth: 64.2, pitch: 12.8, strength: -58, battery: null },
  { id: 'UAV-03', type: '测向无人机', location: '31.2448, 121.4912', altitude: 286, azimuth: 219.6, pitch: -18.4, strength: -62, battery: 78 },
  { id: 'UAV-07', type: '测向无人机', location: '31.2151, 121.5084', altitude: 322, azimuth: 308.1, pitch: -15.7, strength: -65, battery: 63 },
]

export const hourlyDetections = [12, 9, 7, 5, 4, 8, 15, 24, 31, 38, 42, 46, 51, 44, 39, 47, 58, 66, 71, 64, 49, 38, 27, 19]
