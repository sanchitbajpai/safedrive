import { EVENT_COOLDOWN_MS, EVENT_TYPES, THRESHOLDS } from "./constants";
import { getEventPenalty } from "./scoring";

const eventMeta = EVENT_TYPES.reduce((acc, type) => {
  acc[type.key] = type;
  return acc;
}, {});

const zeroVector = { x: 0, y: 0, z: 0 };

function magnitude(vector = zeroVector) {
  return Math.sqrt(vector.x * vector.x + vector.y * vector.y + vector.z * vector.z);
}

function formatEvent(key, reason, now, elapsedSeconds) {
  const meta = eventMeta[key];
  return {
    id: `${key}-${now}`,
    key,
    label: meta.label,
    color: meta.color,
    penalty: getEventPenalty(key),
    reason,
    timestamp: now,
    elapsedSeconds,
    timeLabel: `${Math.floor(elapsedSeconds / 60)}m ${elapsedSeconds % 60}s`
  };
}

export function detectDrivingEvents(sample, context) {
  const now = Date.now();
  const elapsedSeconds = Math.max(0, Math.floor((now - context.startedAt) / 1000));
  const events = [];
  const motion = sample.motion || zeroVector;
  const gyro = sample.gyroscope || zeroVector;
  const accelerometer = sample.accelerometer || zeroVector;
  const lastGyro = context.lastGyroscope || zeroVector;
  const lastEventAt = context.lastEventAt || {};
  const dtSeconds = Math.max(0.1, (now - (context.lastSampleAt || now)) / 1000);

  const lateralAcceleration = motion.x;
  const longitudinalAcceleration = motion.y;
  const yawRate = Math.abs(gyro.z);
  const steeringJerk = Math.abs((gyro.z - lastGyro.z) / dtSeconds);
  const movementMagnitude = Math.abs(magnitude(accelerometer) - 1);
  const rotationMagnitude = magnitude(gyro);

  function shouldAdd(key) {
    return now - (lastEventAt[key] || 0) >= EVENT_COOLDOWN_MS;
  }

  function add(key, reason) {
    if (shouldAdd(key)) {
      events.push(formatEvent(key, reason, now, elapsedSeconds));
    }
  }

  if (longitudinalAcceleration <= THRESHOLDS.harshBrake) {
    add("harshBrake", `${longitudinalAcceleration.toFixed(2)} m/s2 longitudinal`);
  }

  if (longitudinalAcceleration >= THRESHOLDS.harshAcceleration) {
    add("harshAcceleration", `${longitudinalAcceleration.toFixed(2)} m/s2 longitudinal`);
  }

  if (Math.abs(lateralAcceleration) >= THRESHOLDS.harshAcceleration || yawRate >= THRESHOLDS.sharpTurnYawRate) {
    add("sharpTurn", `${yawRate.toFixed(2)} rad/s yaw`);
  }

  if (steeringJerk >= THRESHOLDS.aggressiveSteeringJerk) {
    add("aggressiveSteering", `${steeringJerk.toFixed(2)} rad/s2 yaw change`);
  }

  if (movementMagnitude >= THRESHOLDS.excessiveMovementMagnitude) {
    add("excessiveMovement", `${movementMagnitude.toFixed(2)} g movement`);
  }

  if (
    movementMagnitude >= THRESHOLDS.phoneHandlingMovement &&
    rotationMagnitude >= THRESHOLDS.phoneHandlingRotation
  ) {
    add("phoneHandling", `${movementMagnitude.toFixed(2)} g and ${rotationMagnitude.toFixed(2)} rad/s`);
  }

  return events;
}

export function buildInitialSensorSample() {
  return {
    accelerometer: zeroVector,
    gyroscope: zeroVector,
    motion: zeroVector,
    magnetometer: zeroVector
  };
}
