import {MathUtils, Vector3} from 'three';
import {
  INDOOR_REAR_WALL_Z, OUTDOOR_DECK_END, indoorWallHalfWidth, OUTDOOR_FLOOR_HALF_WIDTH
} from './shared.js?v=20261208-02';

export const CINEMA_OBSERVATION_MODES = ['wide', 'rear', 'seats', 'screen'];
export const CINEMA_REAR_PITCH = .29;
export const CINEMA_FRONT_PITCH = .24;
const radians = MathUtils.degToRad;
const degrees = MathUtils.radToDeg;

export function cinemaWheelSteps(delta, mode, pageHeight) {
  const pixels = delta * (mode === 1 ? 16 : mode === 2 ? pageHeight : 1);
  return -MathUtils.clamp(pixels / 100, -1.4, 1.4);
}

export function cinemaZoomTarget(distance, input, {min, max, sensitivity}) {
  return MathUtils.clamp(distance * Math.exp(-input * sensitivity), min, max);
}

export function cinemaScreenGeometry(screen) {
  screen.updateWorldMatrix(true, false);
  const {width, height} = screen.geometry.parameters;
  const corners = [-1, 1].flatMap(x => [-1, 1].map(y =>
    new Vector3(x * width / 2, y * height / 2, 0).applyMatrix4(screen.matrixWorld)));
  return {center: new Vector3().setFromMatrixPosition(screen.matrixWorld), corners, width, height};
}

// Camera heading follows the avatar convention, with yaw 0 facing +Z.
export function frameCinemaScreen(eye, {center, corners}, aspect) {
  const toCenter = center.clone().sub(eye);
  const heading = Math.atan2(toCenter.x, toCenter.z);
  const offsets = corners.map(corner => corner.clone().sub(eye));
  const angles = offsets.map(point => MathUtils.euclideanModulo(
    Math.atan2(point.x, point.z) - heading + Math.PI, Math.PI * 2) - Math.PI);
  const yaw = heading + (Math.min(...angles) + Math.max(...angles)) / 2;
  const sx = Math.sin(yaw), cz = Math.cos(yaw);
  const points = offsets.map(point => ({
    x: point.x * cz - point.z * sx,
    y: point.y,
    forward: point.x * sx + point.z * cz
  }));
  const elevations = points.map(point => Math.atan2(point.y, point.forward));
  const pitch = (Math.min(...elevations) + Math.max(...elevations)) / 2;
  const sin = Math.sin(pitch), cos = Math.cos(pitch);
  let plane = 0;
  for (const point of points) {
    const depth = Math.max(.001, point.forward * cos + point.y * sin);
    plane = Math.max(plane, Math.abs(point.x) / (depth * aspect),
      Math.abs(point.y * cos - point.forward * sin) / depth);
  }
  const fitted = degrees(2 * Math.atan(plane * 1.075));
  return {yaw, pitch, fov: MathUtils.clamp(fitted, 48, 96), fits: fitted <= 96};
}

export function cinemaObservationView(roomId, name, screen, aspect) {
  const outdoor = roomId === 'outdoor';
  const rear = outdoor ? OUTDOOR_DECK_END : INDOOR_REAR_WALL_Z;
  const halfWidth = outdoor ? OUTDOOR_FLOOR_HALF_WIDTH : indoorWallHalfWidth(roomId);
  const depth = rear - screen.center.z;
  const screenZ = screen.center.z;
  const center = screen.center;
  let x = 0, y, z, minZ, maxZ, yawLimit, pitchLimit, target, fov;
  switch (name) {
    case 'wide':
      x = halfWidth * (outdoor ? .37 : .48);
      y = outdoor ? 12 : roomId === 't1' ? 12.5 : 12.1;
      z = rear - depth * .14;
      minZ = z - depth * .26; maxZ = rear - .72;
      target = new Vector3(0, outdoor ? 4.9 : 5.6, screenZ + depth * .39);
      yawLimit = .92; pitchLimit = .35; fov = 63;
      break;
    case 'rear':
      y = outdoor ? 5.4 : 5.25;
      z = rear - depth * .095;
      minZ = z - depth * .25; maxZ = rear - .67;
      target = center; yawLimit = .96; pitchLimit = .34; fov = 53;
      break;
    case 'seats':
      y = outdoor ? 7.2 : 7.9;
      z = screenZ + depth * .145;
      minZ = screenZ + .85; maxZ = screenZ + depth * .32;
      target = new Vector3(0, outdoor ? 1.45 : 1.8, screenZ + depth * .68);
      yawLimit = .95; pitchLimit = .33; fov = 62;
      break;
    case 'screen': {
      y = center.y - (outdoor ? .55 : .8);
      const frameDistance = screen.width / (2 * Math.tan(radians(51 / 2)) * Math.min(aspect, 1.55));
      minZ = screenZ + depth * .28; maxZ = rear - .77;
      z = MathUtils.clamp(screenZ + frameDistance * 1.09, minZ + 2, maxZ - depth * .12);
      target = center; yawLimit = .73; pitchLimit = .30; fov = 51;
      break;
    }
    default: return null;
  }
  const origin = new Vector3(x, y, z);
  const direction = target.clone().sub(origin);
  const distance = direction.length();
  const back = name === 'seats' ? -1 : 1;
  const sensitivity = {wide:.058, rear:.037, seats:.052, screen:.055}[name];
  const [min, max] = name === 'seats' ? [distance + z - maxZ, distance + z - minZ] :
    [distance + minZ - z, distance + maxZ - z];
  if (aspect < 1.12) fov = Math.min(79, fov + (1.12 - aspect) * 25);
  return {
    origin, back, distance, min, max, sensitivity, fov, yawLimit, pitchLimit,
    yaw: Math.atan2(direction.x, direction.z),
    pitch: Math.atan2(direction.y, Math.hypot(direction.x, direction.z))
  };
}
