const DEFAULT_DIRECTION = Object.freeze({ x: 54, y: 66, z: 68 });

function positive(value, fallback) {
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? number : fallback;
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

export function resolveMapCameraPose({
  width,
  height,
  verticalFov = 42,
  footprintWidth = 96,
  footprintDepth = 96,
  buildingHeight = 18,
  margin = 1.16,
  direction = DEFAULT_DIRECTION,
  minDistance = 60,
  maxDistance = 520,
} = {}) {
  const viewportWidth = positive(width, 1);
  const viewportHeight = positive(height, 1);
  const fov = clamp(positive(verticalFov, 42), 1, 179) * Math.PI / 180;
  const safeWidth = positive(footprintWidth, 96);
  const safeDepth = positive(footprintDepth, 96);
  const safeBuildingHeight = positive(buildingHeight, 18);
  const safeMargin = positive(margin, 1.16);
  const dx = Number.isFinite(direction?.x) ? direction.x : DEFAULT_DIRECTION.x;
  const dy = Number.isFinite(direction?.y) ? direction.y : DEFAULT_DIRECTION.y;
  const dz = Number.isFinite(direction?.z) ? direction.z : DEFAULT_DIRECTION.z;
  const directionLength = Math.hypot(dx, dy, dz) || 1;
  const horizontalLength = Math.hypot(dx, dz) || 1;
  const azimuth = Math.atan2(Math.abs(dx), Math.abs(dz));
  const elevation = Math.atan2(Math.abs(dy), horizontalLength);
  const aspect = viewportWidth / viewportHeight;
  const verticalHalfFov = fov / 2;
  const horizontalHalfFov = Math.atan(Math.tan(verticalHalfFov) * aspect);

  const horizontalSpan = Math.cos(azimuth) * safeWidth + Math.sin(azimuth) * safeDepth;
  const groundDepthInView = Math.sin(azimuth) * safeWidth + Math.cos(azimuth) * safeDepth;
  // Ground depth projects onto the camera's vertical axis by cos(elevation);
  // building height projects by sin(elevation). Keep these components distinct.
  const verticalGroundSpan = Math.cos(elevation) * groundDepthInView;
  const verticalBuildingSpan = Math.sin(elevation) * safeBuildingHeight;
  const verticalSpan = verticalGroundSpan + verticalBuildingSpan;
  const horizontalDistance = horizontalSpan / (2 * Math.tan(horizontalHalfFov));
  const verticalDistance = verticalSpan / (2 * Math.tan(verticalHalfFov));
  const lowerBound = positive(minDistance, 60);
  const upperBound = Math.max(lowerBound, positive(maxDistance, 520));
  const distance = clamp(Math.max(horizontalDistance, verticalDistance) * safeMargin, lowerBound, upperBound);

  return {
    x: dx / directionLength * distance,
    y: dy / directionLength * distance,
    z: dz / directionLength * distance,
    distance,
  };
}
